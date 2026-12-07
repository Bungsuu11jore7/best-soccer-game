// Small seeded RNG (mulberry32) so staged screenshot scenes are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rngFromSeed(seed) {
  const n = typeof seed === 'number' ? seed : hashSeed(String(seed));
  return mulberry32(n);
}

// Helpers that take an rng function.
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export const range = (rng, min, max) => min + rng() * (max - min);
