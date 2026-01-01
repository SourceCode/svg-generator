/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

/**
 * @fileoverview Rendering service that converts the logical RenderQueue into a valid SVG string.
 * Handles font loading, path generation, filter definitions, and final XML assembly.
 */

import * as opentype from 'opentype.js';
import { RenderQueue, RenderElement, EngineParams } from '../types';
import { FONT_REGISTRY } from './fontData';

// --- Caches ---
const fontCache: Record<string, opentype.Font> = {};
// Cache for path data to avoid expensive font.stringToGlyphs re-calculations
const pathCache: Record<string, { d: string; width: number }> = {};

/**
 * Loads a font from a URL or retrieves it from cache.
 * @param url The WOFF/TTF file URL.
 */
const loadFont = async (url: string): Promise<opentype.Font> => {
  if (fontCache[url]) return fontCache[url];
  const response = await fetch(url);
  const buffer = await response.arrayBuffer();
  const font = opentype.parse(buffer);
  fontCache[url] = font;
  return font;
};

/**
 * Generates SVG path data for a text string using OpenType.js.
 * Uses a memory cache to speed up repeated renders of the same text/font combo.
 * 
 * @param font The loaded OpenType font object.
 * @param text The string to render.
 * @param fontSize Font size in pixels.
 * @param tracking Letter spacing in ems.
 */
const getTextPathData = (font: opentype.Font, text: string, fontSize: number, tracking: number) => {
    // Create a cache key based on properties that affect the path
    // We include font.names.fontFamily.en to ensure font uniqueness if object refs change (unlikely here but safe)
    const cacheKey = `${font.names.fontFamily.en || 'font'}_${text}_${fontSize}_${tracking}`;
    
    if (pathCache[cacheKey]) {
        return pathCache[cacheKey];
    }

    const glyphs = font.stringToGlyphs(text);
    let x = 0;
    let d = "";
    
    // Manual glyph placement to support 'tracking'
    glyphs.forEach((glyph, i) => {
        const path = glyph.getPath(x, 0, fontSize);
        d += path.toPathData(1);
        if (glyph.advanceWidth) {
            x += (glyph.advanceWidth / font.unitsPerEm) * fontSize;
        }
        if (i < glyphs.length - 1) x += (fontSize * tracking);
    });
    
    const width = x;
    const result = { d, width };
    
    // Store in cache
    pathCache[cacheKey] = result;
    
    // Simple cache eviction if too large (naive LRU)
    if (Object.keys(pathCache).length > 500) {
        const keys = Object.keys(pathCache);
        delete pathCache[keys[0]];
    }

    return result;
};

/**
 * Converts a RenderQueue (calculated layout and params) into an SVG string.
 * This is the main render pipeline function.
 * 
 * @param queue The RenderQueue object containing params and layout plan.
 * @returns A Promise resolving to the SVG string.
 */
export const renderQueueToSvg = async (queue: RenderQueue): Promise<string> => {
  const { typography, effects, canvas, colors, debugMode, overrides, layerNames } = queue.params;
  
  // Load Font
  const fontUrl = FONT_REGISTRY[typography.fontFamily] || FONT_REGISTRY['Oswald'];
  const font = await loadFont(fontUrl);
  
  let elementsSvg = "";
  let filterDef = "";
  const seedId = `seed_${queue.params.seed}`;
  
  // --- BUILD FILTERS ---
  
  let filterPrimitives = "";
  let hasActiveFilter = false;

  // 1. Distortion (Turbulence + Displacement)
  const distortion = effects.find(e => e.type === 'distortion' && e.enabled);
  if (distortion) {
      const { frequency, amount } = distortion.params;
      filterPrimitives += `
        <feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="3" seed="${queue.params.seed}" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="${amount}" xChannelSelector="R" yChannelSelector="G" result="distorted" />
      `;
      hasActiveFilter = true;
  }

  // 2. Blur
  const blur = effects.find(e => e.type === 'blur' && e.enabled);
  if (blur) {
      const { radius } = blur.params;
      const input = distortion ? 'distorted' : 'SourceGraphic';
      filterPrimitives += `
        <feGaussianBlur in="${input}" stdDeviation="${radius}" result="blurred" />
      `;
      hasActiveFilter = true;
  }

  // Determine final result of filter chain
  let finalResult = 'SourceGraphic';
  if (blur) finalResult = 'blurred';
  else if (distortion) finalResult = 'distorted';

  const masterFilterId = `master_fx_${seedId}`;
  let contentFilterAttr = "";
  
  if (hasActiveFilter) {
      filterDef += `
        <filter id="${masterFilterId}" x="-50%" y="-50%" width="200%" height="200%">
            ${filterPrimitives}
            <feMerge>
                <feMergeNode in="${finalResult}" />
            </feMerge>
        </filter>
      `;
      contentFilterAttr = `filter="url(#${masterFilterId})"`;
  }

  // --- EFFECT: OUTLINE LOGIC ---
  const outlineFx = effects.find(e => e.type === 'outline' && e.enabled);

  // Render Elements
  for (const p of queue.debug?.placements || []) {
      const fontSize = p.fontSize;
      let elSvg = "";
      
      // Apply Override if exists
      const override = overrides[p.id] || {};
      const finalX = override.x !== undefined ? override.x : p.x;
      const finalY = override.y !== undefined ? override.y : p.y;
      
      // Visual Overrides
      const isVisible = override.visible !== false;
      
      // Opacity Calculation:
      // 1. Check for manual override from user interaction
      // 2. Fallback to calculated opacity from layout engine (e.g. decay trail)
      // 3. Fallback to 1 (opaque)
      const baseOpacity = p.opacity !== undefined ? p.opacity : 1;
      const opacity = override.opacity !== undefined ? override.opacity : baseOpacity;
      
      const blendMode = override.blendMode || 'normal';
      
      // Calculate Transform
      // Note: We use the geometric center of the generated path to pivot, 
      // but for simplicity in SVG, we use translate -> rotate -> scale.
      const scale = p.scale !== undefined ? p.scale : 1;
      
      // The translation happens first, then rotation, then scaling around the center (conceptually)
      // However, SVG transforms are applied right-to-left in matrix math, or in string order.
      // translate(x,y) rotate(r) scale(s) applies scale first, then rotate, then move.
      const transform = `translate(${finalX},${finalY}) rotate(${p.rotation}) scale(${scale})`;

      // Colors
      let fillColor = colors.palette.primary;
      let strokeColor = colors.palette.accent;
      let strokeWidth = typography.strokeWidth;

      // Fill Strategy overrides
      if (colors.fillType === 'linearGradient') {
          const gradId = `grad_lin_${seedId}`;
          if (!filterDef.includes(gradId)) {
              filterDef += `
                <linearGradient id="${gradId}" gradientTransform="rotate(${colors.gradientAngle || 45})">
                    <stop offset="0%" style="stop-color:${colors.palette.primary};stop-opacity:1" />
                    <stop offset="100%" style="stop-color:${colors.palette.secondary};stop-opacity:1" />
                </linearGradient>
              `;
          }
          fillColor = `url(#${gradId})`;
      } else if (colors.fillType === 'radialGradient') {
           const gradId = `grad_rad_${seedId}`;
           if (!filterDef.includes(gradId)) {
              filterDef += `
                <radialGradient id="${gradId}" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                    <stop offset="0%" style="stop-color:${colors.palette.primary};stop-opacity:1" />
                    <stop offset="100%" style="stop-color:${colors.palette.secondary};stop-opacity:1" />
                </radialGradient>
              `;
           }
           fillColor = `url(#${gradId})`;
      }

      // Outline Effect override
      if (outlineFx) {
          fillColor = 'none';
          strokeColor = outlineFx.params.color || colors.palette.primary;
          strokeWidth = outlineFx.params.width || 1;
      }

      if (typography.renderMode === 'path') {
          // Outline Mode (Crisp, geometry-based)
          // Uses cached path generation
          const { d, width } = getTextPathData(font, p.text, fontSize, typography.tracking);
          const cx = -width / 2;
          const cy = fontSize / 3; 
          
          // Center adjustment is local to the group
          elSvg = `<path d="${d}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" transform="translate(${cx},${cy})" ${contentFilterAttr} shape-rendering="geometricPrecision" />`;
      } else {
          // Text Mode (Semantic)
          const letterSpacing = `${typography.tracking}em`;
          elSvg = `
            <text 
                x="0" y="0" 
                fill="${fillColor}"
                stroke="${strokeColor}"
                stroke-width="${strokeWidth}"
                font-family="${typography.fontFamily}" 
                font-size="${fontSize}"
                letter-spacing="${letterSpacing}"
                text-anchor="middle"
                dominant-baseline="middle"
                ${contentFilterAttr}
                text-rendering="geometricPrecision"
            >${p.text}</text>
          `;
      }
      
      // CSS Styles for Layer properties
      const layerStyle = `
        cursor: pointer; 
        mix-blend-mode: ${blendMode}; 
        opacity: ${opacity}; 
        display: ${isVisible ? 'inline' : 'none'};
      `;

      // Custom Name Logic
      const customId = (layerNames && layerNames[p.id]) ? layerNames[p.id] : p.id;
      const safeId = customId.replace(/[^a-zA-Z0-9-_]/g, '_');

      // The group carries the main transform (placement, rotation, scale)
      elementsSvg += `<g id="${safeId}" data-id="${p.id}" class="svg-element" transform="${transform}" style="${layerStyle}">${elSvg}</g>`;
  }

  // Debug Overlay (Grid)
  let debugSvg = "";
  if (debugMode && queue.debug) {
      const { grid } = queue.debug;
      const { columns, gutter, margin } = grid;
      const colW = (canvas.w - (margin*2) - ((columns-1)*gutter)) / columns;
      
      let gridLines = "";
      for(let i=0; i<columns; i++) {
          const x = margin + (i * (colW + gutter));
          gridLines += `<rect x="${x}" y="${margin}" width="${colW}" height="${canvas.h - margin*2}" fill="rgba(0,255,255,0.05)" stroke="none" />`;
      }
      debugSvg = `<g pointer-events="none">${gridLines}</g>`;
  }

  // --- OVERLAY: NOISE ---
  let overlaySvg = "";
  const noise = effects.find(e => e.type === 'noise' && e.enabled);
  if (noise) {
      const noiseId = `noise_${seedId}`;
      filterDef += `
        <filter id="${noiseId}">
             <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
             <feColorMatrix type="saturate" values="0" />
             <feComponentTransfer><feFuncA type="linear" slope="${noise.params.opacity}" /></feComponentTransfer>
        </filter>
      `;
      overlaySvg += `<rect width="100%" height="100%" filter="url(#${noiseId})" style="mix-blend-mode: overlay" pointer-events="none"/>`;
  }

  // --- OVERLAY: SCANLINES ---
  const scanlines = effects.find(e => e.type === 'scanlines' && e.enabled);
  if (scanlines) {
      const scanId = `scan_${seedId}`;
      filterDef += `
        <pattern id="${scanId}" patternUnits="userSpaceOnUse" width="1" height="4">
            <rect y="0" width="1" height="2" fill="black" fill-opacity="${scanlines.params.opacity}" />
        </pattern>
      `;
      overlaySvg += `<rect width="100%" height="100%" fill="url(#${scanId})" pointer-events="none"/>`;
  }

  return `
    <svg 
        viewBox="0 0 ${canvas.w} ${canvas.h}" 
        xmlns="http://www.w3.org/2000/svg" 
        style="background-color: ${colors.palette.background};"
        shape-rendering="geometricPrecision"
    >
        <defs>${filterDef}</defs>
        ${elementsSvg}
        ${debugSvg}
        ${overlaySvg}
    </svg>
  `.trim();
};