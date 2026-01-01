/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { configureStore } from '@reduxjs/toolkit';
import engineReducer from './engineSlice';
import uiReducer from './uiSlice';

export const store = configureStore({
  reducer: {
    engine: engineReducer,
    ui: uiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
