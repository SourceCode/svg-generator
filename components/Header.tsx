/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { Hexagon } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="w-full h-[96px] border-b border-zinc-900 bg-black flex items-center justify-between px-12 absolute top-0 left-0 z-50">
      <div className="flex items-center gap-4">
         <div className="w-10 h-10 border border-zinc-800 flex items-center justify-center">
            <Hexagon className="w-4 h-4 text-zinc-500" />
         </div>
         <span className="text-zinc-700 font-mono text-xs uppercase tracking-[0.2em]">System.Ready</span>
      </div>
      
      <div className="flex gap-8">
         <div className="text-right">
            <div className="text-[10px] text-zinc-600 font-mono uppercase tracking-widest">Connection</div>
            <div className="text-xs text-[#FF0000] font-mono uppercase tracking-widest">Secure</div>
         </div>
         <div className="text-right">
            <div className="text-[10px] text-zinc-600 font-mono uppercase tracking-widest">Latency</div>
            <div className="text-xs text-white font-mono uppercase tracking-widest">12ms</div>
         </div>
      </div>
    </header>
  );
};