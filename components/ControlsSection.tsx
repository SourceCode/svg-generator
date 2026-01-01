/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState } from 'react';
import { EngineParams, EffectLayer, ColorStrategy } from '../types';
import { 
  Sliders, Maximize, Layers, Zap, Type, Move, Image as ImageIcon, 
  Waves, AlertTriangle, Hexagon, Grid, Bug, Palette, ChevronDown, 
  ChevronRight, Plus, Trash2, Eye, EyeOff 
} from 'lucide-react';

interface ControlsSectionProps {
  params: EngineParams;
  onUpdate: (newParams: EngineParams) => void;
}

const CollapsibleGroup: React.FC<{ 
    title: string; 
    icon: React.ReactNode; 
    children: React.ReactNode;
    defaultOpen?: boolean; 
}> = ({ title, icon, children, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <div className="bg-zinc-900/50 border border-zinc-800 flex flex-col transition-all">
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center justify-between p-4 w-full hover:bg-zinc-800/50 transition-colors"
            >
                <div className="flex items-center gap-2 text-zinc-400 text-xs font-mono uppercase tracking-widest">
                    {icon}
                    <span>{title}</span>
                </div>
                {isOpen ? <ChevronDown className="w-4 h-4 text-zinc-600" /> : <ChevronRight className="w-4 h-4 text-zinc-600" />}
            </button>
            {isOpen && (
                <div className="p-4 pt-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in slide-in-from-top-2 duration-200">
                    {children}
                </div>
            )}
        </div>
    );
};

const RangeControl: React.FC<{ label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }> = ({ label, value, min, max, step, onChange }) => (
  <div className="flex flex-col gap-1">
    <div className="flex justify-between text-[10px] font-mono text-zinc-400 uppercase">
      <span>{label}</span>
      <span className="text-zinc-600">{value.toFixed(2)}</span>
    </div>
    <input 
      type="range" 
      min={min} max={max} step={step} 
      value={value} 
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-600 hover:accent-red-500"
    />
  </div>
);

const ColorControl: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({ label, value, onChange }) => (
    <div className="flex flex-col gap-1">
        <span className="text-[10px] font-mono text-zinc-400 uppercase">{label}</span>
        <div className="flex gap-2 items-center">
            <input 
                type="color" 
                value={value} 
                onChange={(e) => onChange(e.target.value)}
                className="w-6 h-6 bg-transparent border-none p-0 cursor-pointer"
            />
            <input 
                type="text" 
                value={value} 
                onChange={(e) => onChange(e.target.value)}
                className="bg-zinc-800 text-zinc-300 text-xs p-1 rounded w-20 font-mono uppercase border border-zinc-700"
            />
        </div>
    </div>
);

const SelectControl: React.FC<{ label: string; value: string; options: string[]; onChange: (v: string) => void }> = ({ label, value, options, onChange }) => (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-mono text-zinc-400 uppercase">{label}</span>
      <select 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-zinc-800 text-zinc-300 text-xs p-1 rounded outline-none border border-zinc-700 font-mono uppercase"
      >
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
);

const ToggleControl: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void }> = ({ label, checked, onChange }) => (
  <div className="flex items-center justify-between">
    <span className="text-[10px] font-mono text-zinc-400 uppercase">{label}</span>
    <button 
      onClick={() => onChange(!checked)}
      className={`w-10 h-5 rounded-full relative transition-colors ${checked ? 'bg-red-900' : 'bg-zinc-800'}`}
    >
      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${checked ? 'left-6' : 'left-1'}`} />
    </button>
  </div>
);

// --- Effect Stack Item ---

const EffectItem: React.FC<{ 
    effect: EffectLayer; 
    onUpdate: (updated: EffectLayer) => void; 
    onDelete: () => void 
}> = ({ effect, onUpdate, onDelete }) => {
    const [expanded, setExpanded] = useState(effect.enabled);

    return (
        <div className={`col-span-1 md:col-span-2 lg:col-span-4 border rounded p-3 transition-colors ${effect.enabled ? 'border-zinc-700 bg-zinc-900' : 'border-zinc-800 bg-zinc-950/50 opacity-70'}`}>
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                    <button onClick={() => {
                        const newState = !effect.enabled;
                        onUpdate({ ...effect, enabled: newState });
                        if (newState) setExpanded(true);
                    }}>
                        {effect.enabled ? <Eye className="w-4 h-4 text-red-500" /> : <EyeOff className="w-4 h-4 text-zinc-600" />}
                    </button>
                    <span className="font-mono text-xs uppercase font-bold text-zinc-300">{effect.type}</span>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setExpanded(!expanded)} className="text-zinc-500 hover:text-white">
                        {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                </div>
            </div>
            
            {expanded && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 pl-7 border-l border-zinc-800">
                    {Object.keys(effect.params).map(key => {
                        const val = effect.params[key];
                        if (typeof val === 'number') {
                             // Heuristic range based on key name
                             let max = 100; let step = 1;
                             if (key.includes('opacity') || key.includes('decay') || key.includes('amount')) { max = 1; step = 0.01; }
                             if (key.includes('size') || key.includes('radius')) { max = 50; step = 1; }
                             
                             return (
                                <RangeControl 
                                    key={key} 
                                    label={key} 
                                    value={val} 
                                    min={0} max={max} step={step} 
                                    onChange={(v) => onUpdate({ ...effect, params: { ...effect.params, [key]: v } })} 
                                />
                             );
                        }
                        if (typeof val === 'string' && val.startsWith('#')) {
                            return (
                                <ColorControl
                                    key={key}
                                    label={key}
                                    value={val}
                                    onChange={(v) => onUpdate({ ...effect, params: { ...effect.params, [key]: v } })}
                                />
                            );
                        }
                        return null;
                    })}
                </div>
            )}
        </div>
    );
};


export const ControlsSection: React.FC<ControlsSectionProps> = ({ params, onUpdate }) => {
  
  const updateTransform = (key: keyof EngineParams['transform'], val: number) => {
    onUpdate({ ...params, transform: { ...params.transform, [key]: val } });
  };
  
  const updateLayout = (key: keyof EngineParams['layout'], val: any) => {
    onUpdate({ ...params, layout: { ...params.layout, [key]: val } });
  };
  
  const updateGrid = (key: keyof EngineParams['grid'], val: any) => {
    onUpdate({ ...params, grid: { ...params.grid, [key]: val } });
  };
  
  const updateTypography = (key: keyof EngineParams['typography'], val: any) => {
      onUpdate({ ...params, typography: { ...params.typography, [key]: val } });
  };

  const updateColors = (key: keyof EngineParams['colors'], val: any) => {
      onUpdate({ ...params, colors: { ...params.colors, [key]: val } });
  };

  const updatePalette = (key: keyof EngineParams['colors']['palette'], val: string) => {
      onUpdate({ ...params, colors: { ...params.colors, palette: { ...params.colors.palette, [key]: val } } });
  };
  
  const updateEffect = (index: number, updated: EffectLayer) => {
      const newEffects = [...params.effects];
      newEffects[index] = updated;
      onUpdate({ ...params, effects: newEffects });
  };

  return (
    <div className="w-full max-w-[1180px] flex flex-col gap-px mt-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* 1. LAYOUT & GEOMETRY */}
      <CollapsibleGroup title="Layout & Grid" icon={<Grid className="w-3 h-3" />} defaultOpen={true}>
         <RangeControl label="Columns" value={params.grid.columns} min={1} max={24} step={1} onChange={(v) => updateGrid('columns', v)} />
         <RangeControl label="Gutter" value={params.grid.gutter} min={0} max={100} step={1} onChange={(v) => updateGrid('gutter', v)} />
         <RangeControl label="Margin" value={params.grid.margin} min={0} max={500} step={10} onChange={(v) => updateGrid('margin', v)} />
         <SelectControl 
             label="Anchor" 
             value={params.layout.anchor} 
             options={['center', 'top-left', 'scatter', 'spiral', 'grid']} 
             onChange={(v) => updateLayout('anchor', v)} 
         />
      </CollapsibleGroup>

      {/* 2. TRANSFORM */}
      <CollapsibleGroup title="Global Transform" icon={<Move className="w-3 h-3" />}>
        <RangeControl label="Rotation" value={params.transform.rotate} min={-180} max={180} step={1} onChange={(v) => updateTransform('rotate', v)} />
        <RangeControl label="Skew X" value={params.transform.skewX} min={-50} max={50} step={1} onChange={(v) => updateTransform('skewX', v)} />
        <RangeControl label="Perspective" value={params.transform.perspective} min={0} max={1} step={0.01} onChange={(v) => updateTransform('perspective', v)} />
        <RangeControl label="Scale Var" value={params.layout.scaleVariance} min={0} max={1} step={0.01} onChange={(v) => updateLayout('scaleVariance', v)} />
      </CollapsibleGroup>

      {/* 3. TYPOGRAPHY */}
      <CollapsibleGroup title="Typography" icon={<Type className="w-3 h-3" />}>
        <RangeControl label="Tracking" value={params.typography.tracking} min={-0.5} max={1} step={0.01} onChange={(v) => updateTypography('tracking', v)} />
        <RangeControl label="Leading" value={params.typography.leading} min={0.5} max={3} step={0.1} onChange={(v) => updateTypography('leading', v)} />
        <RangeControl label="Stroke" value={params.typography.strokeWidth} min={0} max={10} step={0.5} onChange={(v) => updateTypography('strokeWidth', v)} />
        <SelectControl 
             label="Alignment" 
             value={params.typography.alignment} 
             options={['left', 'center', 'right']} 
             onChange={(v) => updateTypography('alignment', v)} 
         />
      </CollapsibleGroup>
      
      {/* 4. COLORS */}
      <CollapsibleGroup title="Color Engine" icon={<Palette className="w-3 h-3" />}>
        <SelectControl 
            label="Fill Type" 
            value={params.colors.fillType} 
            options={['solid', 'linearGradient', 'radialGradient']} 
            onChange={(v) => updateColors('fillType', v)} 
        />
        <SelectControl 
            label="BG Style" 
            value={params.colors.backgroundStyle} 
            options={['solid', 'noise']} 
            onChange={(v) => updateColors('backgroundStyle', v)} 
        />
        <ColorControl label="Background" value={params.colors.palette.background} onChange={(v) => updatePalette('background', v)} />
        <ColorControl label="Primary" value={params.colors.palette.primary} onChange={(v) => updatePalette('primary', v)} />
        <ColorControl label="Secondary" value={params.colors.palette.secondary} onChange={(v) => updatePalette('secondary', v)} />
        <ColorControl label="Accent" value={params.colors.palette.accent} onChange={(v) => updatePalette('accent', v)} />
      </CollapsibleGroup>

      {/* 5. EFFECTS STACK */}
      <CollapsibleGroup title="Effects Stack" icon={<Layers className="w-3 h-3" />}>
        {params.effects.map((effect, idx) => (
            <EffectItem 
                key={effect.id} 
                effect={effect} 
                onUpdate={(u) => updateEffect(idx, u)} 
                onDelete={() => {}}
            />
        ))}
      </CollapsibleGroup>
      
      {/* 6. DEBUG */}
      <div className="bg-zinc-900/50 border border-zinc-800 p-4">
          <ToggleControl label="Layout Debugger (Grid & Bounds)" checked={!!params.debugMode} onChange={(v) => onUpdate({ ...params, debugMode: v })} />
      </div>

    </div>
  );
};
