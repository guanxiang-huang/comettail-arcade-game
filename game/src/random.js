// A small seeded generator (mulberry32): one seed always grows the same run,
// so a screenshot scene and a unit test can replay the exact same game.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A tiny helper bag over one generator: ranges, picks and angles. */
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    /** Float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** Integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** One element of an array. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    /** An angle in radians, uniform over the circle. */
    angle() {
      return next() * Math.PI * 2;
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
  };
}
