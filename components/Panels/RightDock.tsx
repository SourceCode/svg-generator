/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useCallback } from 'react';
import { Drawer, Box, Typography, TextField, Slider, MenuItem, Select, FormControl, InputLabel, Switch, FormControlLabel, Button, IconButton } from '@mui/material';
import { Type, Palette, Layout, Sparkles, Shapes, Plus, Trash2, Layers, Eye, EyeOff, ArrowUp, ArrowDown } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { setTypography, setLayout, setGeometry, setColors, setEffects, applyVisualStyle, applyCompositionStyle, addTextBlock, updateTextBlock, deleteTextBlock, moveBlock, setOverride } from '../../store/engineSlice';
import { selectBlock } from '../../store/uiSlice';
import { AVAILABLE_FONTS } from '../../services/fontData';
import { EngineParams, BlendMode, ColorStrategy } from '../../types';

const PANEL_WIDTH = 360;

const COMPOSITIONS = [
    'CENTRAL', 'GRID', 'SWISS', 'ASYMMETRICAL', 'CHAOTIC',
    'RADIAL', 'MODULAR', 'OVERLAP', 'BORDERLINE', 'DIAGONAL',
    'LAYERED', 'PERSPECTIVE', 'VORTEX', 'WAVE', 'MIRROR', 
    'ECHO', 'GLYPHIC', 'SCATTER', 'SPIRAL', 'ORBIT', 'BINARY', 
    'FIBONACCI', 'GOLDEN_RATIO', 'STAIRCASE', 'PYRAMID', 
    'INVERTED_PYRAMID', 'CROSS', 'X_SHAPE', 'CIRCLE_PACK', 
    'HEXAGONAL', 'TRIANGULAR', 'DIAMOND', 'ZIGZAG', 'SNAKE', 
    'RANDOM_WALK', 'CLOUD', 'EXPLOSION', 'IMPLOSION', 'GALAXY'
];

const VISUAL_STYLES = [
    'INDUSTRIAL', 'BRUTALIST', 'MINIMAL', 'FUTURISTIC', 'GLITCH',
    'VAPORWAVE', 'BAUHAUS', 'CYBERNETIC', 'DECONSTRUCTED', 'KINETIC',
    'DISTORTED', 'OUTLINE', 'RETRO', 'PIXELATED', 'CHROMATIC', 
    'NEON', 'STENCIL', 'GRUNGE', 'LIQUID', 'GLASS', 'PAPER', 
    'CONCRETE', 'HOLOGRAPHIC', 'TERMINAL', 'BLUEPRINT', 'ASCII'
];

const BLEND_MODES: BlendMode[] = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'difference', 'exclusion', 'color-dodge', 'color-burn'];

/**
 * Optimized ControlRow.
 * Uses `onChange` for fluid "preview" updates (skipping history).
 * Uses `onChangeCommitted` for final "commit" updates (pushing history).
 */
const ControlRow: React.FC<{ 
    label: string; 
    value: number; 
    min: number; 
    max: number; 
    step: number; 
    onChange: (v: number, skipHistory?: boolean) => void 
}> = ({ label, value, min, max, step, onChange }) => (
  <Box sx={{ mb: 2 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.65rem', letterSpacing: '0.05em' }}>{label}</Typography>
        <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'primary.main', fontSize: '0.7rem' }}>{value.toFixed(2)}</Typography>
    </Box>
    <Slider 
        value={value} 
        min={min} max={max} step={step} 
        onChange={(_, v) => onChange(v as number, true)} // Preview: Skip History
        onChangeCommitted={(_, v) => onChange(v as number, false)} // Commit: Save History
        size="small"
        sx={{ py: 0.5, '& .MuiSlider-thumb': { transition: 'none' } }}
    />
  </Box>
);

const ColorRow: React.FC<{ label: string; value: string; onChange: (val: string) => void }> = ({ label, value, onChange }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.65rem' }}>{label}</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1, p: 0.5, pr: 1, border: '1px solid rgba(255,255,255,0.1)' }}>
            <Box 
                component="input"
                type="color" 
                value={value} 
                onChange={(e) => onChange(e.target.value)}
                sx={{ 
                    width: 16, height: 16, p: 0, border: 'none', bg: 'none', cursor: 'pointer',
                    '&::-webkit-color-swatch-wrapper': { padding: 0 },
                    '&::-webkit-color-swatch': { border: 'none', borderRadius: '2px' }
                }} 
            />
            <Typography variant="caption" sx={{ fontFamily: 'monospace', fontSize: '0.7rem', minWidth: 50 }}>{value}</Typography>
        </Box>
    </Box>
);

const PanelSection: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
    <Box sx={{ borderBottom: '1px solid #27272a' }}>
        <Box sx={{ 
            px: 2, 
            py: 1.5, 
            bgcolor: '#121212', 
            display: 'flex', 
            alignItems: 'center', 
            gap: 1.5,
            borderBottom: '1px solid #27272a'
        }}>
            {React.cloneElement(icon as React.ReactElement, { size: 14, strokeWidth: 2, className: "text-zinc-500" })}
            <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: '0.1em', fontSize: '0.7rem', color: 'text.secondary' }}>
                {label}
            </Typography>
        </Box>
        <Box sx={{ p: 2 }}>
            {children}
        </Box>
    </Box>
);

export const RightDock: React.FC = () => {
  const dispatch = useDispatch();
  const params = useSelector((state: RootState) => state.engine.present);
  const selection = useSelector((state: RootState) => state.ui.selection);

  // Derived state for blocks
  const blocks = params.prompt.split('|').map(s => s.trim());

  const handleUpdateEffectParam = useCallback((index: number, key: string, value: any) => {
      const newEffects = [...params.effects];
      if (key === 'enabled') {
          newEffects[index] = { ...newEffects[index], enabled: value };
      } else {
          newEffects[index] = { ...newEffects[index], params: { ...newEffects[index].params, [key]: value } };
      }
      dispatch(setEffects(newEffects));
  }, [params.effects, dispatch]);

  const updatePalette = (key: keyof EngineParams['colors']['palette'], val: string) => {
      dispatch(setColors({ ...params.colors, palette: { ...params.colors.palette, [key]: val } }));
  };

  const handleLayerProp = (id: string, prop: string, val: any) => {
      dispatch(setOverride({ id, [prop]: val }));
  };

  return (
    <Drawer
      variant="permanent"
      anchor="right"
      sx={{
        width: PANEL_WIDTH,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { 
            width: PANEL_WIDTH, 
            boxSizing: 'border-box', 
            top: 48, 
            height: 'calc(100% - 48px)',
            bgcolor: '#09090b',
            borderLeft: '1px solid #27272a',
            overflowX: 'hidden'
        },
      }}
    >
      <Box sx={{ overflowY: 'auto', height: '100%', p: 0 }} className="custom-scrollbar">
        
        {/* SECTION 0: STYLES */}
        <Box sx={{ p: 2, borderBottom: '1px solid #27272a', bgcolor: '#121212' }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
                <FormControl fullWidth size="small">
                    <InputLabel sx={{ fontSize: '0.7rem' }}>Composition Style</InputLabel>
                    <Select
                        value={params.activeComposition || "CENTRAL"}
                        label="Composition Style"
                        onChange={(e) => dispatch(applyCompositionStyle(e.target.value))}
                        sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}
                        MenuProps={{ PaperProps: { sx: { maxHeight: 300 } } }}
                    >
                        {COMPOSITIONS.map(c => <MenuItem key={c} value={c} sx={{ fontSize: '0.75rem' }}>{c}</MenuItem>)}
                    </Select>
                </FormControl>
                
                <FormControl fullWidth size="small">
                    <InputLabel sx={{ fontSize: '0.7rem' }}>Visual Style</InputLabel>
                    <Select
                        value={params.activeStyle || "INDUSTRIAL"}
                        label="Visual Style"
                        onChange={(e) => dispatch(applyVisualStyle(e.target.value))}
                        sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}
                        MenuProps={{ PaperProps: { sx: { maxHeight: 300 } } }}
                    >
                        {VISUAL_STYLES.map(s => <MenuItem key={s} value={s} sx={{ fontSize: '0.75rem' }}>{s}</MenuItem>)}
                    </Select>
                </FormControl>
            </Box>
        </Box>

        {/* SECTION 1: CONTENT LAYERS */}
        <PanelSection icon={<Layers />} label="CONTENT LAYERS">
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button 
                    startIcon={<Plus size={14} />} 
                    size="small" 
                    variant="outlined" 
                    fullWidth 
                    sx={{ mb: 1, borderStyle: 'dashed', color: 'text.secondary' }}
                    onClick={() => dispatch(addTextBlock("NEW LAYER"))}
                >
                    Add Layer
                </Button>

                {[...blocks].map((blockText, i) => ({ text: blockText, index: i })).reverse().map((item) => {
                    const i = item.index;
                    const id = `blk_${i}`;
                    const isSelected = selection.selectedBlockId === id;
                    const override = params.overrides[id] || {};
                    const isVisible = override.visible !== false; 
                    const opacity = override.opacity !== undefined ? override.opacity : 1;
                    const blend = override.blendMode || 'normal';

                    return (
                        <Box 
                            key={i} 
                            sx={{ 
                                display: 'flex', 
                                flexDirection: 'column',
                                gap: 1,
                                bgcolor: isSelected ? 'rgba(255,0,0,0.05)' : 'rgba(255,255,255,0.02)', 
                                p: 1, 
                                borderRadius: 1,
                                border: isSelected ? '1px solid #FF0000' : '1px solid transparent',
                                transition: 'background 0.2s'
                            }}
                            onClick={() => dispatch(selectBlock(id))}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <IconButton 
                                    size="small" 
                                    onClick={(e) => { e.stopPropagation(); handleLayerProp(id, 'visible', !isVisible); }}
                                    sx={{ color: isVisible ? 'text.secondary' : 'text.disabled' }}
                                >
                                    {isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                                </IconButton>
                                
                                <TextField 
                                    variant="standard"
                                    fullWidth
                                    value={item.text}
                                    onChange={(e) => dispatch(updateTextBlock({ index: i, text: e.target.value }))}
                                    InputProps={{ disableUnderline: true, sx: { fontSize: '0.8rem', fontFamily: 'monospace', fontWeight: 600 } }}
                                />
                                
                                <Box sx={{ display: 'flex' }}>
                                    <IconButton 
                                        size="small" 
                                        disabled={i === blocks.length - 1} 
                                        onClick={(e) => { e.stopPropagation(); dispatch(moveBlock({ fromIndex: i, toIndex: i + 1 })); }}
                                        title="Bring Forward"
                                    >
                                        <ArrowUp size={14} />
                                    </IconButton>
                                    <IconButton 
                                        size="small" 
                                        disabled={i === 0} 
                                        onClick={(e) => { e.stopPropagation(); dispatch(moveBlock({ fromIndex: i, toIndex: i - 1 })); }}
                                        title="Send Backward"
                                    >
                                        <ArrowDown size={14} />
                                    </IconButton>
                                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); if (confirm("Delete layer?")) dispatch(deleteTextBlock(i)); }}>
                                        <Trash2 size={14} className="hover:text-red-500" />
                                    </IconButton>
                                </Box>
                            </Box>

                            {isSelected && (
                                <Box sx={{ display: 'flex', gap: 1, mt: 0.5, px: 0.5, alignItems: 'center' }}>
                                    <Select
                                        value={blend}
                                        size="small"
                                        onChange={(e) => handleLayerProp(id, 'blendMode', e.target.value)}
                                        sx={{ fontSize: '0.7rem', height: 24, minWidth: 80, bgcolor: 'rgba(0,0,0,0.2)' }}
                                    >
                                        {BLEND_MODES.map(m => <MenuItem key={m} value={m} sx={{ fontSize: '0.7rem' }}>{m}</MenuItem>)}
                                    </Select>
                                    
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1 }}>
                                        <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>OP</Typography>
                                        <Slider 
                                            value={opacity} 
                                            min={0} max={1} step={0.05} 
                                            onChange={(_, v) => handleLayerProp(id, 'opacity', v)} 
                                            size="small"
                                        />
                                    </Box>
                                </Box>
                            )}
                        </Box>
                    );
                })}
                
                <Box sx={{ mt: 1, borderTop: '1px dashed #333', pt: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1 }}>
                     <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Layers size={14} className="text-zinc-600" />
                        <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>BACKGROUND</Typography>
                     </Box>
                     <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box 
                            component="input"
                            type="color" 
                            value={params.colors.palette.background} 
                            onChange={(e) => updatePalette('background', e.target.value)}
                            sx={{ 
                                width: 20, height: 20, p: 0, border: 'none', bg: 'none', cursor: 'pointer',
                                '&::-webkit-color-swatch-wrapper': { padding: 0 },
                                '&::-webkit-color-swatch': { border: '1px solid #333', borderRadius: '2px' }
                            }} 
                        />
                     </Box>
                </Box>

            </Box>
        </PanelSection>

        {/* SECTION 1.5: GEOMETRY */}
        <PanelSection icon={<Shapes />} label="GEOMETRY MODIFIERS">
             {/* REPEAT */}
             <Box sx={{ mb: 2 }}>
                 <FormControlLabel 
                    control={<Switch size="small" checked={params.geometry.repeat.enabled} onChange={(e) => dispatch(setGeometry({ repeat: { enabled: e.target.checked } }))} />} 
                    label={<Typography variant="caption" sx={{ fontWeight: 700, color: params.geometry.repeat.enabled ? 'white' : 'text.secondary' }}>REPEAT (ECHO)</Typography>}
                 />
                 {params.geometry.repeat.enabled && (
                     <Box sx={{ pl: 1, mt: 1, borderLeft: '2px solid rgba(255,255,255,0.1)' }}>
                        <ControlRow label="Count" value={params.geometry.repeat.count} min={1} max={20} step={1} onChange={(v, skip) => dispatch(setGeometry({ repeat: { count: v }, _skipHistory: skip }))} />
                        <ControlRow label="Offset X" value={params.geometry.repeat.offsetX} min={-100} max={100} step={1} onChange={(v, skip) => dispatch(setGeometry({ repeat: { offsetX: v }, _skipHistory: skip }))} />
                        <ControlRow label="Offset Y" value={params.geometry.repeat.offsetY} min={-100} max={100} step={1} onChange={(v, skip) => dispatch(setGeometry({ repeat: { offsetY: v }, _skipHistory: skip }))} />
                        <ControlRow label="Scale" value={params.geometry.repeat.scale} min={0.5} max={1.5} step={0.01} onChange={(v, skip) => dispatch(setGeometry({ repeat: { scale: v }, _skipHistory: skip }))} />
                        <ControlRow label="Echo Alpha" value={params.geometry.repeat.alpha} min={0} max={1.0} step={0.01} onChange={(v, skip) => dispatch(setGeometry({ repeat: { alpha: v }, _skipHistory: skip }))} />
                        <ControlRow label="Decay Rate" value={params.geometry.repeat.decay} min={0.1} max={1.0} step={0.01} onChange={(v, skip) => dispatch(setGeometry({ repeat: { decay: v }, _skipHistory: skip }))} />
                     </Box>
                 )}
            </Box>
            
            {/* MIRROR */}
             <Box sx={{ mb: 2 }}>
                 <FormControlLabel 
                    control={<Switch size="small" checked={params.geometry.mirror.enabled} onChange={(e) => dispatch(setGeometry({ mirror: { enabled: e.target.checked } }))} />} 
                    label={<Typography variant="caption" sx={{ fontWeight: 700, color: params.geometry.mirror.enabled ? 'white' : 'text.secondary' }}>MIRROR</Typography>}
                 />
                 {params.geometry.mirror.enabled && (
                     <Box sx={{ pl: 1, mt: 1, borderLeft: '2px solid rgba(255,255,255,0.1)' }}>
                        <FormControl fullWidth size="small" sx={{ mt: 1 }}>
                            <Select
                                value={params.geometry.mirror.axis}
                                onChange={(e) => dispatch(setGeometry({ mirror: { axis: e.target.value as any } }))}
                                sx={{ fontSize: '0.75rem' }}
                            >
                                <MenuItem value="x">Horizontal</MenuItem>
                                <MenuItem value="y">Vertical</MenuItem>
                                <MenuItem value="xy">Quad</MenuItem>
                            </Select>
                        </FormControl>
                     </Box>
                 )}
            </Box>
        </PanelSection>

        {/* SECTION 2: TYPOGRAPHY */}
        <PanelSection icon={<Type />} label="TYPOGRAPHY">
             <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel sx={{ fontSize: '0.75rem' }}>Font Family</InputLabel>
                <Select
                    value={params.typography.fontFamily}
                    label="Font Family"
                    onChange={(e) => dispatch(setTypography({ fontFamily: e.target.value }))}
                    sx={{ fontSize: '0.75rem' }}
                >
                    {AVAILABLE_FONTS.map(f => <MenuItem key={f} value={f} sx={{ fontFamily: f, fontSize: '0.8rem' }}>{f}</MenuItem>)}
                </Select>
             </FormControl>

             <ControlRow label="Tracking" value={params.typography.tracking} min={-0.2} max={1.0} step={0.01} onChange={(v, skip) => dispatch(setTypography({ tracking: v, _skipHistory: skip }))} />
             <ControlRow label="Leading" value={params.typography.leading} min={0.5} max={2.5} step={0.05} onChange={(v, skip) => dispatch(setTypography({ leading: v, _skipHistory: skip }))} />
             <ControlRow label="Weight/Stroke" value={params.typography.strokeWidth} min={0} max={6} step={0.5} onChange={(v, skip) => dispatch(setTypography({ strokeWidth: v, _skipHistory: skip }))} />
        </PanelSection>

        {/* SECTION 3: LAYOUT */}
        <PanelSection icon={<Layout />} label="LAYOUT & GRID">
             <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel sx={{ fontSize: '0.75rem' }}>Algorithm</InputLabel>
                <Select
                    value={params.layout.mode}
                    label="Algorithm"
                    onChange={(e) => dispatch(setLayout({ mode: e.target.value as any }))}
                    sx={{ fontSize: '0.75rem' }}
                >
                    <MenuItem value="stack">Stack</MenuItem>
                    <MenuItem value="grid">Grid</MenuItem>
                    <MenuItem value="scatter">Scatter</MenuItem>
                    <MenuItem value="radial">Radial</MenuItem>
                </Select>
             </FormControl>
             <ControlRow label="Anchor X" value={params.layout.anchorX} min={0} max={1} step={0.05} onChange={(v, skip) => dispatch(setLayout({ anchorX: v, _skipHistory: skip }))} />
             <ControlRow label="Anchor Y" value={params.layout.anchorY} min={0} max={1} step={0.05} onChange={(v, skip) => dispatch(setLayout({ anchorY: v, _skipHistory: skip }))} />
             <ControlRow label="Density" value={params.layout.density} min={0.1} max={2.0} step={0.1} onChange={(v, skip) => dispatch(setLayout({ density: v, _skipHistory: skip }))} />
        </PanelSection>

        {/* SECTION 5: COLOR */}
        <PanelSection icon={<Palette />} label="COLOR ENGINE">
             <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel sx={{ fontSize: '0.75rem' }}>Fill Mode</InputLabel>
                <Select
                    value={params.colors.fillType}
                    label="Fill Mode"
                    onChange={(e) => dispatch(setColors({ ...params.colors, fillType: e.target.value as ColorStrategy }))}
                    sx={{ fontSize: '0.75rem' }}
                >
                    <MenuItem value="solid">Solid Color</MenuItem>
                    <MenuItem value="linearGradient">Linear Gradient</MenuItem>
                    <MenuItem value="radialGradient">Radial Gradient</MenuItem>
                </Select>
             </FormControl>
             
             {params.colors.fillType === 'linearGradient' && (
                <ControlRow label="Gradient Angle" value={params.colors.gradientAngle || 45} min={0} max={360} step={1} onChange={(v, skip) => dispatch(setColors({ ...params.colors, gradientAngle: v, _skipHistory: skip }))} />
             )}

             <ColorRow label="Primary (Start)" value={params.colors.palette.primary} onChange={(v) => updatePalette('primary', v)} />
             <ColorRow label="Secondary (End)" value={params.colors.palette.secondary} onChange={(v) => updatePalette('secondary', v)} />
             <ColorRow label="Accent" value={params.colors.palette.accent} onChange={(v) => updatePalette('accent', v)} />
        </PanelSection>

        {/* SECTION 6: FX */}
        <PanelSection icon={<Sparkles />} label="FX STACK">
             {params.effects.map((effect, index) => (
                 <Box key={effect.id} sx={{ mb: 2, p: 1.5, border: '1px solid rgba(255,255,255,0.08)', borderRadius: 1, bgcolor: 'rgba(0,0,0,0.2)' }}>
                     <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: effect.enabled ? 1 : 0 }}>
                        <FormControlLabel 
                            control={
                                <Switch 
                                    checked={effect.enabled} 
                                    onChange={(e) => handleUpdateEffectParam(index, 'enabled', e.target.checked)} 
                                    size="small"
                                />
                            } 
                            label={<Typography variant="caption" sx={{ fontWeight: 700, letterSpacing: '0.05em', fontSize: '0.7rem' }}>{effect.type.toUpperCase()}</Typography>}
                        />
                     </Box>
                     
                     {effect.enabled && (
                         <Box sx={{ pl: 1, borderLeft: '2px solid rgba(255,255,255,0.1)' }}>
                             {Object.entries(effect.params).map(([key, value]) => {
                                 let min = 0; let max = 100; let step = 1;
                                 if (key.includes('opacity') || key.includes('amount')) { max = 1; step = 0.01; }
                                 if (key.includes('scale')) { max = 5; step = 0.1; }
                                 
                                 if (typeof value === 'number') {
                                     return <ControlRow key={key} label={key} value={value} min={min} max={max} step={step} onChange={(v) => handleUpdateEffectParam(index, key, v)} />;
                                 }
                                 return null;
                             })}
                         </Box>
                     )}
                 </Box>
             ))}
        </PanelSection>

      </Box>
    </Drawer>
  );
};
