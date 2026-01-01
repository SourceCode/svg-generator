/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

/**
 * @fileoverview Main Canvas component.
 * Responsible for displaying the rendered SVG, handling interactive tools (selection, dragging, text input),
 * and coordinating the rendering pipeline via effects.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Box, Paper, TextField } from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store/store';
import { generateRenderQueue } from '../../services/designEngine';
import { renderQueueToSvg } from '../../services/renderService';
import { GeneratedSvg } from '../../types';
import { selectBlock, setViewport, setActiveTool } from '../../store/uiSlice';
import { setLastLayout, setOverride, addTextBlock, updateTextBlock } from '../../store/engineSlice';

export const Canvas: React.FC = () => {
  const dispatch = useDispatch();
  const engineParams = useSelector((state: RootState) => state.engine.present);
  const lastLayout = useSelector((state: RootState) => state.engine.lastLayout);
  const uiState = useSelector((state: RootState) => state.ui);
  
  const [svgContent, setSvgContent] = useState<string>('');
  
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // --- INTERACTION STATE ---
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [elementStartPos, setElementStartPos] = useState({ x: 0, y: 0 });

  // --- TEXT INPUT STATE ---
  const [textInput, setTextInput] = useState<{ 
      visible: boolean; 
      screenX: number; 
      screenY: number; 
      svgX: number; 
      svgY: number; 
      value: string;
      editIndex: number | null;
  } | null>(null);

  // --- Generation Effect ---
  // Uses a local variable 'active' to prevent race conditions from async renders
  useEffect(() => {
    let active = true;

    // Generate layout and SVG
    const queue = generateRenderQueue(
        engineParams.prompt,
        null, null, null,
        engineParams
    );

    // Save the calculated layout plan to Redux so we can look up positions later (synchronous)
    if (queue.debug) {
        dispatch(setLastLayout(queue.debug));
    }

    // Async render (font loading, etc)
    renderQueueToSvg(queue).then(svg => {
        if (active) {
            setSvgContent(svg);
        }
    });

    return () => { active = false; };
  }, [engineParams, dispatch]);

  // Focus input when it appears
  useEffect(() => {
      if (textInput?.visible && inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select(); // Select all text for easy replacement
      }
  }, [textInput?.visible]);

  // --- Helpers ---
  const getSvgCoordinates = useCallback((clientX: number, clientY: number) => {
      if (!containerRef.current) return { x: 0, y: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      
      // Calculate scaling factor between Rendered DOM Size and Internal SVG Size
      // Internal Size = engineParams.canvas.w/h
      const scaleX = engineParams.canvas.w / rect.width;
      const scaleY = engineParams.canvas.h / rect.height;
      
      return {
          x: (clientX - rect.left) * scaleX,
          y: (clientY - rect.top) * scaleY
      };
  }, [engineParams.canvas.w, engineParams.canvas.h]);

  // --- Mouse Handlers ---

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
      // 0. If text input is open, let blur handle it, or ignore clicks inside it
      if (textInput?.visible) {
          return; 
      }

      // 1. Pan Tool or Middle Click
      if (uiState.activeTool === 'pan' || e.button === 1) {
          setIsDragging(true);
          setDragStart({ x: e.clientX, y: e.clientY });
          setPanStart({ x: uiState.viewport.pan.x, y: uiState.viewport.pan.y });
          e.preventDefault();
          return;
      }

      // 2. Text Tool: Add Text OR Edit Existing
      if (uiState.activeTool === 'text') {
           const target = (e.target as Element).closest('g.svg-element');
           const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
           const relX = e.clientX - rect.left;
           const relY = e.clientY - rect.top;

           // CHECK: Clicked on existing block?
           if (target) {
               // Prefer data-id (internal) over id (potentially custom)
               const id = (target as HTMLElement).dataset.id || target.getAttribute('id');
               if (id && id.startsWith('blk_')) {
                   const index = parseInt(id.split('_')[1], 10);
                   const currentText = engineParams.prompt.split('|')[index]?.trim() || "";
                   
                   setTextInput({
                       visible: true,
                       screenX: relX,
                       screenY: relY,
                       svgX: 0, // Not needed for edit
                       svgY: 0, // Not needed for edit
                       value: currentText,
                       editIndex: index
                   });
                   return;
               }
           }

           // DEFAULT: Create new block
           const coords = getSvgCoordinates(e.clientX, e.clientY);
           setTextInput({
               visible: true,
               screenX: relX, 
               screenY: relY,
               svgX: coords.x,
               svgY: coords.y,
               value: "",
               editIndex: null
           });
           return;
      }

      // 3. Select & Move Tool
      if (uiState.activeTool === 'select') {
          const target = (e.target as Element).closest('g.svg-element');
          if (target) {
              const id = (target as HTMLElement).dataset.id || target.getAttribute('id');
              if (id) {
                  dispatch(selectBlock(id));
                  
                  // Start Dragging Element
                  setIsDragging(true);
                  setDragStart({ x: e.clientX, y: e.clientY });
                  
                  // Resolve initial position from State
                  let currentX = 0;
                  let currentY = 0;
                  
                  if (engineParams.overrides[id]) {
                      currentX = engineParams.overrides[id].x ?? 0;
                      currentY = engineParams.overrides[id].y ?? 0;
                  } else if (lastLayout) {
                      const p = lastLayout.placements.find((pl: any) => pl.id === id);
                      if (p) {
                          currentX = p.x;
                          currentY = p.y;
                      }
                  }
                  
                  setElementStartPos({ x: currentX, y: currentY });
                  
                  e.stopPropagation(); // Prevent bubbling
              }
          } else {
              // Clicked background -> Deselect
              dispatch(selectBlock(null));
          }
      }
  }, [uiState.activeTool, uiState.viewport.pan, engineParams.overrides, engineParams.prompt, lastLayout, dispatch, getSvgCoordinates, textInput]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
      if (!isDragging) return;

      // PANNING
      if (uiState.activeTool === 'pan' || (uiState.activeTool !== 'select' && uiState.activeTool !== 'text')) {
          const dx = e.clientX - dragStart.x;
          const dy = e.clientY - dragStart.y;
          dispatch(setViewport({ pan: { x: panStart.x + dx, y: panStart.y + dy } }));
      }
      // MOVING ELEMENT
      else if (uiState.activeTool === 'select' && uiState.selection.selectedBlockId) {
          const mouseDx = e.clientX - dragStart.x;
          const mouseDy = e.clientY - dragStart.y;
          const zoom = uiState.viewport.zoom;

          // Convert screen delta to SVG delta
          const dx = mouseDx / zoom;
          const dy = mouseDy / zoom;

          dispatch(setOverride({
              id: uiState.selection.selectedBlockId,
              x: elementStartPos.x + dx,
              y: elementStartPos.y + dy
          }));
      }
  }, [isDragging, uiState.activeTool, uiState.selection.selectedBlockId, uiState.viewport.zoom, dragStart, panStart, elementStartPos, dispatch]);

  const handleMouseUp = useCallback(() => {
      setIsDragging(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
      if (e.ctrlKey || uiState.activeTool === 'hand') { 
          e.preventDefault();
          const zoomSensitivity = 0.001;
          const delta = -e.deltaY * zoomSensitivity;
          const newZoom = Math.max(0.1, Math.min(5, uiState.viewport.zoom + delta));
          dispatch(setViewport({ zoom: newZoom }));
      }
  }, [uiState.viewport.zoom, uiState.activeTool, dispatch]);

  const commitText = () => {
      if (textInput) {
          if (textInput.value.trim()) {
              if (textInput.editIndex !== null) {
                  // Edit Existing
                  dispatch(updateTextBlock({ index: textInput.editIndex, text: textInput.value }));
              } else {
                  // Create New
                  dispatch(addTextBlock({ text: textInput.value, x: textInput.svgX, y: textInput.svgY }));
              }
          }
          dispatch(setActiveTool('select')); // Auto-switch back to select
      }
      setTextInput(null);
  };

  return (
    <Box 
        sx={{ 
            flexGrow: 1, 
            height: 'calc(100vh - 48px)', 
            bgcolor: '#121212', 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            overflow: 'hidden',
            mt: '48px',
            backgroundImage: 'radial-gradient(circle at 1px 1px, #333 1px, transparent 0)',
            backgroundSize: '40px 40px',
            position: 'relative',
            cursor: uiState.activeTool === 'pan' ? 'grab' : uiState.activeTool === 'text' ? 'text' : 'default'
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
    >
        {/* Viewport Container */}
        <div style={{
            transform: `translate(${uiState.viewport.pan.x}px, ${uiState.viewport.pan.y}px) scale(${uiState.viewport.zoom})`,
            transformOrigin: 'center',
            transition: isDragging ? 'none' : 'transform 0.1s ease-out'
        }}>
            <Paper 
                elevation={4}
                sx={{ 
                    width: engineParams.canvas.w,
                    height: engineParams.canvas.h,
                    bgcolor: '#000', 
                    position: 'relative',
                    boxShadow: '0 0 50px rgba(0,0,0,0.5)',
                }}
            >
                <div 
                    ref={containerRef}
                    style={{ width: '100%', height: '100%' }}
                >
                    {/* Rendered SVG */}
                    <div 
                        dangerouslySetInnerHTML={{ __html: svgContent }} 
                        style={{ width: '100%', height: '100%' }} 
                        className="[&>svg]:w-full [&>svg]:h-full"
                    />
                    
                    {/* Selection Highlight Overlay - using data-id selector to find element in DOM if ID changed */}
                    {uiState.selection.selectedBlockId && (
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                             <style>{`
                                g[data-id="${uiState.selection.selectedBlockId}"] { 
                                    outline: 2px solid #FF0000; 
                                    outline-offset: 4px;
                                    opacity: 0.8;
                                }
                             `}</style>
                        </div>
                    )}
                </div>
            </Paper>
        </div>
        
        {/* Text Input Overlay */}
        {textInput?.visible && (
            <div style={{
                position: 'absolute',
                top: textInput.screenY,
                left: textInput.screenX,
                zIndex: 100,
                transform: 'translate(0, -50%)' // Center vertically on click
            }}>
                <TextField 
                    inputRef={inputRef}
                    variant="outlined"
                    autoFocus
                    placeholder="Type..."
                    value={textInput.value}
                    onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') commitText();
                        if (e.key === 'Escape') setTextInput(null);
                        e.stopPropagation();
                    }}
                    onBlur={commitText}
                    sx={{
                        bgcolor: 'rgba(0,0,0,0.8)',
                        borderRadius: 1,
                        '& .MuiInputBase-input': { 
                            color: 'white', 
                            py: 1, px: 2,
                            fontFamily: 'monospace',
                            fontSize: '1rem'
                        },
                        '& .MuiOutlinedInput-notchedOutline': {
                            borderColor: '#FF0000',
                            borderWidth: 2
                        }
                    }}
                />
            </div>
        )}
        
        {/* Info Footer */}
        <Box sx={{ position: 'absolute', bottom: 16, left: 32, opacity: 0.5, pointerEvents: 'none' }}>
            <Box sx={{ color: 'white', fontFamily: 'monospace', fontSize: 10 }}>
                SEED: {engineParams.seed} | ZOOM: {(uiState.viewport.zoom * 100).toFixed(0)}%
            </Box>
        </Box>
    </Box>
  );
};
