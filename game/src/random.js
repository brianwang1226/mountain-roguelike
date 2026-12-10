// A small seeded random number generator (mulberry32) plus the few helpers the world builder
// uses: the same seed always deals the same pass, which is what makes a run repeatable and the
// screenshot scenes fixed.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer from 0 to n-1. */
export function int(random, n) {
  return Math.floor(random() * n);
}

/** One element of an array, picked by the seeded random. */
export function pick(random, list) {
  return list[int(random, list.length)];
}

/** A copy of the list in seeded shuffle order. */
export function shuffled(random, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = int(random, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
