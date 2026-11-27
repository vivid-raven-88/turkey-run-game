// Seeded random numbers for Turkey Trot: one small generator so the world,
// the corn and the knife lanes can be rebuilt exactly from a seed. The live
// game seeds from the clock; the screenshot scenes pass a fixed seed.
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

// Roll a whole number in [min, max] from a generator.
export function rollInt(next, min, max) {
  return min + Math.floor(next() * (max - min + 1));
}

// Roll a decimal in [min, max) from a generator.
export function rollFloat(next, min, max) {
  return min + next() * (max - min);
}

// Pick one entry of an array from a generator.
export function rollPick(next, items) {
  return items[Math.floor(next() * items.length)];
}
