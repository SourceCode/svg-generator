/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState } from 'react';
import { Drawer, Box, Typography, IconButton, TextField, Collapse } from '@mui/material';
import { Code, ChevronRight, ChevronDown, Edit2, Box as BoxIcon, FileCode, Check } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { selectBlock } from '../../store/uiSlice';
import { renameLayer } from '../../store/engineSlice';

const PANEL_WIDTH = 300;

interface HierarchyItemProps {
    id: string;
    customId: string;
    text: string;
    isSelected: boolean;
    onSelect: () => void;
    onRename: (newName: string) => void;
}

const HierarchyItem: React.FC<HierarchyItemProps> = ({ id, customId, text, isSelected, onSelect, onRename }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(customId || id);

    const handleCommit = () => {
        if (editValue.trim()) {
            onRename(editValue.trim());
        }
        setIsEditing(false);
    };

    return (
        <Box 
            sx={{ 
                pl: 4, pr: 2, py: 0.5, 
                display: 'flex', 
                alignItems: 'center', 
                gap: 1,
                bgcolor: isSelected ? 'rgba(255,0,0,0.1)' : 'transparent',
                borderLeft: isSelected ? '2px solid #FF0000' : '2px solid transparent',
                cursor: 'pointer',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' }
            }}
            onClick={onSelect}
        >
            <BoxIcon size={12} className="text-zinc-500" />
            
            {isEditing ? (
                <TextField 
                    value={editValue} 
                    onChange={(e) => setEditValue(e.target.value)}
                    size="small"
                    autoFocus
                    onBlur={handleCommit}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleCommit(); }}
                    onClick={(e) => e.stopPropagation()}
                    sx={{ 
                        '& .MuiInputBase-input': { p: 0, fontSize: '0.75rem', fontFamily: 'monospace', color: 'white' } 
                    }}
                />
            ) : (
                <Box sx={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                        <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'white', fontWeight: 600 }}>
                            #{customId || id}
                        </Typography>
                        <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 150 }}>
                            "{text}"
                        </Typography>
                    </Box>
                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}>
                        <Edit2 size={10} className="text-zinc-600 hover:text-white" />
                    </IconButton>
                </Box>
            )}
        </Box>
    );
};

export const LeftDock: React.FC = () => {
  const dispatch = useDispatch();
  const params = useSelector((state: RootState) => state.engine.present);
  const ui = useSelector((state: RootState) => state.ui);
  
  const [defsOpen, setDefsOpen] = useState(false);
  
  if (!ui.panels.leftOpen) return null;

  const blocks = params.prompt.split('|').map((s, i) => ({ text: s.trim(), id: `blk_${i}` }));

  return (
    <Drawer
      variant="permanent"
      anchor="left"
      sx={{
        width: PANEL_WIDTH,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { 
            width: PANEL_WIDTH, 
            boxSizing: 'border-box', 
            top: 48, 
            height: 'calc(100% - 48px)',
            bgcolor: '#09090b',
            borderRight: '1px solid #27272a',
            overflowX: 'hidden',
            left: 50 // Offset for Toolbar
        },
      }}
    >
      <Box sx={{ p: 2, borderBottom: '1px solid #27272a', display: 'flex', alignItems: 'center', gap: 1 }}>
         <Code size={14} className="text-red-500" />
         <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.7rem', color: 'text.secondary' }}>
            DOCUMENT HIERARCHY
         </Typography>
      </Box>

      <Box sx={{ p: 0, overflowY: 'auto' }}>
          
          {/* Root SVG Node */}
          <Box sx={{ px: 2, py: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <ChevronDown size={12} className="text-zinc-500" />
              <FileCode size={12} className="text-zinc-400" />
              <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>&lt;svg root&gt;</Typography>
          </Box>

          {/* Defs (Collapsed by default) */}
          <Box>
            <Box 
                sx={{ px: 3, py: 0.5, display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' } }}
                onClick={() => setDefsOpen(!defsOpen)}
            >
                {defsOpen ? <ChevronDown size={12} className="text-zinc-600" /> : <ChevronRight size={12} className="text-zinc-600" />}
                <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>&lt;defs&gt; (Filters)</Typography>
            </Box>
            <Collapse in={defsOpen}>
                 <Box sx={{ pl: 6, py: 0.5 }}>
                     <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.disabled', fontSize: '0.65rem' }}>
                         noise_{params.seed}<br/>
                         grad_lin_{params.seed}
                     </Typography>
                 </Box>
            </Collapse>
          </Box>

          {/* Groups / Layers */}
          {blocks.map((block) => {
              const isSelected = ui.selection.selectedBlockId === block.id;
              const customName = params.layerNames[block.id];

              return (
                  <HierarchyItem 
                    key={block.id}
                    id={block.id}
                    customId={customName}
                    text={block.text}
                    isSelected={isSelected}
                    onSelect={() => dispatch(selectBlock(block.id))}
                    onRename={(name) => dispatch(renameLayer({ id: block.id, name }))}
                  />
              );
          })}

      </Box>
      
      <Box sx={{ p: 2, mt: 'auto', borderTop: '1px solid #27272a' }}>
          <Typography variant="caption" sx={{ color: 'text.disabled', fontSize: '0.6rem' }}>
              Renaming elements here updates the exported SVG ID attributes, allowing for programmatic CSS/JS targeting.
          </Typography>
      </Box>
    </Drawer>
  );
};
