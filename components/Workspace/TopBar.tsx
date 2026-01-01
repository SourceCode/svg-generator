/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useRef } from 'react';
import { AppBar, Toolbar, Typography, Button, Box, IconButton, Tooltip, Menu, MenuItem, ListItemIcon, ListItemText, Divider } from '@mui/material';
import { Download, RefreshCw, Undo, Redo, Grid3x3, FileJson, FolderOpen, FilePlus, Save, ZoomIn, ZoomOut, Maximize, Trash2, Plus, Bug, MousePointer2, PanelLeft } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { toggleOverlay, setViewport, setActiveTool, togglePanel } from '../../store/uiSlice';
import { randomizeConfiguration, undo, redo, resetAll, updateParams, addTextBlock } from '../../store/engineSlice';

export const TopBar: React.FC = () => {
  const dispatch = useDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State from Redux
  const history = useSelector((state: RootState) => state.engine);
  const currentParams = useSelector((state: RootState) => state.engine.present);
  const viewport = useSelector((state: RootState) => state.ui.viewport);
  const uiState = useSelector((state: RootState) => state.ui);
  const debugMode = currentParams.debugMode;

  // Menu State
  const [fileAnchor, setFileAnchor] = useState<null | HTMLElement>(null);
  const [editAnchor, setEditAnchor] = useState<null | HTMLElement>(null);
  const [viewAnchor, setViewAnchor] = useState<null | HTMLElement>(null);

  // --- HANDLERS ---

  const handleRandomize = () => {
    dispatch(randomizeConfiguration());
  };

  const handleExportSvg = () => {
      const event = new CustomEvent('export-svg');
      window.dispatchEvent(event);
      handleClose();
  };

  const handleClose = () => {
      setFileAnchor(null);
      setEditAnchor(null);
      setViewAnchor(null);
  };

  // FILE OPERATIONS
  const handleNewProject = () => {
      if (confirm("Reset current project? Unsaved changes will be lost.")) {
          dispatch(resetAll());
      }
      handleClose();
  };

  const handleSaveProject = () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentParams));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `project-${currentParams.seed}.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
      handleClose();
  };

  const handleLoadTrigger = () => {
      fileInputRef.current?.click();
      handleClose();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
          try {
              const json = JSON.parse(e.target?.result as string);
              // Basic validation
              if (json && json.seed && json.prompt) {
                  dispatch(updateParams(json));
              } else {
                  alert("Invalid project file.");
              }
          } catch (err) {
              console.error(err);
              alert("Failed to load project file.");
          }
      };
      reader.readAsText(file);
      // Reset input
      event.target.value = '';
  };

  // VIEW OPERATIONS
  const handleZoom = (delta: number) => {
      const newZoom = Math.max(0.1, Math.min(5, viewport.zoom + delta));
      dispatch(setViewport({ zoom: newZoom }));
  };

  const handleResetZoom = () => {
      dispatch(setViewport({ zoom: 1, pan: { x: 0, y: 0 } }));
      handleClose();
  };

  return (
    <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1, height: 48 }}>
      <Toolbar variant="dense" sx={{ minHeight: 48, gap: 2 }}>
        
        {/* Hidden File Input for Loading */}
        <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            accept=".json" 
            onChange={handleFileChange}
        />

        <Typography variant="h6" noWrap component="div" sx={{ mr: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
           <span className="w-3 h-3 bg-red-600 rounded-sm inline-block"></span>
           TypeForge
        </Typography>
        
        {/* --- MENUS --- */}
        <Box sx={{ display: 'flex', gap: 0 }}>
            
            {/* FILE MENU */}
            <Button 
                size="small" 
                sx={{ color: 'text.secondary', minWidth: 'auto', px: 1.5 }}
                onClick={(e) => setFileAnchor(e.currentTarget)}
            >
                File
            </Button>
            <Menu 
                anchorEl={fileAnchor} 
                open={Boolean(fileAnchor)} 
                onClose={handleClose}
                PaperProps={{ sx: { minWidth: 200, mt: 1 } }}
            >
                <MenuItem onClick={handleNewProject}>
                    <ListItemIcon><FilePlus size={16} /></ListItemIcon>
                    <ListItemText primary="New Project" />
                </MenuItem>
                <Divider />
                <MenuItem onClick={handleLoadTrigger}>
                    <ListItemIcon><FolderOpen size={16} /></ListItemIcon>
                    <ListItemText primary="Open JSON..." />
                </MenuItem>
                <MenuItem onClick={handleSaveProject}>
                    <ListItemIcon><Save size={16} /></ListItemIcon>
                    <ListItemText primary="Save JSON" />
                </MenuItem>
                <Divider />
                <MenuItem onClick={handleExportSvg}>
                    <ListItemIcon><Download size={16} /></ListItemIcon>
                    <ListItemText primary="Export SVG" />
                </MenuItem>
            </Menu>

            {/* EDIT MENU */}
            <Button 
                size="small" 
                sx={{ color: 'text.secondary', minWidth: 'auto', px: 1.5 }}
                onClick={(e) => setEditAnchor(e.currentTarget)}
            >
                Edit
            </Button>
            <Menu 
                anchorEl={editAnchor} 
                open={Boolean(editAnchor)} 
                onClose={handleClose}
                PaperProps={{ sx: { minWidth: 200, mt: 1 } }}
            >
                <MenuItem onClick={() => { dispatch(undo()); handleClose(); }} disabled={history.past.length === 0}>
                    <ListItemIcon><Undo size={16} /></ListItemIcon>
                    <ListItemText primary="Undo" />
                    <Typography variant="caption" color="text.secondary">Ctrl+Z</Typography>
                </MenuItem>
                <MenuItem onClick={() => { dispatch(redo()); handleClose(); }} disabled={history.future.length === 0}>
                    <ListItemIcon><Redo size={16} /></ListItemIcon>
                    <ListItemText primary="Redo" />
                    <Typography variant="caption" color="text.secondary">Ctrl+Y</Typography>
                </MenuItem>
                <Divider />
                <MenuItem onClick={() => { dispatch(addTextBlock("New Text")); handleClose(); dispatch(setActiveTool('select')); }}>
                    <ListItemIcon><Plus size={16} /></ListItemIcon>
                    <ListItemText primary="Add Text Layer" />
                </MenuItem>
                <MenuItem onClick={() => { dispatch(randomizeConfiguration()); handleClose(); }}>
                    <ListItemIcon><RefreshCw size={16} /></ListItemIcon>
                    <ListItemText primary="Randomize All" />
                </MenuItem>
            </Menu>

            {/* VIEW MENU */}
            <Button 
                size="small" 
                sx={{ color: 'text.secondary', minWidth: 'auto', px: 1.5 }}
                onClick={(e) => setViewAnchor(e.currentTarget)}
            >
                View
            </Button>
            <Menu 
                anchorEl={viewAnchor} 
                open={Boolean(viewAnchor)} 
                onClose={handleClose}
                PaperProps={{ sx: { minWidth: 200, mt: 1 } }}
            >
                <MenuItem onClick={() => { dispatch(togglePanel('left')); handleClose(); }}>
                    <ListItemIcon><PanelLeft size={16} /></ListItemIcon>
                    <ListItemText primary={uiState.panels.leftOpen ? "Hide Hierarchy" : "Show Hierarchy"} />
                </MenuItem>
                <Divider />
                <MenuItem onClick={() => handleZoom(0.1)}>
                    <ListItemIcon><ZoomIn size={16} /></ListItemIcon>
                    <ListItemText primary="Zoom In" />
                </MenuItem>
                <MenuItem onClick={() => handleZoom(-0.1)}>
                    <ListItemIcon><ZoomOut size={16} /></ListItemIcon>
                    <ListItemText primary="Zoom Out" />
                </MenuItem>
                <MenuItem onClick={handleResetZoom}>
                    <ListItemIcon><Maximize size={16} /></ListItemIcon>
                    <ListItemText primary="Fit to Screen" />
                </MenuItem>
                <Divider />
                <MenuItem onClick={() => { dispatch(toggleOverlay('grid')); handleClose(); }}>
                    <ListItemIcon><Grid3x3 size={16} /></ListItemIcon>
                    <ListItemText primary="Toggle Grid" />
                </MenuItem>
                <MenuItem onClick={() => { dispatch(updateParams({ debugMode: !debugMode })); handleClose(); }}>
                    <ListItemIcon><Bug size={16} /></ListItemIcon>
                    <ListItemText primary="Toggle Debug Mode" />
                </MenuItem>
            </Menu>
        </Box>

        <Box sx={{ flexGrow: 1 }} />
        
        {/* Quick Actions (Right Side) */}
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
             <Tooltip title="Toggle Hierarchy">
                <IconButton size="small" onClick={() => dispatch(togglePanel('left'))} sx={{ color: uiState.panels.leftOpen ? 'primary.main' : 'text.primary' }}>
                    <PanelLeft size={16} />
                </IconButton>
             </Tooltip>

             <Box sx={{ width: 1, height: 20, bgcolor: 'divider', mx: 1 }} />

             <Tooltip title="Undo">
                <span>
                    <IconButton size="small" onClick={() => dispatch(undo())} disabled={history.past.length === 0} sx={{ color: 'text.primary' }}>
                        <Undo size={16} />
                    </IconButton>
                </span>
             </Tooltip>
             <Tooltip title="Redo">
                <span>
                    <IconButton size="small" onClick={() => dispatch(redo())} disabled={history.future.length === 0} sx={{ color: 'text.primary' }}>
                        <Redo size={16} />
                    </IconButton>
                </span>
             </Tooltip>

             <Box sx={{ width: 1, height: 20, bgcolor: 'divider', mx: 1 }} />

             <Tooltip title="Randomize Everything">
                <IconButton size="small" onClick={handleRandomize} sx={{ color: 'text.primary' }}>
                    <RefreshCw size={16} />
                </IconButton>
             </Tooltip>
             
             <Tooltip title="Toggle Grid">
                <IconButton size="small" onClick={() => dispatch(toggleOverlay('grid'))} sx={{ color: 'text.primary' }}>
                    <Grid3x3 size={16} />
                </IconButton>
             </Tooltip>

             <Box sx={{ width: 1, height: 20, bgcolor: 'divider', mx: 1 }} />

             <Button 
                variant="contained" 
                size="small" 
                color="primary" 
                startIcon={<Download size={14} />}
                onClick={handleExportSvg}
                sx={{ borderRadius: 0 }}
             >
                Export
             </Button>
        </Box>

      </Toolbar>
    </AppBar>
  );
};
