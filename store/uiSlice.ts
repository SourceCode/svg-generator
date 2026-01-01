/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ToolType } from '../types';

interface UIState {
  activeTool: ToolType;
  selection: {
    selectedBlockId: string | null;
  };
  viewport: {
    zoom: number;
    pan: { x: number; y: number };
  };
  overlays: {
    grid: boolean;
    bounds: boolean;
  };
  panels: {
    leftOpen: boolean;
    rightOpen: boolean;
  };
}

const initialState: UIState = {
  activeTool: 'select',
  selection: {
    selectedBlockId: null,
  },
  viewport: {
    zoom: 0.4,
    pan: { x: 0, y: 0 }
  },
  overlays: {
    grid: true,
    bounds: true
  },
  panels: {
    leftOpen: true,
    rightOpen: true
  }
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setActiveTool: (state, action: PayloadAction<ToolType>) => {
      state.activeTool = action.payload;
    },
    selectBlock: (state, action: PayloadAction<string | null>) => {
      state.selection.selectedBlockId = action.payload;
    },
    setViewport: (state, action: PayloadAction<Partial<UIState['viewport']>>) => {
      state.viewport = { ...state.viewport, ...action.payload };
    },
    toggleOverlay: (state, action: PayloadAction<keyof UIState['overlays']>) => {
      state.overlays[action.payload] = !state.overlays[action.payload];
    },
    togglePanel: (state, action: PayloadAction<'left' | 'right'>) => {
      if (action.payload === 'left') state.panels.leftOpen = !state.panels.leftOpen;
      if (action.payload === 'right') state.panels.rightOpen = !state.panels.rightOpen;
    }
  }
});

export const { setActiveTool, selectBlock, setViewport, toggleOverlay, togglePanel } = uiSlice.actions;
export default uiSlice.reducer;
