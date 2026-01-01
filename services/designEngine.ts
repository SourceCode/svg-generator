/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { EngineParams, RenderQueue } from "../types";
import { solveLayout } from "./layoutSolver";
import { AVAILABLE_FONTS } from "./fontData";
import { generateUUID, RNG } from "./procedural";

export const INITIAL_PARAMS: EngineParams = {
  seed: "initial-seed-1234",
  prompt: "TYPOGRAPHY",
  canvas: { w: 1920, h: 1080 },
  debugMode: false,
  overrides: {},
  layerNames: {}, // New mapping for custom IDs
  activeStyle: "DEFAULT",
  activeComposition: "CENTRAL",

  transform: {
      rotate: 0,
      skewX: 0,
      perspective: 0
  },
  
  typography: {
    text: "TYPOGRAPHY",
    fontFamily: "Oswald",
    axes: { weight: 700, width: 100, slant: 0, opticalSize: 12 },
    tracking: 0.05,
    leading: 1.0,
    alignment: "center",
    casing: "uppercase",
    renderMode: "path",
    strokeWidth: 0
  },
  
  grid: {
    columns: 12,
    gutter: 20,
    margin: 80,
    baselineStep: 10,
    snapToGrid: true,
    visible: true
  },
  
  layout: {
    mode: "stack",
    anchor: "center",
    anchorX: 0.5,
    anchorY: 0.5,
    density: 0.8,
    scaleVariance: 0,
    rotationVariance: 0
  },

  geometry: {
      repeat: { enabled: false, count: 5, offsetX: 10, offsetY: 10, scale: 0.95, alpha: 0.8, decay: 0.9 },
      mirror: { enabled: false, axis: 'x', gap: 0 },
      kaleidoscope: { enabled: false, segments: 6 },
      wave: { enabled: false, axis: 'y', amplitude: 50, frequency: 0.01, speed: 0 }
  },
  
  effects: [
      { id: 'fx1', type: 'noise', enabled: true, params: { opacity: 0.1, scale: 1 } },
      { id: 'fx2', type: 'distortion', enabled: false, params: { amount: 20, frequency: 0.01 } },
      { id: 'fx3', type: 'scanlines', enabled: false, params: { opacity: 0.2 } },
      { id: 'fx4', type: 'outline', enabled: false, params: { color: '#ffffff', width: 1 } }
  ],
  
  organic: {
    seed: "organic-seed-1234",
    energy: 0.1,
    entropy: 0
  },
  
  colors: {
    palette: {
        background: "#000000",
        primary: "#FFFFFF",
        secondary: "#333333",
        accent: "#FF0000"
    },
    fillType: 'solid',
    backgroundStyle: 'solid',
    gradientAngle: 135
  }
};

// --- RECIPES ---

export const VISUAL_STYLE_RECIPES: Record<string, Partial<EngineParams>> = {
    "INDUSTRIAL": {
        colors: { palette: { background: "#111111", primary: "#D4D4D4", secondary: "#333333", accent: "#FFD700" }, fillType: 'solid', backgroundStyle: 'noise', gradientAngle: 45 },
        typography: { ...INITIAL_PARAMS.typography, fontFamily: 'Black Ops One', strokeWidth: 0, tracking: 0.05 },
        effects: [
            { id: 'fx1', type: 'noise', enabled: true, params: { opacity: 0.15 } },
            { id: 'fx3', type: 'scanlines', enabled: false, params: { opacity: 0.1 } },
            { id: 'fx4', type: 'outline', enabled: true, params: { width: 1, color: '#FFD700' } }
        ] as any
    },
    "VAPORWAVE": {
        colors: { palette: { background: "#2b003b", primary: "#00ffff", secondary: "#ff00ff", accent: "#ffff00" }, fillType: 'linearGradient', backgroundStyle: 'solid', gradientAngle: 90 },
        typography: { ...INITIAL_PARAMS.typography, fontFamily: 'VCR OSD Mono', strokeWidth: 0, tracking: 0.2 },
        effects: [
            { id: 'fx2', type: 'distortion', enabled: true, params: { amount: 30, frequency: 0.02 } },
            { id: 'fx3', type: 'scanlines', enabled: true, params: { opacity: 0.15 } }
        ] as any
    },
    "CYBERNETIC": {
        colors: { palette: { background: "#000000", primary: "#00FF00", secondary: "#003300", accent: "#AAFFAA" }, fillType: 'solid', backgroundStyle: 'solid', gradientAngle: 180 },
        typography: { ...INITIAL_PARAMS.typography, fontFamily: 'Share Tech Mono', tracking: 0.1, alignment: 'left' },
        grid: { ...INITIAL_PARAMS.grid, columns: 24, gutter: 5, visible: true },
        effects: [
            { id: 'fx3', type: 'scanlines', enabled: true, params: { opacity: 0.3 } },
            { id: 'fx2', type: 'distortion', enabled: true, params: { amount: 10, frequency: 0.5 } }
        ] as any
    },
    "BRUTALIST": {
        colors: { palette: { background: "#F0F0F0", primary: "#000000", secondary: "#111111", accent: "#FF0000" }, fillType: 'solid', backgroundStyle: 'solid', gradientAngle: 0 },
        typography: { ...INITIAL_PARAMS.typography, fontFamily: 'Anton', tracking: -0.05, leading: 0.85 },
        layout: { ...INITIAL_PARAMS.layout, density: 1.2 },
        effects: [] as any
    }
};

export const COMPOSITION_RECIPES: Record<string, Partial<EngineParams>> = {
    "VORTEX": {
        layout: { ...INITIAL_PARAMS.layout, mode: 'stack', anchor: 'center' },
        geometry: { ...INITIAL_PARAMS.geometry, kaleidoscope: { enabled: true, segments: 8 }, wave: { enabled: true, axis: 'x', amplitude: 20, frequency: 0.05, speed: 0 } }
    },
    "ECHO": {
        geometry: { ...INITIAL_PARAMS.geometry, repeat: { enabled: true, count: 8, offsetX: 15, offsetY: 15, scale: 0.9, alpha: 0.8, decay: 0.9 } }
    },
    "MIRROR": {
        geometry: { ...INITIAL_PARAMS.geometry, mirror: { enabled: true, axis: 'x', gap: 0 } }
    },
    "WAVE": {
        geometry: { ...INITIAL_PARAMS.geometry, wave: { enabled: true, axis: 'y', amplitude: 80, frequency: 0.02, speed: 0 } }
    },
    "SWISS": {
        layout: { ...INITIAL_PARAMS.layout, mode: 'grid', anchorX: 0, anchorY: 0 },
        grid: { ...INITIAL_PARAMS.grid, columns: 12, snapToGrid: true },
        typography: { ...INITIAL_PARAMS.typography, alignment: 'left' }
    }
};

export const PRESETS: Record<string, Partial<EngineParams>> = {
    "DEFAULT": INITIAL_PARAMS,
};

// --- RANDOMIZATION ENGINE ---

export const generateRandomConfig = (currentPrompt: string): EngineParams => {
    const seed = generateUUID();
    const rng = new RNG(seed);

    // Pick Random Font
    const font = rng.pick(AVAILABLE_FONTS);
    
    // Pick Layout Mode
    const layoutModes: EngineParams['layout']['mode'][] = ['stack', 'grid', 'scatter', 'radial'];
    const mode = rng.pick(layoutModes);

    // Pick Colors
    const palette = rng.pick([
        { bg: "#000000", pri: "#FFFFFF", sec: "#333333", acc: "#FF0000" },
        { bg: "#f0f0f0", pri: "#000000", sec: "#1a1a1a", acc: "#0033cc" },
        { bg: "#1a1a1a", pri: "#00ff00", sec: "#004400", acc: "#ffffff" },
        { bg: "#000000", pri: "#ffff00", sec: "#444400", acc: "#ffffff" },
        { bg: "#ffffff", pri: "#ff00ff", sec: "#000000", acc: "#00ffff" },
        { bg: "#222222", pri: "#ff3300", sec: "#660000", acc: "#ff9900" },
        { bg: "#050505", pri: "#ececec", sec: "#333333", acc: "#555555" },
        { bg: "#2b003b", pri: "#00ffff", sec: "#ff00ff", acc: "#ffff00" },
        { bg: "#001f3f", pri: "#7FDBFF", sec: "#0074D9", acc: "#FF851B" },
    ]);
    const fillType = rng.pick(['solid', 'linearGradient'] as const);

    return {
        ...INITIAL_PARAMS,
        seed: seed,
        prompt: currentPrompt,
        layerNames: {},
        
        typography: {
            ...INITIAL_PARAMS.typography,
            fontFamily: font,
            tracking: rng.range(-0.1, 0.3),
            leading: rng.range(0.8, 1.5),
            alignment: rng.pick(['left', 'center', 'right']),
            strokeWidth: rng.chance(0.3) ? rng.range(0.5, 3) : 0,
            renderMode: rng.chance(0.8) ? 'path' : 'text'
        },

        layout: {
            ...INITIAL_PARAMS.layout,
            mode: mode,
            anchorX: rng.range(0.1, 0.9),
            anchorY: rng.range(0.2, 0.8),
            density: rng.range(0.5, 1.5),
            scaleVariance: mode === 'scatter' ? rng.range(0.2, 0.8) : rng.range(0, 0.2),
            rotationVariance: mode === 'scatter' ? rng.range(0.1, 0.5) : 0
        },
        
        geometry: {
            repeat: { 
                enabled: rng.chance(0.2), 
                count: Math.floor(rng.range(3, 10)), 
                offsetX: rng.range(-30, 30), 
                offsetY: rng.range(-30, 30), 
                scale: rng.range(0.8, 1.1), 
                alpha: rng.range(0.5, 1.0),
                decay: rng.range(0.5, 0.95) 
            },
            mirror: { 
                enabled: rng.chance(0.15), 
                axis: rng.pick(['x', 'y', 'xy']), 
                gap: 0 
            },
            kaleidoscope: { 
                enabled: rng.chance(0.1), 
                segments: Math.floor(rng.range(4, 12)) 
            },
            wave: { 
                enabled: rng.chance(0.15), 
                axis: rng.pick(['x', 'y']), 
                amplitude: rng.range(20, 100), 
                frequency: rng.range(0.005, 0.05), 
                speed: 0 
            }
        },

        grid: {
            ...INITIAL_PARAMS.grid,
            columns: Math.floor(rng.range(2, 24)),
            gutter: Math.floor(rng.range(0, 50))
        },

        colors: {
            ...INITIAL_PARAMS.colors,
            palette: {
                background: palette.bg,
                primary: palette.pri,
                secondary: palette.sec,
                accent: palette.acc
            },
            fillType: fillType,
            backgroundStyle: rng.chance(0.2) ? 'noise' : 'solid',
            gradientAngle: Math.floor(rng.range(0, 360))
        },

        transform: {
            rotate: rng.chance(0.3) ? rng.range(-15, 15) : 0,
            skewX: rng.chance(0.3) ? rng.range(-20, 20) : 0,
            perspective: 0
        },

        effects: [
            { id: 'fx1', type: 'noise', enabled: rng.chance(0.7), params: { opacity: rng.range(0.05, 0.25), scale: 1 } },
            { id: 'fx2', type: 'distortion', enabled: rng.chance(0.3), params: { amount: rng.range(10, 60), frequency: rng.range(0.01, 0.05) } },
            { id: 'fx3', type: 'scanlines', enabled: rng.chance(0.3), params: { opacity: rng.range(0.1, 0.4) } },
            { id: 'fx4', type: 'outline', enabled: rng.chance(0.3), params: { color: palette.acc, width: rng.range(1, 3) } }
        ],

        organic: {
            seed: generateUUID(),
            energy: rng.range(0, 0.8),
            entropy: rng.range(0, 0.5)
        },
        
        activeStyle: "RANDOM",
        activeComposition: "RANDOM"
    };
};

export const generateRenderQueue = (
    prompt: string,
    _composition: any, 
    _style: any,
    _font: any,
    currentParams: EngineParams
): RenderQueue => {
    const params = { ...currentParams, prompt };
    const layoutPlan = solveLayout(params);
    
    return {
        params,
        elements: [], 
        defs: "",
        background: params.colors.palette.background,
        debug: layoutPlan
    };
};
