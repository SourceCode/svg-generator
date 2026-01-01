/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

/**
 * @fileoverview Core type definitions for the Typo-Industrial Generative Engine.
 * Defines the data model for typography, layout, geometry, effects, and rendering.
 */

// --- Parametric Primitives ---
export type Unit = "px" | "em" | "%" | "deg";

export enum GenerationStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  RENDERING = 'RENDERING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export type CompositionStyle = string;
export type VisualStyle = string;

// --- Typography ---
export type FontAxes = {
  weight: number; // 100-900
  width: number;  // 50-150
  slant: number;  // -15 to 0
  opticalSize: number; // 6-72
};

export interface TypographyDesign {
  fontFamily: string;
  layoutMode: string;
  style: string;
  composition: string;
  lines: {
    text: string;
    scale: number;
    tracking: number;
    alignment: 'left' | 'center' | 'right';
    offsetY?: number;
  }[];
  colors: {
    primary: string;
    background: string;
    accent: string;
  };
}

export interface TypographyParams {
  text: string;
  fontFamily: string;
  axes: FontAxes;
  /** Letter spacing in em units */
  tracking: number; 
  /** Line height multiplier */
  leading: number;  
  alignment: 'left' | 'center' | 'right' | 'justify';
  casing: 'uppercase' | 'lowercase' | 'preserve';
  renderMode: 'path' | 'text';
  strokeWidth: number; // Fallback for weight or stylistic choice
}

// --- Composition & Grid ---
export interface GridParams {
  columns: number;
  gutter: number;
  margin: number;
  baselineStep: number;
  snapToGrid: boolean;
  visible: boolean;
}

export interface LayoutParams {
  mode: 'stack' | 'grid' | 'scatter' | 'radial';
  anchor: string;
  /** Horizontal Pivot (0..1) */
  anchorX: number; 
  /** Vertical Pivot (0..1) */
  anchorY: number; 
  /** Packing tightness (0..1) */
  density: number; 
  scaleVariance: number; // 0..1
  rotationVariance: number; // 0..1
}

// --- Geometry Modifiers (New) ---
export interface GeometryParams {
    repeat: { 
        enabled: boolean; 
        count: number; 
        offsetX: number; 
        offsetY: number; 
        /** Scale multiplier per step (e.g. 0.9 gets smaller, 1.1 gets bigger) */
        scale: number; 
        /** Initial opacity for the repeated elements (0-1) */
        alpha: number;
        /** Opacity multiplier per step (e.g. 0.8 fades out) */
        decay: number; 
    };
    mirror: { 
        enabled: boolean; 
        axis: 'x' | 'y' | 'xy' | 'none';
        gap: number;
    };
    kaleidoscope: { 
        enabled: boolean; 
        segments: number; 
    };
    wave: { 
        enabled: boolean; 
        axis: 'x' | 'y';
        amplitude: number; 
        frequency: number; 
        speed: number; 
    };
}

// --- Effects & Rendering ---
export interface EffectLayer {
    id: string;
    type: 'noise' | 'blur' | 'distortion' | 'scanlines' | 'outline' | 'glitch';
    enabled: boolean;
    params: Record<string, any>;
}

export type ColorStrategy = 'solid' | 'linearGradient' | 'radialGradient';
export type BlendMode = 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'color-dodge' | 'color-burn' | 'hard-light' | 'soft-light' | 'difference' | 'exclusion' | 'hue' | 'saturation' | 'color' | 'luminosity';

export interface OrganicControls {
  seed: string;
  energy: number;   // 0..1 (Overall chaos/intensity)
  entropy: number;  // 0..1 (Randomness factor)
}

// --- Root Engine Params ---
export interface EngineParams {
  // Meta
  seed: string;
  prompt: string; 
  
  canvas: { w: number; h: number };

  transform: {
    rotate: number;
    skewX: number;
    perspective: number;
  };
  
  typography: TypographyParams;
  grid: GridParams;
  layout: LayoutParams;
  geometry: GeometryParams; // Added
  effects: EffectLayer[];
  organic: OrganicControls;
  
  colors: {
    palette: {
      background: string;
      primary: string;
      secondary: string;
      accent: string;
    };
    fillType: ColorStrategy;
    backgroundStyle: 'solid' | 'noise';
    gradientAngle: number;
  };

  debugMode: boolean;
  overrides: Record<string, any>; // Stores x, y, opacity, blendMode, visible
  layerNames: Record<string, string>; // Maps internal IDs (blk_0) to Custom IDs (hero_text)
  
  // Active Metadata
  activeStyle: string;
  activeComposition: string;
}

// --- Render Output ---
export interface RenderElement {
  id: string;
  type: 'text' | 'path' | 'shape';
  content?: string; 
  pathData?: string; 
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scale: number;
  opacity: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  fontFamily: string;
  fontSize: number;
  tracking: number;
  zIndex: number;
  blur?: number; // Added
}

export interface RenderQueue {
  params: EngineParams;
  elements: RenderElement[];
  defs: string;
  background: string;
  debug?: LayoutPlan;
}

export interface LayoutPlan {
  placements: any[];
  grid: GridParams;
}

export interface GeneratedSvg {
  id: string;
  content: string;
  params: EngineParams;
  debug?: LayoutPlan;
  prompt?: string;
  design: {
    style: string;
    composition: string;
  };
}

// --- UI Types ---
export type ToolType = 'select' | 'text' | 'pan' | 'hand' | 'eyedropper';

/** 
 * Utility type to allow action payloads to opt-out of history tracking.
 * Used for high-frequency updates like dragging sliders.
 */
export type WithSkipHistory<T> = T & { _skipHistory?: boolean };
