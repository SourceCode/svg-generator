/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

/**
 * @fileoverview Layout Engine responsible for calculating the position, rotation, and size
 * of every element in the composition before rendering. It applies the chosen layout algorithm
 * (Grid, Stack, Scatter, Radial) and geometry modifiers (Wave, Mirror, Repeat).
 */

import { EngineParams, LayoutPlan, RenderElement } from "../types";
import { RNG, modulate, snap } from "./procedural";

/**
 * Analyzes the input prompt to create a hierarchy of text blocks.
 * Currently splits by '|' and assigns weight based on order.
 */
const analyzeHierarchy = (text: string): { id: string; text: string; weight: number }[] => {
  const chunks = text.split('|').map(s => s.trim()).filter(Boolean);
  if (chunks.length === 0) return [{ id: '0', text: text, weight: 1.0 }];
  
  return chunks.map((t, i) => ({
    id: `blk_${i}`,
    text: t,
    // First chunk is hero (1.0), others degrade in importance
    weight: i === 0 ? 1.0 : 0.5 
  }));
};

/**
 * Calculates the layout placement for all elements.
 * @param params Full engine configuration parameters.
 * @returns A LayoutPlan containing the placement of all text elements.
 */
export const solveLayout = (params: EngineParams): LayoutPlan => {
  const rng = new RNG(params.seed);
  const { w, h } = params.canvas;
  const { columns, gutter, margin, baselineStep, snapToGrid } = params.grid;
  const { anchorX, anchorY, density, scaleVariance, rotationVariance, mode } = params.layout;
  const { repeat, mirror, kaleidoscope, wave } = params.geometry;

  const blocks = analyzeHierarchy(params.prompt || "TYPE");
  let placements: any[] = [];
  
  // Grid Calculation
  const availWidth = w - (margin * 2);
  const colWidth = (availWidth - ((columns - 1) * gutter)) / columns;
  const safeZone = {
      x: margin,
      y: margin,
      w: availWidth,
      h: h - (margin * 2)
  };

  let currentY = safeZone.y + (h * (1 - density) * 0.5); // Vertical centering bias based on density

  // 1. BASE LAYOUT GENERATION
  
  if (mode === 'grid') {
      blocks.forEach((block, i) => {
          let span = Math.max(1, Math.floor(block.weight * columns * 0.8));
          if (span > columns) span = columns;
          
          let startCol = Math.floor(rng.range(0, columns - span));
          if (rng.chance(params.organic.energy)) startCol = Math.floor(rng.range(0, columns - span));
          else {
              const centerCol = Math.floor((columns - span) / 2);
              startCol = Math.floor(centerCol + ((anchorX - 0.5) * 2 * centerCol));
          }
          startCol = Math.max(0, Math.min(startCol, columns - span));

          const width = (span * colWidth) + ((span - 1) * gutter);
          const fontSize = width * 0.2; 
          const height = fontSize * params.typography.leading;

          const x = safeZone.x + (startCol * (colWidth + gutter)) + (width / 2);
          
          let y = currentY + (height / 2);
          if (snapToGrid) y = snap(y, baselineStep);

          placements.push({
              id: block.id,
              text: block.text,
              x, y,
              width, height,
              rotation: 0,
              fontSize,
              opacity: 1,
              zIndex: 10 - i,
              scale: 1
          });

          currentY += height + gutter;
      });

  } else if (mode === 'stack') {
      const stackX = safeZone.x + (safeZone.w * anchorX);
      const startY = safeZone.y + (safeZone.h * anchorY);
      
      let cursorY = startY;
      const totalH = blocks.reduce((acc, b) => acc + (300 * b.weight), 0);
      if (anchorY > 0.4 && anchorY < 0.6) cursorY -= totalH / 2;

      blocks.forEach((block, i) => {
          const baseSize = 200 * (1 + params.layout.scaleVariance);
          const fontSize = modulate(baseSize * block.weight, scaleVariance * 50, rng, params.organic.energy);
          const height = fontSize * params.typography.leading;
          
          let y = cursorY + (height / 2);
          if (snapToGrid) y = snap(y, baselineStep);

          placements.push({
              id: block.id,
              text: block.text,
              x: stackX,
              y,
              width: fontSize * 5, 
              height,
              rotation: 0,
              fontSize,
              opacity: 1,
              zIndex: 10 - i,
              scale: 1
          });
          cursorY += height;
      });

  } else if (mode === 'scatter') {
      blocks.forEach((block, i) => {
          const fontSize = 150 * block.weight * (1 + rng.range(-scaleVariance, scaleVariance));
          const rot = rng.range(-rotationVariance, rotationVariance) * 45; 
          
          const x = rng.range(safeZone.x, safeZone.x + safeZone.w);
          const y = rng.range(safeZone.y, safeZone.y + safeZone.h);

          placements.push({
              id: block.id,
              text: block.text,
              x: snapToGrid ? snap(x, colWidth) : x,
              y: snapToGrid ? snap(y, baselineStep) : y,
              width: fontSize * 3,
              height: fontSize,
              rotation: snapToGrid ? Math.round(rot/90)*90 : rot,
              fontSize,
              opacity: 1,
              zIndex: rng.range(0, 100),
              scale: 1
          });
      });
  } else if (mode === 'radial') {
      const centerX = w/2;
      const centerY = h/2;
      const radiusStep = Math.min(w,h) / (blocks.length * 2);
      
      blocks.forEach((block, i) => {
          const angle = (i / blocks.length) * Math.PI * 2;
          const r = (i+1) * radiusStep;
          placements.push({
              id: block.id,
              text: block.text,
              x: centerX + Math.cos(angle) * r,
              y: centerY + Math.sin(angle) * r,
              rotation: (angle * 180 / Math.PI) + 90,
              fontSize: 100,
              opacity: 1,
              zIndex: 10-i,
              scale: 1
          });
      });
  }

  // 2. APPLY GEOMETRY MODIFIERS
  
  // WAVE
  if (wave.enabled) {
      placements.forEach(p => {
          const offset = Math.sin((p.x * wave.frequency) + wave.speed) * wave.amplitude;
          if (wave.axis === 'y') p.y += offset;
          else p.x += offset;
          
          p.rotation += Math.cos((p.x * wave.frequency)) * 10; 
      });
  }

  // REPEAT (ECHO)
  if (repeat.enabled && repeat.count > 1) {
      const originalPlacements = [...placements];
      placements = []; // Rebuild
      
      // For each original item, generate N copies
      originalPlacements.forEach(orig => {
          for (let i = 0; i < repeat.count; i++) {
              // Echo placement
              // Opacity logic:
              // i=0 (closest to orig): opacity = orig * alpha
              // i=1: opacity = orig * alpha * decay
              // i=2: opacity = orig * alpha * decay^2
              const baseOpacity = orig.opacity || 1;
              const stepOpacity = baseOpacity * repeat.alpha * Math.pow(repeat.decay, i);
              
              placements.push({
                  ...orig,
                  id: `${orig.id}_rep_${i}`,
                  x: orig.x + (repeat.offsetX * i),
                  y: orig.y + (repeat.offsetY * i),
                  scale: (orig.scale || 1) * Math.pow(repeat.scale, i),
                  opacity: stepOpacity,
                  zIndex: orig.zIndex - i
              });
          }
      });
  }

  // MIRROR (SYMMETRY)
  if (mirror.enabled && mirror.axis !== 'none') {
      const mirrors = [];
      const cx = w/2;
      const cy = h/2;
      
      placements.forEach(p => {
          if (mirror.axis === 'x' || mirror.axis === 'xy') {
              mirrors.push({
                  ...p,
                  id: `${p.id}_mx`,
                  x: cx + (cx - p.x),
                  rotation: -p.rotation
              });
          }
          if (mirror.axis === 'y' || mirror.axis === 'xy') {
              mirrors.push({
                  ...p,
                  id: `${p.id}_my`,
                  y: cy + (cy - p.y),
                  rotation: -p.rotation
              });
          }
          if (mirror.axis === 'xy') {
               mirrors.push({
                  ...p,
                  id: `${p.id}_mxy`,
                  x: cx + (cx - p.x),
                  y: cy + (cy - p.y),
                  rotation: p.rotation
              });
          }
      });
      placements = [...placements, ...mirrors];
  }

  // KALEIDOSCOPE (RADIAL SYMMETRY)
  if (kaleidoscope.enabled && kaleidoscope.segments > 1) {
      const cx = w/2;
      const cy = h/2;
      const base = [...placements];
      placements = [];
      
      const angleStep = (Math.PI * 2) / kaleidoscope.segments;
      
      for(let s=0; s < kaleidoscope.segments; s++) {
          const theta = s * angleStep;
          const cos = Math.cos(theta);
          const sin = Math.sin(theta);
          
          base.forEach(p => {
              // Translate to origin
              const ox = p.x - cx;
              const oy = p.y - cy;
              
              // Rotate
              const rx = ox * cos - oy * sin;
              const ry = ox * sin + oy * cos;
              
              placements.push({
                  ...p,
                  id: `${p.id}_k${s}`,
                  x: cx + rx,
                  y: cy + ry,
                  rotation: p.rotation + (theta * 180 / Math.PI)
              });
          });
      }
  }

  return {
      placements,
      grid: params.grid
  };
};
