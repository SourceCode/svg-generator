/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import { Provider } from 'react-redux';
import { store } from './store/store';
import { theme } from './theme';
import { TopBar } from './components/Workspace/TopBar';
import { ToolBar } from './components/Workspace/ToolBar';
import { RightDock } from './components/Panels/RightDock';
import { LeftDock } from './components/Panels/LeftDock';
import { Canvas } from './components/Workspace/Canvas';

const AppShell: React.FC = () => {
  return (
    <Box sx={{ display: 'flex' }}>
        <CssBaseline />
        <TopBar />
        <ToolBar />
        <LeftDock />
        <Canvas />
        <RightDock />
    </Box>
  );
};

const App: React.FC = () => {
  return (
    <Provider store={store}>
        <ThemeProvider theme={theme}>
            <AppShell />
        </ThemeProvider>
    </Provider>
  );
};

export default App;
