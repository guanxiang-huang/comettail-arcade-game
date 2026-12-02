// Screenshot scenes: each one plays the real rules forward from a fresh world
// for a fixed time, steered by an autopilot, so the frame is what a short game
// really looks like — and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 42;
const NOVA_SECONDS = 45;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** How far ahead, in seconds, the autopilot checks a hazard: the play pilot
 * looks well ahead and keeps all its lives; the end pilot looks only a
 * moment ahead, so it is caught out once the rocks speed up. */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.22;

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Seconds until the comet, turning at `turn`, hits a rock or a mine. */
function timeToHit(state, turn, horizon) {
  const p = state.player;
  let angle = p.angle;
  let x = p.x;
  let y = p.y;
  const speed = PLAYER.baseSpeed + state.wave * PLAYER.speedPerWave;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    angle += turn * PLAYER.turn * SAMPLE;
    x += Math.cos(angle) * speed * SAMPLE;
    y += Math.sin(angle) * speed * SAMPLE;
    if (x < PLAYER.radius || x > FIELD.width - PLAYER.radius || y < 56 + PLAYER.radius || y > FIELD.height - PLAYER.radius) return t;
    for (const a of state.asteroids) {
      const ax = a.x + a.vx * t;
      const ay = a.y + a.vy * t;
      const dx = ax - x;
      const dy = ay - y;
      if (dx * dx + dy * dy < (a.r + PLAYER.radius + 6) * (a.r + PLAYER.radius + 6)) return t;
    }
    for (const m of state.mines) {
      const dx = m.x - x;
      const dy = m.y - y;
      if (dx * dx + dy * dy < (m.r + PLAYER.radius + 6) * (m.r + PLAYER.radius + 6)) return t;
    }
  }
  return Infinity;
}

/**
 * Steer toward the nearest stardust (or a nova, first) among the turns that
 * stay alive; when every turn dies soon, take the one that dies last.
 * When a rock drifts close and no dust is right ahead, the pilot orbits the
 * rock instead: the head circles at a safe distance while the tail, trailing
 * on the inside of the turn, sweeps across it — the tail is the sword.
 * Returns { turn, boost, targetAngle: null } for the world step.
 */
export function autopilot(state, horizon) {
  const p = state.player;
  let target = null;
  let bestD = Infinity;
  for (const n of state.novas) {
    const dx = n.x - p.x;
    const dy = n.y - p.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; target = n; }
  }
  if (target === null) {
    for (const d of state.dust) {
      const dx = d.x - p.x;
      const dy = d.y - p.y;
      const dd = dx * dx + dy * dy;
      if (dd < bestD) { bestD = dd; target = d; }
    }
  }
  // Orbit the nearest rock when it is close and the dust is far away.
  let orbit = null;
  let orbitD = Infinity;
  for (const a of state.asteroids) {
    const dx = a.x - p.x;
    const dy = a.y - p.y;
    const d = dx * dx + dy * dy;
    if (d < 260 * 260 && d < orbitD) { orbitD = d; orbit = a; }
  }
  let want = 0;
  if (orbit !== null && bestD > 200 * 200) {
    const toRock = Math.atan2(orbit.y - p.y, orbit.x - p.x);
    const dist = Math.sqrt(orbitD);
    const tangentA = toRock + Math.PI / 2;
    const tangentB = toRock - Math.PI / 2;
    const pick = Math.abs(wrapAngle(tangentA - p.angle)) < Math.abs(wrapAngle(tangentB - p.angle)) ? tangentA : tangentB;
    // Far out, aim at the rock; close in, ride the tangent around it.
    const blend = dist > 140 ? 0.45 : 0.1;
    const desired = pick + wrapAngle(toRock - pick) * blend;
    want = wrapAngle(desired - p.angle);
  } else if (target !== null) {
    want = wrapAngle(Math.atan2(target.y - p.y, target.x - p.x) - p.angle);
  }
  const wanted = want > 0.25 ? 1 : want < -0.25 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const dir of [0, -1, 1]) {
    if (dir === wanted) continue;
    const t = timeToHit(state, dir, horizon);
    if (t > bestTime) { bestTime = t; best = dir; }
  }
  const aligned = Math.abs(want) < 0.2 && bestTime === Infinity;
  return { turn: best, boost: aligned, targetAngle: null };
}

/** The hurried player: steer straight at the nearest rock, boosting. */
function recklessPilot(state) {
  const p = state.player;
  let target = null;
  let bestD = Infinity;
  for (const a of state.asteroids) {
    const dx = a.x - p.x;
    const dy = a.y - p.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; target = a; }
  }
  if (target === null) return { turn: 0, boost: true, targetAngle: null };
  const want = wrapAngle(Math.atan2(target.y - p.y, target.x - p.x) - p.angle);
  return { turn: want > 0.15 ? 1 : want < -0.15 ? -1 : 0, boost: true, targetAngle: null };
}

/**
 * Set `world` to the named scene (start, play, nova or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'nova' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, autopilot(world.state, HORIZON_PLAY));
    return { screen: SCREEN_TITLE, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'nova' ? NOVA_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let i = 0; i < limit / STEP; i += 1) {
    // The end scene plays well for twenty seconds, then plays hurried and
    // flies into the rocks, the way a tired player does.
    const input = name === 'end' && i > 20 / STEP ? recklessPilot(world.state) : autopilot(world.state, horizon);
    if (world.step(STEP, input) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
