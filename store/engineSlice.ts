/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

/**
 * @fileoverview Redux slice for the main Engine state.
 * Manages the current configuration, undo/redo history, and modification actions.
 * Implements a `_skipHistory` flag pattern to optimize high-frequency UI updates.
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { EngineParams, LayoutPlan, EffectLayer, GeometryParams, WithSkipHistory } from '../types';
import { INITIAL_PARAMS, PRESETS, generateRandomConfig, VISUAL_STYLE_RECIPES, COMPOSITION_RECIPES } from '../services/designEngine';
import { generateUUID } from '../services/procedural';

interface EngineState {
  past: EngineParams[];
  present: EngineParams;
  future: EngineParams[];
  lastLayout: LayoutPlan | null;
}

const initialState: EngineState = {
  past: [],
  present: INITIAL_PARAMS,
  future: [],
  lastLayout: null
};

// Helper to push history
const pushHistory = (state: EngineState) => {
    // Limit history size to 50
    if (state.past.length >= 50) state.past.shift();
    state.past.push(JSON.parse(JSON.stringify(state.present)));
    state.future = [];
};

// Helper to handle history skipping in payload
// Removes the _skipHistory flag and returns the clean payload
const checkHistory = <T>(state: EngineState, payload: WithSkipHistory<T>): T => {
    const { _skipHistory, ...data } = payload;
    if (!_skipHistory) {
        pushHistory(state);
    }
    return data as T;
};

const engineSlice = createSlice({
  name: 'engine',
  initialState,
  reducers: {
    undo: (state) => {
        if (state.past.length > 0) {
            const previous = state.past.pop();
            if (previous) {
                state.future.push(state.present);
                state.present = previous;
            }
        }
    },
    redo: (state) => {
        if (state.future.length > 0) {
            const next = state.future.pop();
            if (next) {
                state.past.push(state.present);
                state.present = next;
            }
        }
    },
    setLastLayout: (state, action: PayloadAction<LayoutPlan>) => {
        state.lastLayout = action.payload;
    },
    
    // Generic Deep Update
    updateParams: (state, action: PayloadAction<WithSkipHistory<Partial<EngineParams>>>) => {
        const payload = checkHistory(state, action.payload);
        state.present = { ...state.present, ...payload };
    },
    
    setPrompt: (state, action: PayloadAction<string>) => {
        pushHistory(state);
        state.present.prompt = action.payload;
    },
    
    // --- TEXT BLOCK MANAGEMENT ---
    addTextBlock: (state, action: PayloadAction<string | { text: string; x: number; y: number }>) => {
        pushHistory(state);
        let text = "NEW TEXT";
        let x: number | undefined;
        let y: number | undefined;

        if (typeof action.payload === 'string') {
            text = action.payload;
        } else {
            text = action.payload.text;
            x = action.payload.x;
            y = action.payload.y;
        }

        // 1. Update Prompt
        state.present.prompt = state.present.prompt ? `${state.present.prompt} | ${text}` : text;
        
        // 2. If coordinates provided, set override for the new block ID
        if (x !== undefined && y !== undefined) {
            // The new block index is the last one
            const blocks = state.present.prompt.split('|');
            const newIndex = blocks.length - 1;
            const newId = `blk_${newIndex}`;
            
            state.present.overrides = {
                ...state.present.overrides,
                [newId]: { x, y }
            };
        }
    },
    
    updateTextBlock: (state, action: PayloadAction<{ index: number; text: string }>) => {
        pushHistory(state);
        const parts = state.present.prompt.split('|').map(s => s.trim());
        if (parts[action.payload.index] !== undefined) {
            parts[action.payload.index] = action.payload.text;
            state.present.prompt = parts.join(' | ');
        }
    },
    
    moveBlock: (state, action: PayloadAction<{ fromIndex: number; toIndex: number }>) => {
        const { fromIndex, toIndex } = action.payload;
        const parts = state.present.prompt.split('|').map(s => s.trim());
        
        if (fromIndex >= 0 && fromIndex < parts.length && toIndex >= 0 && toIndex < parts.length) {
            pushHistory(state);
            
            // 1. Swap Text in Prompt
            const temp = parts[fromIndex];
            parts[fromIndex] = parts[toIndex];
            parts[toIndex] = temp;
            state.present.prompt = parts.join(' | ');
            
            // 2. Swap Overrides AND Layer Names
            const fromId = `blk_${fromIndex}`;
            const toId = `blk_${toIndex}`;
            
            const fromOverride = state.present.overrides[fromId];
            const toOverride = state.present.overrides[toId];
            
            const fromName = state.present.layerNames[fromId];
            const toName = state.present.layerNames[toId];

            // Overrides
            const newOverrides = { ...state.present.overrides };
            if (fromOverride) newOverrides[toId] = fromOverride; else delete newOverrides[toId];
            if (toOverride) newOverrides[fromId] = toOverride; else delete newOverrides[fromId];
            state.present.overrides = newOverrides;

            // Names
            const newNames = { ...state.present.layerNames };
            if (fromName) newNames[toId] = fromName; else delete newNames[toId];
            if (toName) newNames[fromId] = toName; else delete newNames[fromId];
            state.present.layerNames = newNames;
        }
    },

    deleteTextBlock: (state, action: PayloadAction<number>) => {
        pushHistory(state);
        const parts = state.present.prompt.split('|').map(s => s.trim());
        if (parts[action.payload] !== undefined) {
            parts.splice(action.payload, 1);
            state.present.prompt = parts.join(' | ');
            
            const newOverrides: Record<string, any> = {};
            const newNames: Record<string, string> = {};

            // Shift Logic
            for (let i = 0; i <= parts.length; i++) { // parts.length is new length (one less)
                 // If old index was < payload, keep as is
                 if (i < action.payload) {
                     const id = `blk_${i}`;
                     if (state.present.overrides[id]) newOverrides[id] = state.present.overrides[id];
                     if (state.present.layerNames[id]) newNames[id] = state.present.layerNames[id];
                 } 
                 // If old index was > payload, shift down
                 else if (i > action.payload) {
                     // The item at old index i, moves to i-1
                     const oldId = `blk_${i}`;
                     const newId = `blk_${i-1}`;
                     if (state.present.overrides[oldId]) newOverrides[newId] = state.present.overrides[oldId];
                     if (state.present.layerNames[oldId]) newNames[newId] = state.present.layerNames[oldId];
                 }
                 // If i == payload, it's deleted, do nothing.
            }
            state.present.overrides = newOverrides;
            state.present.layerNames = newNames;
        }
    },

    renameLayer: (state, action: PayloadAction<{ id: string; name: string }>) => {
        // No history push needed for simple rename
        state.present.layerNames = {
            ...state.present.layerNames,
            [action.payload.id]: action.payload.name
        };
    },

    setOverride: (state, action: PayloadAction<{ id: string; [key: string]: any }>) => {
        // Overrides (dragging) typically handle their own history or don't need it per frame
        // But for completeness, we default to no history unless manual? 
        // Actually drag operations in Canvas handle history manually if needed.
        // For dragging, we definitely don't want history per frame.
        state.present.overrides = {
            ...state.present.overrides,
            [action.payload.id]: {
                ...(state.present.overrides[action.payload.id] || {}),
                ...action.payload
            }
        };
    },
    
    setSeed: (state, action: PayloadAction<string>) => {
        pushHistory(state);
        state.present.seed = action.payload;
    },
    
    randomizeConfiguration: (state) => {
        pushHistory(state);
        const newParams = generateRandomConfig(state.present.prompt);
        state.present = newParams;
    },

    setTypography: (state, action: PayloadAction<WithSkipHistory<Partial<EngineParams['typography']>>>) => {
        const payload = checkHistory(state, action.payload);
        state.present.typography = { ...state.present.typography, ...payload };
    },
    setLayout: (state, action: PayloadAction<WithSkipHistory<Partial<EngineParams['layout']>>>) => {
        const payload = checkHistory(state, action.payload);
        state.present.layout = { ...state.present.layout, ...payload };
    },
    setGeometry: (state, action: PayloadAction<WithSkipHistory<Partial<GeometryParams>>>) => {
        const payload = checkHistory(state, action.payload);
        const newGeo = { ...state.present.geometry };
        if (payload.repeat) newGeo.repeat = { ...newGeo.repeat, ...payload.repeat };
        if (payload.mirror) newGeo.mirror = { ...newGeo.mirror, ...payload.mirror };
        if (payload.kaleidoscope) newGeo.kaleidoscope = { ...newGeo.kaleidoscope, ...payload.kaleidoscope };
        if (payload.wave) newGeo.wave = { ...newGeo.wave, ...payload.wave };
        state.present.geometry = newGeo;
    },
    setEffects: (state, action: PayloadAction<WithSkipHistory<EffectLayer[]>>) => {
        // Effects array replacement usually warrants history
        // But if dragging effect param, we might want to skip.
        // Array replacement is heavy, so we assume checkHistory handles simple payload.
        // However, payload is array. We need to wrap it if we want to support skipping?
        // Actually the payload is just the array in the original code. 
        // We need to change the call site if we want to skip history.
        // But since we can't easily change the payload type of a direct array without wrapping,
        // We will assume Effect updates via drag use updateParams or we force history for now.
        // Alternative: Cast payload to any to check for property, but array property assignment is messy.
        // For simplicity, setEffects always pushes history for now, unless we wrap it.
        pushHistory(state); 
        state.present.effects = action.payload as EffectLayer[];
    },
    setGrid: (state, action: PayloadAction<WithSkipHistory<Partial<EngineParams['grid']>>>) => {
        const payload = checkHistory(state, action.payload);
        state.present.grid = { ...state.present.grid, ...payload };
    },
    setColors: (state, action: PayloadAction<WithSkipHistory<Partial<EngineParams['colors']>>>) => {
        const payload = checkHistory(state, action.payload);
        state.present.colors = { ...state.present.colors, ...payload };
    },

    applyVisualStyle: (state, action: PayloadAction<string>) => {
        pushHistory(state);
        state.present.activeStyle = action.payload;
        const recipe = VISUAL_STYLE_RECIPES[action.payload];
        if (recipe) {
             state.present = { ...state.present, ...recipe, seed: generateUUID() };
             if (recipe.typography) state.present.typography = { ...state.present.typography, ...recipe.typography };
             if (recipe.colors) state.present.colors = { ...state.present.colors, ...recipe.colors };
             if (recipe.effects) state.present.effects = [...recipe.effects];
        }
    },
    
    applyCompositionStyle: (state, action: PayloadAction<string>) => {
        pushHistory(state);
        state.present.activeComposition = action.payload;
        const recipe = COMPOSITION_RECIPES[action.payload];
        if (recipe) {
             state.present = { ...state.present, ...recipe, seed: generateUUID() };
             if (recipe.layout) state.present.layout = { ...state.present.layout, ...recipe.layout };
             if (recipe.geometry) state.present.geometry = { ...state.present.geometry, ...recipe.geometry };
             if (recipe.grid) state.present.grid = { ...state.present.grid, ...recipe.grid };
             if (recipe.typography) state.present.typography = { ...state.present.typography, ...recipe.typography };
        }
    },

    loadPreset: (state, action: PayloadAction<string>) => {
        const preset = PRESETS[action.payload as keyof typeof PRESETS];
        if (preset) {
            pushHistory(state);
            state.present = {
                ...state.present,
                ...preset,
                seed: generateUUID(),
                typography: { ...state.present.typography, ...preset.typography },
                layout: { ...state.present.layout, ...preset.layout },
                grid: { ...state.present.grid, ...preset.grid },
                geometry: { ...state.present.geometry, ...preset.geometry },
                effects: preset.effects ? [...preset.effects] : [...state.present.effects],
                colors: { ...state.present.colors, ...preset.colors }
            };
        }
    },
    
    resetAll: (state) => {
        pushHistory(state);
        state.present = INITIAL_PARAMS;
    }
  }
});

export const { 
  undo, redo, setLastLayout, updateParams,
  setPrompt, setSeed, randomizeConfiguration,
  setTypography, setLayout, setGeometry, setEffects, setGrid, setColors,
  applyVisualStyle, applyCompositionStyle, loadPreset, resetAll,
  setOverride, addTextBlock, updateTextBlock, deleteTextBlock, moveBlock, renameLayer
} = engineSlice.actions;

export default engineSlice.reducer;
