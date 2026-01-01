/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

// Helper: Generate UUID v4
export const generateUUID = (): string => {
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c =>
    (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> (+c / 4)).toString(16)
  );
};

// Helper: MurmurHash3-like string mixing to integer
const cyrb53 = (str: string, seed = 0): number => {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) {
        ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
};

// Deterministic RNG (Mulberry32)
export class RNG {
  private state: number;

  constructor(seed: string | number) {
    // If seed is string (UUID), hash it to a 32-bit integer first
    if (typeof seed === 'string') {
        this.state = cyrb53(seed);
    } else {
        this.state = seed;
    }
  }

  // Returns a float between 0 and 1
  next(): number {
    this.state |= 0;
    this.state = (this.state + 0x6D2B79F5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Returns a float between min and max
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  // Returns true or false based on probability (0-1)
  chance(probability: number): boolean {
    return this.next() < probability;
  }

  // Pick random element from array
  pick<T>(array: T[]): T {
    return array[Math.floor(this.next() * array.length)];
  }
}

// Modulation helper: modulate a base value by organic factors
export const modulate = (
  base: number, 
  variance: number, 
  rng: RNG, 
  energy: number = 0
): number => {
  if (variance === 0) return base;
  // variance is the max range deviation. Energy pushes it towards extrema.
  const noise = rng.range(-1, 1);
  return base + (variance * noise * (1 + energy * 0.5));
};

// Snap value to grid
export const snap = (val: number, step: number): number => {
  if (step <= 0) return val;
  return Math.round(val / step) * step;
};
