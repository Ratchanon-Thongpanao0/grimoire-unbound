import type { RngState, RngStreamName } from './types.ts';

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRngState(seed: string): RngState {
  const streams: RngStreamName[] = [
    'map',
    'enemy',
    'encounter',
    'shop',
    'cardReward',
    'relic',
    'deckShuffle',
  ];
  const state = {} as RngState;
  for (const s of streams) {
    state[s] = hashSeed(`${seed}::${s}`) || 1;
  }
  return state;
}

export function cloneRngState(rng: RngState): RngState {
  return { ...rng };
}

/**
 * Advances the named PRNG stream in-place (Mulberry32) and returns a float in [0, 1).
 */
export function nextFloat(rng: RngState, stream: RngStreamName): number {
  let t = (rng[stream] = (rng[stream] + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * Returns an integer uniformly distributed in [min, max] inclusive.
 */
export function nextInt(rng: RngState, stream: RngStreamName, min: number, max: number): number {
  if (max < min) {
    throw new Error(`Invalid nextInt bounds: [${min}, ${max}]`);
  }
  if (min === max) return min;
  return min + Math.floor(nextFloat(rng, stream) * (max - min + 1));
}

export function pickUniform<T>(rng: RngState, stream: RngStreamName, items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error(`Cannot pickUniform from empty array (${stream})`);
  }
  const idx = Math.floor(nextFloat(rng, stream) * items.length);
  return items[idx];
}

export function pickWeighted<T>(
  rng: RngState,
  stream: RngStreamName,
  items: readonly T[],
  getWeight: (item: T) => number,
): T {
  if (items.length === 0) {
    throw new Error(`Cannot pickWeighted from empty array (${stream})`);
  }
  let total = 0;
  const weights = items.map((item) => {
    const w = Math.max(0, getWeight(item));
    total += w;
    return w;
  });
  if (total <= 0) {
    return pickUniform(rng, stream, items);
  }
  let roll = nextFloat(rng, stream) * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }
  return items[items.length - 1];
}

export function shuffleInPlace<T>(rng: RngState, stream: RngStreamName, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextFloat(rng, stream) * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
