// COMETTAIL tuning: every number that shapes how the game feels lives here,
// so a balance change is one edit, never a hunt through the world code.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const PLAYER = {
  baseSpeed: 245,
  speedPerWave: 6,
  boost: 1.55,
  turn: 3.7, // radians per second
  radius: 16,
  tailStart: 14, // segments at the start of a run
  tailPerNova: 2, // segments a nova orb adds
  tailMax: 44,
  sampleGap: 7, // pixels of head travel between tail samples
};

export const COMBO_WINDOW = 2.5; // seconds to keep a combo alive
export const MAX_MULT = 8;
/** How far beyond a tail segment's drawn edge the sword still bites: the
 * tail is a blade, not a thread, so a rock the tail skims still breaks. */
export const TAIL_SMASH_REACH = 12;

export const SCORES = {
  dust: 10,
  gold: 30,
  asteroid: 25,
  mine: 40,
  eater: 150,
  graze: 5,
};

/** Asteroids to smash with the tail before the wave clears. */
export function waveQuota(wave) {
  return 4 + 2 * wave;
}
/** How many asteroids drift on the field at once. */
export function asteroidTarget(wave) {
  return Math.min(4 + wave * 2, 24);
}
/** How many void mines lurk on the field (none before wave 3). */
export function mineTarget(wave) {
  return wave >= 3 ? Math.min(2 + Math.floor(wave / 2), 6) : 0;
}
/** Star-eaters only hunt from wave 4. */
export function eaterTarget(wave) {
  return wave >= 4 ? 1 : 0;
}

export const PALETTE = {
  bgTop: '#070b1e',
  bgBottom: '#04060f',
  cometCore: '#ffffff',
  cometGlow: '#7ff3ff',
  tailHead: '#8ef6ff',
  tailEnd: '#b06bff',
  dust: '#9ff5ff',
  gold: '#ffd76a',
  asteroid: '#8a7a66',
  asteroidDark: '#5d5142',
  threat: '#ff5a4e',
  mine: '#ff3b30',
  eater: '#b06bff',
  nova: '#ffe9a3',
  text: '#eaf6ff',
  dim: '#8fa8c0',
};
