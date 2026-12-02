// COMETTAIL entry point: the loop, the screens, the wiring between input,
// world, sound and render — and the ?shot= scenes the screenshots come from.
import { FIELD, STEP } from './config.js';
import { World, EVENT_OVER } from './world.js';
import { drawGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { stageShot, autopilot } from './shots.js';

const BEST_KEY = 'comettail-best';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const sounds = new SoundBank();
const world = new World(1);

let screen = SCREEN_TITLE;
let paused = false;
let muted = false;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}
let visualTime = 0;
let shotMode = null;
let shotReady = false;

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Private mode or no storage: the run still counts, it just is not kept.
  }
}

function startRun() {
  sounds.ensure();
  sounds.startMusic();
  world.reset((Math.random() * 0xffffffff) >>> 0);
  world.state.best = best;
  screen = SCREEN_PLAY;
  paused = false;
  sounds.start();
  setStatus('Flying. Eat the stardust, smash the rocks with your tail.');
}

function endRun() {
  screen = SCREEN_OVER;
  sounds.stopMusic();
  if (world.state.score > best) {
    best = world.state.score;
    saveBest();
  }
  setStatus(`Game over. Final score ${world.state.score}. Press R to fly again.`);
}

function setStatus(text) {
  if (statusEl !== null) statusEl.textContent = text;
}

/** Play one sound per world event, draining the frame's list. */
function playFx() {
  for (const fx of world.fx) {
    if (fx === 'eat') sounds.eat(world.state.combo);
    else if (fx === 'gold') sounds.gold();
    else if (fx === 'nova') sounds.nova();
    else if (fx === 'smash') sounds.smash();
    else if (fx === 'graze') sounds.graze();
    else if (fx === 'bite') sounds.bite();
    else if (fx === 'hit') sounds.hit();
    else if (fx === 'wave') sounds.wave();
    else if (fx === 'over') sounds.over();
  }
}

function frameInput() {
  if (screen === SCREEN_TITLE) return autopilot(world.state, 0.7);
  return {
    turn: input.turn(),
    boost: input.boost(),
    targetAngle: input.pointerAngle(world.state.player, performance.now()),
  };
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  visualTime += elapsed;

  if (shotMode === null) {
    // Single presses, live for one frame each.
    if (input.wasPressed('KeyM')) {
      muted = !muted;
      sounds.setMuted(muted);
    }
    if (screen === SCREEN_TITLE && (input.wasPressed('Space') || input.wasPressed('Enter') || input.mouse.down)) {
      sounds.ensure();
      startRun();
    } else if (screen === SCREEN_PLAY && input.wasPressed('KeyP')) {
      paused = !paused;
      setStatus(paused ? 'Paused.' : 'Flying.');
    } else if (screen === SCREEN_OVER && (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Space') || input.mouse.down)) {
      startRun();
    }
    if (screen === SCREEN_TITLE) {
      // Attract mode: the comet flies itself behind the title.
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        world.step(STEP, autopilot(world.state, 0.7));
        if (world.state.over) world.reset((Math.random() * 0xffffffff) >>> 0);
      }
    } else if (screen === SCREEN_PLAY && !paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, frameInput());
        playFx();
        if (events & EVENT_OVER) {
          endRun();
          accumulator = 0;
          break;
        }
      }
    }
    input.endFrame();
  }

  drawGame(ctx, world, screen, {
    paused,
    muted,
    best,
    visualTime,
    showHint: screen === SCREEN_PLAY && world.state.time < 7,
  });
}

// ---- screenshot mode: ?shot=start|play|nova|end&seed=N ----
// The staged world is frozen in place; only the twinkle clock runs, so the
// capture is the same frame every time.
const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  shotMode = params.get('shot') ?? 'start';
  const seed = Number(params.get('seed') ?? 1) || 1;
  world.reset(seed);
  const staged = stageShot(shotMode, world);
  screen = staged.screen;
  best = staged.best;
  shotReady = true;
}

window.__comettail = {
  get screen() {
    return screen;
  },
  get state() {
    return world.state;
  },
  get shotReady() {
    return shotReady;
  },
  get best() {
    return best;
  },
  snapshot() {
    const s = world.state;
    return {
      screen,
      score: s.score,
      lives: s.lives,
      wave: s.wave,
      combo: s.combo,
      dust: s.dust.length,
      asteroids: s.asteroids.length,
      tail: s.tail.length,
      over: s.over,
    };
  },
};

requestAnimationFrame(frame);
