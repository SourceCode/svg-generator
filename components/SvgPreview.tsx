/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Download, CheckCircle2, Code, RefreshCw, Shuffle, X, Maximize2, Bug, MousePointer2 } from 'lucide-react';
import { GeneratedSvg, TypographyDesign, EngineParams, LayoutPlan } from '../types';
import { AVAILABLE_FONTS } from '../services/fontData';

interface SvgPreviewProps {
  data: GeneratedSvg | null;
  onRegenerate: () => void;
  onRemix: () => void;
  onUpdateDesign: (design: TypographyDesign) => void;
  onParamsUpdate: (params: EngineParams) => void;
}

const DebugOverlay: React.FC<{ plan: LayoutPlan; width: number; height: number }> = ({ plan, width, height }) => {
    // Generate Grid Lines
    const { columns, gutter, margin } = plan.grid;
    // Assuming colWidth logic needs to be same as layoutSolver. Using simple calc here.
    const availWidth = width - (margin * 2);
    const colWidth = (availWidth - ((columns - 1) * gutter)) / columns;

    const gridLines = [];
    for (let i = 0; i < columns; i++) {
        const x = margin + (i * (colWidth + gutter));
        gridLines.push(
            <rect key={`col-${i}`} x={x} y={margin} width={colWidth} height={height - (margin*2)} fill="rgba(0, 255, 255, 0.05)" stroke="rgba(0,255,255,0.1)" strokeWidth="1" />
        );
    }

    return (
        <svg 
            viewBox={`0 0 ${width} ${height}`} 
            className="absolute inset-0 w-full h-full pointer-events-none z-50"
            style={{ mixBlendMode: 'screen' }}
        >
            {gridLines}
            <rect x={margin} y={margin} width={width - margin*2} height={height - margin*2} fill="none" stroke="yellow" strokeWidth="1" strokeDasharray="10 5" opacity="0.5" />
        </svg>
    );
};

export const SvgPreview: React.FC<SvgPreviewProps> = ({ data, onRegenerate, onRemix, onUpdateDesign, onParamsUpdate }) => {
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Interaction State
  const [dragTarget, setDragTarget] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<{x: number, y: number} | null>(null);
  const [elementStart, setElementStart] = useState<{x: number, y: number} | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Reset states when data changes
  useEffect(() => {
    setCopied(false);
    setShowCode(false);
    setIsFullscreen(false);
  }, [data?.id]);

  const handleDownload = () => {
    if (!data) return;
    const blob = new Blob([data.content], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vectorcraft-${data.id}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = () => {
    if (!data) return;
    navigator.clipboard.writeText(data.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- Interaction Handlers ---

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
      // Find closest group with ID
      const target = (e.target as Element).closest('g.svg-element');
      if (target && target.id) {
          e.preventDefault();
          e.stopPropagation();
          setDragTarget(target.id);
          setDragStart({ x: e.clientX, y: e.clientY });
          
          // Get current transform translate if we can parse it, or fallback to overrides/defaults
          // Better: Look up current params override
          const override = data?.params.overrides[target.id];
          
          // If no override, we need the computed position. 
          // We can get it from the placement plan in debug, or parse the translate attribute?
          // Parsing attribute is safer for immediate feedback if debug plan missing
          const transform = target.getAttribute('transform');
          const match = /translate\(([^,]+),([^)]+)\)/.exec(transform || '');
          const currentX = match ? parseFloat(match[1]) : 0;
          const currentY = match ? parseFloat(match[2]) : 0;

          setElementStart({ x: currentX, y: currentY });
      }
  }, [data]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
      if (!dragTarget || !dragStart || !elementStart || !data) return;

      // Calculate delta in SVG coordinates
      // Assuming container scales SVG uniformly, we need the ratio
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      
      const scaleX = data.params.canvas.w / rect.width;
      const scaleY = data.params.canvas.h / rect.height;
      
      const dx = (e.clientX - dragStart.x) * scaleX;
      const dy = (e.clientY - dragStart.y) * scaleY;

      const newX = elementStart.x + dx;
      const newY = elementStart.y + dy;

      // Update Overrides in Realtime (Debounce handled by React usually, but here we drive state)
      const newOverrides = { 
          ...data.params.overrides,
          [dragTarget]: { 
              ...(data.params.overrides[dragTarget] || {}),
              x: newX,
              y: newY
          }
      };

      onParamsUpdate({ ...data.params, overrides: newOverrides });
      
  }, [dragTarget, dragStart, elementStart, data, onParamsUpdate]);

  const handleMouseUp = useCallback(() => {
      setDragTarget(null);
      setDragStart(null);
      setElementStart(null);
  }, []);

  if (!data) return null;

  return (
    <div className="w-full max-w-4xl mx-auto mt-12 px-4 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="bg-zinc-900/80 backdrop-blur border border-white/10 rounded-2xl overflow-hidden shadow-2xl relative">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 border-b border-white/10 bg-zinc-900/50 gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto">
             <h3 className="text-sm font-medium text-zinc-300 truncate max-w-[150px]">
               Result: <span className="text-zinc-500">"{data.prompt}"</span>
             </h3>
             
             {/* Font Selector */}
             <div className="relative group">
                <select 
                  value={data.params.typography.fontFamily} 
                  onChange={(e) => onParamsUpdate({...data.params, typography: {...data.params.typography, fontFamily: e.target.value}})}
                  className="bg-black border border-zinc-700 text-xs text-zinc-300 rounded px-2 py-1 outline-none hover:border-zinc-500 focus:border-red-500 transition-colors appearance-none pr-8 cursor-pointer uppercase font-mono tracking-wider"
                >
                  {AVAILABLE_FONTS.map(font => (
                    <option key={font} value={font}>{font}</option>
                  ))}
                </select>
             </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto justify-end">
            <button onClick={onRemix} className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="Remix">
              <Shuffle className="w-5 h-5" />
            </button>
            <button onClick={onRegenerate} className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors" title="Regenerate">
              <RefreshCw className="w-5 h-5" />
            </button>
            <button onClick={() => setShowCode(!showCode)} className={`p-2 rounded-lg transition-colors ${showCode ? 'bg-white/20 text-white' : 'text-zinc-400 hover:text-white hover:bg-white/10'}`}>
              <Code className="w-5 h-5" />
            </button>
            <button onClick={handleDownload} className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-zinc-900 bg-white rounded-lg hover:bg-zinc-200 transition-colors">
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download</span>
            </button>
          </div>
        </div>

        {/* Code View */}
        {showCode && (
          <div className="border-b border-white/10 bg-black/90 p-0 relative animate-in slide-in-from-top-2 duration-200">
             {/* ... (Existing code view logic) ... */}
             <textarea readOnly value={data.content} className="w-full h-64 bg-transparent text-zinc-400 font-mono text-xs p-4 outline-none resize-none" />
          </div>
        )}

        {/* Canvas Area - INTERACTIVE */}
        <div 
            className="p-8 flex items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-zinc-950/50 min-h-[400px] relative group/preview select-none"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
        >
          <div 
            ref={containerRef}
            className="w-full max-w-[512px] h-auto transition-transform duration-75 relative shadow-2xl"
            onMouseDown={handleMouseDown}
          >
             {/* DEBUG OVERLAY */}
             {data.params.debugMode && data.debug && (
                 <DebugOverlay plan={data.debug} width={data.params.canvas.w} height={data.params.canvas.h} />
             )}
             
             {/* SVG CONTENT */}
             <div dangerouslySetInnerHTML={{ __html: data.content }} className="w-full h-full pointer-events-none [&>svg]:pointer-events-auto" />
             
             {/* Hint when hovering but not dragging */}
             {!dragTarget && (
                 <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-0 group-hover/preview:opacity-100 transition-opacity">
                     <div className="bg-black/50 backdrop-blur px-3 py-1 rounded text-[10px] text-zinc-400 font-mono uppercase border border-white/10 flex items-center gap-2">
                         <MousePointer2 className="w-3 h-3" /> Drag Elements to Move
                     </div>
                 </div>
             )}
          </div>
        </div>
        
        {/* Metadata Footer */}
        <div className="px-4 py-2 bg-zinc-950 border-t border-white/5 flex justify-between text-xs text-zinc-600">
          <span>{data.design.style} // {data.design.composition}</span>
          <div className="flex items-center gap-2">
             {data.params.debugMode && <span className="text-red-500 flex items-center gap-1"><Bug className="w-3 h-3" /> DEBUG ACTIVE</span>}
             <span>ALGORITHM V3.0 (Interactive)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
