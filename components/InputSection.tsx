/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useCallback } from 'react';
import { Zap, Activity, Circle, Grid, Type } from 'lucide-react';
import { GenerationStatus, CompositionStyle, VisualStyle } from '../types';
import { AVAILABLE_FONTS } from '../services/fontData';

interface InputSectionProps {
  prompt: string;
  setPrompt: (value: string) => void;
  composition: CompositionStyle;
  setComposition: (value: CompositionStyle) => void;
  style: VisualStyle;
  setStyle: (value: VisualStyle) => void;
  font: string;
  setFont: (value: string) => void;
  onGenerate: () => void;
  status: GenerationStatus;
}

export const InputSection: React.FC<InputSectionProps> = ({ 
  prompt, 
  setPrompt, 
  composition, 
  setComposition, 
  style, 
  setStyle, 
  font,
  setFont,
  onGenerate, 
  status 
}) => {

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim() && status !== GenerationStatus.LOADING && status !== GenerationStatus.RENDERING) {
      onGenerate();
    }
  }, [prompt, status, onGenerate]);

  const isLoading = status === GenerationStatus.LOADING || status === GenerationStatus.RENDERING;

  const compositions: CompositionStyle[] = [
    'CENTRAL', 'GRID', 'SWISS', 'ASYMMETRICAL', 'CHAOTIC',
    'RADIAL', 'MODULAR', 'OVERLAP', 'BORDERLINE', 'DIAGONAL',
    'LAYERED', 'PERSPECTIVE', 'VORTEX', 'WAVE', 'MIRROR', 
    'ECHO', 'GLYPHIC', 'SCATTER', 'SPIRAL', 'ORBIT', 'BINARY', 'FIBONACCI', 
    'GOLDEN_RATIO', 'STAIRCASE', 'PYRAMID', 'INVERTED_PYRAMID', 'CROSS', 
    'X_SHAPE', 'CIRCLE_PACK', 'HEXAGONAL', 'TRIANGULAR', 'DIAMOND', 
    'ZIGZAG', 'SNAKE', 'RANDOM_WALK', 'CLOUD', 'EXPLOSION', 
    'IMPLOSION', 'GALAXY', 'CONCENTRIC', 'PARALLEL', 'PERPENDICULAR', 
    'TILTED', 'SKEWED', 'STRETCHED', 'COMPRESSED', 'JUSTIFIED_FULL', 
    'MARGINAL', 'CORNERED', 'FLOATING', 'ANCHORED', 'SUSPENDED', 
    'CASCADING', 'RHYTHMIC', 'SYNCOPATED', 'STACCATO', 'LEGATO', 
    'DUALITY', 'TRINITY', 'QUARTET', 'QUINTET', 'SEXTET', 
    'SEPTET', 'OCTET', 'CLUSTER', 'SWARM', 'FLOCK', 'DNA'
  ];
  
  const styles: VisualStyle[] = [
    'INDUSTRIAL', 'BRUTALIST', 'MINIMAL', 'FUTURISTIC', 'GLITCH',
    'VAPORWAVE', 'BAUHAUS', 'CYBERNETIC', 'DECONSTRUCTED', 'KINETIC',
    'DISTORTED', 'OUTLINE', 'RETRO', 'PIXELATED', 'CHROMATIC', 'NEON', 'STENCIL', 
    'GRUNGE', 'LIQUID', 'GLASS', 'PAPER', 'CONCRETE', 
    'HOLOGRAPHIC', 'TERMINAL', 'BLUEPRINT', 'ASCII', 'VHS', 
    'HALFTONE', 'ANAGLYPH', 'THERMAL', 'XRAY', 'INVERTED', 
    'SKETCH', 'INK', 'GRAFFITI', 'VINTAGE', 'GOTHIC', 
    'NOIR', 'PSYCHEDELIC', 'POPART', 'SURREAL', 'ABSTRACT', 
    'FLUID', 'CRYSTAL', 'METAL', 'RUST', 'PLASTIC', 
    'CLAY', 'WIREFRAME', 'ISOMETRIC', 'LOWPOLY', 'VOXEL', 
    'CRT', 'MATRIX', 'BIOS', 'DOS', 'UNIX', 
    'GLITCH_ART', 'DATA_MOSH', 'WAVEFORM', 'SPECTRUM', 'SONIC'
  ];

  return (
    <div className="w-full flex flex-col items-center">
      
      {/* 1. HERO SECTION */}
      <div className="mt-[160px] text-center relative">
        <div className="relative inline-block">
          <h1 className="text-[120px] leading-[0.9] font-black tracking-tighter text-white font-[Oswald] uppercase mix-blend-difference">
            TYPO<span className="text-zinc-600">GRAPHY</span>
          </h1>
          {/* Signal Red Dot */}
          <div className="absolute -top-4 -right-8 w-4 h-4 bg-[#FF0000] rounded-full shadow-[0_0_15px_#FF0000]"></div>
        </div>
        
        <div className="mt-4 flex items-center justify-center gap-3 text-zinc-500 font-mono tracking-[0.4em] text-xs uppercase">
          <span className="w-2 h-2 bg-zinc-800 rounded-full"></span>
          Industrial Generator v2.0
          <span className="w-2 h-2 bg-zinc-800 rounded-full"></span>
        </div>
      </div>

      {/* 2. INPUT ROW */}
      <div className="mt-[60px] w-full max-w-[1180px] h-[86px] relative z-10">
        <form onSubmit={handleSubmit} className="w-full h-full flex bg-black border border-zinc-800 focus-within:border-zinc-500 transition-colors">
          <div className="w-[86px] flex items-center justify-center border-r border-zinc-900 text-zinc-600">
             <Activity className="w-6 h-6" />
          </div>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="ENTER VECTOR DATA..."
            className="flex-1 bg-transparent border-none outline-none text-white px-8 text-2xl font-mono uppercase tracking-widest placeholder-zinc-800"
            disabled={isLoading}
            autoFocus
          />
          <button
            type="submit"
            disabled={!prompt.trim() || isLoading}
            className={`
               h-full px-12 font-bold uppercase tracking-widest text-lg transition-all
               ${!prompt.trim() || isLoading 
                 ? 'bg-zinc-900 text-zinc-700 cursor-not-allowed' 
                 : 'bg-white text-black hover:bg-[#FF0000] hover:text-white'}
            `}
          >
            {isLoading ? "PROCESSING" : "EXECUTE"}
          </button>
        </form>
      </div>
      
      {/* 2.5 FONT SELECTOR */}
      <div className="w-full max-w-[1180px] mt-4 flex justify-end">
        <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-sm">
           <Type className="w-3 h-3 text-zinc-500" />
           <select 
             value={font}
             onChange={(e) => setFont(e.target.value)}
             className="bg-transparent text-xs text-zinc-400 font-mono uppercase outline-none cursor-pointer hover:text-white"
           >
             {AVAILABLE_FONTS.map(f => (
               <option key={f} value={f} className="bg-zinc-900 text-zinc-300">{f}</option>
             ))}
           </select>
        </div>
      </div>

      {/* 3. SPLIT PANELS */}
      <div className="mt-[20px] w-full max-w-[1180px] flex flex-col md:flex-row gap-[40px] mb-20">
        
        {/* Style Panel */}
        <div className="flex-1 bg-black border border-zinc-900 p-6 relative flex flex-col h-[500px]">
          <div className="absolute top-0 left-0 w-full h-1 bg-zinc-900"></div>
          <div className="flex items-center gap-2 mb-6 text-zinc-500 font-mono text-xs uppercase tracking-widest flex-shrink-0">
            <Circle className="w-3 h-3 text-[#FF0000]" />
            Visual Style ({styles.length})
          </div>
          
          <div className="overflow-y-auto pr-2 custom-scrollbar flex-1">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
              {styles.map(s => (
                <button
                  key={s}
                  onClick={() => setStyle(s)}
                  className={`
                    px-3 py-3 text-[10px] font-mono uppercase tracking-wider text-left transition-all border
                    ${style === s 
                      ? 'border-[#FF0000] text-white bg-[#FF0000]/10 shadow-[0_0_10px_rgba(255,0,0,0.2)]' 
                      : 'border-zinc-900 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'}
                  `}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Composition Panel */}
        <div className="flex-1 bg-black border border-zinc-900 p-6 relative flex flex-col h-[500px]">
          <div className="absolute top-0 left-0 w-full h-1 bg-zinc-900"></div>
          <div className="flex items-center gap-2 mb-6 text-zinc-500 font-mono text-xs uppercase tracking-widest flex-shrink-0">
            <Grid className="w-3 h-3 text-white" />
            Composition Strategy ({compositions.length})
          </div>
          
          <div className="overflow-y-auto pr-2 custom-scrollbar flex-1">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
              {compositions.map(c => (
                <button
                  key={c}
                  onClick={() => setComposition(c)}
                  className={`
                    px-3 py-3 text-[10px] font-mono uppercase tracking-wider text-left transition-all border
                    ${composition === c 
                      ? 'border-[#FF0000] text-white bg-[#FF0000]/10 shadow-[0_0_10px_rgba(255,0,0,0.2)]' 
                      : 'border-zinc-900 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'}
                  `}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
