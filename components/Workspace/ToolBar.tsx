/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { Drawer, List, ListItem, IconButton, Tooltip, Divider, Box } from '@mui/material';
import { MousePointer2, Type, Hand, Search, Pipette, Plus, Minus, Maximize } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { setActiveTool, setViewport } from '../../store/uiSlice';
import { ToolType } from '../../types';

const TOOLBAR_WIDTH = 50;

export const ToolBar: React.FC = () => {
  const dispatch = useDispatch();
  const activeTool = useSelector((state: RootState) => state.ui.activeTool);
  const zoom = useSelector((state: RootState) => state.ui.viewport.zoom);

  const tools: { id: ToolType; icon: React.ReactNode; label: string }[] = [
    { id: 'select', icon: <MousePointer2 size={20} />, label: 'Select & Move (V)' },
    { id: 'text', icon: <Type size={20} />, label: 'Text Block (T)' },
    { id: 'pan', icon: <Hand size={20} />, label: 'Pan Canvas (H)' },
    { id: 'hand', icon: <Search size={20} />, label: 'Zoom Tool (Z)' },
  ];

  const handleZoom = (delta: number) => {
      const newZoom = Math.max(0.1, Math.min(5, zoom + delta));
      dispatch(setViewport({ zoom: newZoom }));
  };

  const resetZoom = () => {
      dispatch(setViewport({ zoom: 1, pan: { x: 0, y: 0 } }));
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: TOOLBAR_WIDTH,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { width: TOOLBAR_WIDTH, boxSizing: 'border-box', top: 48, height: 'calc(100% - 48px)', display: 'flex', alignItems: 'center', pt: 2 },
      }}
    >
      <List sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {tools.map((tool) => (
            <Tooltip key={tool.id} title={tool.label} placement="right">
                <ListItem disablePadding sx={{ display: 'flex', justifyContent: 'center' }}>
                    <IconButton 
                        onClick={() => dispatch(setActiveTool(tool.id))}
                        sx={{ 
                            color: activeTool === tool.id ? 'primary.main' : 'text.secondary',
                            bgcolor: activeTool === tool.id ? 'rgba(255,0,0,0.1)' : 'transparent',
                            borderRadius: 1,
                            width: 36,
                            height: 36
                        }}
                    >
                        {tool.icon}
                    </IconButton>
                </ListItem>
            </Tooltip>
        ))}
        
        <Divider sx={{ width: '80%', my: 2 }} />

        <Tooltip title="Zoom In" placement="right">
             <ListItem disablePadding sx={{ display: 'flex', justifyContent: 'center' }}>
                 <IconButton onClick={() => handleZoom(0.1)} sx={{ width: 36, height: 36, color: 'text.secondary' }}>
                     <Plus size={18} />
                 </IconButton>
             </ListItem>
        </Tooltip>
        <Tooltip title="Zoom Out" placement="right">
             <ListItem disablePadding sx={{ display: 'flex', justifyContent: 'center' }}>
                 <IconButton onClick={() => handleZoom(-0.1)} sx={{ width: 36, height: 36, color: 'text.secondary' }}>
                     <Minus size={18} />
                 </IconButton>
             </ListItem>
        </Tooltip>
        <Tooltip title="Reset View (100%)" placement="right">
             <ListItem disablePadding sx={{ display: 'flex', justifyContent: 'center' }}>
                 <IconButton onClick={resetZoom} sx={{ width: 36, height: 36, color: 'text.secondary' }}>
                     <Maximize size={16} />
                 </IconButton>
             </ListItem>
        </Tooltip>

      </List>
    </Drawer>
  );
};
