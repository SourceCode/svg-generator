/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

// Registry of curated Google Fonts suitable for Industrial/Techno typography.
// We use static WOFF files from @fontsource via jsDelivr for maximum stability.

export const FONT_REGISTRY: Record<string, string> = {
  // --- Core ---
  'Oswald': 'https://cdn.jsdelivr.net/npm/@fontsource/oswald/files/oswald-latin-700-normal.woff',
  'Teko': 'https://cdn.jsdelivr.net/npm/@fontsource/teko/files/teko-latin-600-normal.woff',
  'Anton': 'https://cdn.jsdelivr.net/npm/@fontsource/anton/files/anton-latin-400-normal.woff',
  'Orbitron': 'https://cdn.jsdelivr.net/npm/@fontsource/orbitron/files/orbitron-latin-900-normal.woff',
  
  // --- Pixel / Retro ---
  'Press Start 2P': 'https://cdn.jsdelivr.net/npm/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff',
  'VT323': 'https://cdn.jsdelivr.net/npm/@fontsource/vt323/files/vt323-latin-400-normal.woff',
  'Silkscreen': 'https://cdn.jsdelivr.net/npm/@fontsource/silkscreen/files/silkscreen-latin-400-normal.woff',
  'Rubik Glitch': 'https://cdn.jsdelivr.net/npm/@fontsource/rubik-glitch/files/rubik-glitch-latin-400-normal.woff',
  
  // --- Sci-Fi / Tech ---
  'Audiowide': 'https://cdn.jsdelivr.net/npm/@fontsource/audiowide/files/audiowide-latin-400-normal.woff',
  'Syncopate': 'https://cdn.jsdelivr.net/npm/@fontsource/syncopate/files/syncopate-latin-700-normal.woff',
  'Quantico': 'https://cdn.jsdelivr.net/npm/@fontsource/quantico/files/quantico-latin-700-normal.woff',
  'Black Ops One': 'https://cdn.jsdelivr.net/npm/@fontsource/black-ops-one/files/black-ops-one-latin-400-normal.woff',
  'Russo One': 'https://cdn.jsdelivr.net/npm/@fontsource/russo-one/files/russo-one-latin-400-normal.woff',
  'Share Tech Mono': 'https://cdn.jsdelivr.net/npm/@fontsource/share-tech-mono/files/share-tech-mono-latin-400-normal.woff',
  'Oxanium': 'https://cdn.jsdelivr.net/npm/@fontsource/oxanium/files/oxanium-latin-700-normal.woff',
  'Michroma': 'https://cdn.jsdelivr.net/npm/@fontsource/michroma/files/michroma-latin-400-normal.woff',
  'Turret Road': 'https://cdn.jsdelivr.net/npm/@fontsource/turret-road/files/turret-road-latin-800-normal.woff',
  'Electrolize': 'https://cdn.jsdelivr.net/npm/@fontsource/electrolize/files/electrolize-latin-400-normal.woff',
  'Jura': 'https://cdn.jsdelivr.net/npm/@fontsource/jura/files/jura-latin-700-normal.woff',
  
  // --- Experimental / Display ---
  'Bungee': 'https://cdn.jsdelivr.net/npm/@fontsource/bungee/files/bungee-latin-400-normal.woff',
  'Monoton': 'https://cdn.jsdelivr.net/npm/@fontsource/monoton/files/monoton-latin-400-normal.woff',
  'Wallpoet': 'https://cdn.jsdelivr.net/npm/@fontsource/wallpoet/files/wallpoet-latin-400-normal.woff',
  'Kelly Slab': 'https://cdn.jsdelivr.net/npm/@fontsource/kelly-slab/files/kelly-slab-latin-400-normal.woff',
  'Megrim': 'https://cdn.jsdelivr.net/npm/@fontsource/megrim/files/megrim-latin-400-normal.woff',
  'Nixie One': 'https://cdn.jsdelivr.net/npm/@fontsource/nixie-one/files/nixie-one-latin-400-normal.woff',
  'Syne Mono': 'https://cdn.jsdelivr.net/npm/@fontsource/syne-mono/files/syne-mono-latin-400-normal.woff',
  'Zen Dots': 'https://cdn.jsdelivr.net/npm/@fontsource/zen-dots/files/zen-dots-latin-400-normal.woff',
  
  // --- Legacy ---
  'Rajdhani': 'https://cdn.jsdelivr.net/npm/@fontsource/rajdhani/files/rajdhani-latin-700-normal.woff',
  'Chakra Petch': 'https://cdn.jsdelivr.net/npm/@fontsource/chakra-petch/files/chakra-petch-latin-700-normal.woff',
  'Antonio': 'https://cdn.jsdelivr.net/npm/@fontsource/antonio/files/antonio-latin-700-normal.woff',
  'Six Caps': 'https://cdn.jsdelivr.net/npm/@fontsource/six-caps/files/six-caps-latin-400-normal.woff',
  'Bebas Neue': 'https://cdn.jsdelivr.net/npm/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff',
  'Saira Condensed': 'https://cdn.jsdelivr.net/npm/@fontsource/saira-condensed/files/saira-condensed-latin-700-normal.woff',
  'Big Shoulders Display': 'https://cdn.jsdelivr.net/npm/@fontsource/big-shoulders-display/files/big-shoulders-display-latin-900-normal.woff'
};

export type FontName = keyof typeof FONT_REGISTRY;

export const AVAILABLE_FONTS = Object.keys(FONT_REGISTRY);