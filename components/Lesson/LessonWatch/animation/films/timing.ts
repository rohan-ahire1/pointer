/** Small time helpers for the films. Everything on screen is a pure function of `t` (seconds). */
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export const smooth = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
/** Overshoots a little before settling, so things land with some weight. */
export const spring = (x: number) => {
  if (x <= 0) return 0;
  return 1 - Math.exp(-6.5 * x) * Math.cos(9 * x);
};
/** 0 before `start`, 1 after `start + length`. */
export const during = (t: number, start: number, length: number) => clamp01((t - start) / length);
/** Rises at `on`, falls at `off`. */
export const between = (t: number, on: number, off: number, fade = 0.35) =>
  smooth(during(t, on, fade)) * (1 - smooth(during(t, off, fade)));

export type Key = readonly [time: number, value: number];

/** Follows a list of values, easing into each one when its time comes. */
export function follow(t: number, keys: readonly Key[], length: number, ease: (x: number) => number = smooth): number {
  let value = keys[0][1];
  for (let i = 1; i < keys.length; i++) value += (keys[i][1] - keys[i - 1][1]) * ease((t - keys[i][0]) / length);
  return value;
}

/** Glides from key to key, arriving at each value exactly on its time. */
export function glide(t: number, keys: readonly Key[]): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(during(t, keys[i - 1][0], keys[i][0] - keys[i - 1][0])));
  }
  return keys[keys.length - 1][1];
}

/** Steady pseudo-random number in [0, 1) for a seed. */
export const chance = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Remainder that stays positive. */
export const wrap = (x: number, size: number) => ((x % size) + size) % size;
