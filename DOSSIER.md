# DOSSIER — COMETTAIL

A complete, original arcade game that runs in a desktop browser from static
files, with no network request. Built for make.fun's "Make the best arcade
game" bounty (`best-arcade-game-20261201-2000`).

## The game

COMETTAIL is a one-screen arcade game with one rule you learn in ten seconds
and spend a hundred runs mastering: **your tail is your sword**. You pilot a
comet that never stops flying. Steer it with the arrow keys (or A/D) or with
the mouse — the comet turns toward the pointer — and hold Space to boost.
Eat the stardust drifting across the field with the comet's head, and smash
the asteroids with the glowing tail trailing behind you. The head must never
touch a rock, a void mine, or a star-eater: one touch costs a life, and
there are three.

## What makes it an arcade game

- **Score at the top, lives in a corner, wave in the other**: the HUD shows
  SCORE centre-top, three comet lives top-left, WAVE top-right with the
  wave's smash quota (`smashed 4/9`), and a combo bar under the score.
- **A scoring system that pays for risk**: stardust +10, gold dust +30, a
  rock smashed by the tail +25, a popped mine +40, a star-eater +150 — all
  multiplied by a combo that climbs to ×8 when you eat without pausing.
  Grazing a rock (close enough to feel it, far enough to live) pays +5.
  Clearing a wave's smash quota pays +100 × wave.
- **Patterns that escalate in a readable way**: wave 1 is dust and slow
  rocks; wave 3 adds pulsing void mines the tail pops and the head must
  dodge; wave 4 adds star-eaters that hunt the tail and chew five segments
  off it when they bite. Each wave is faster and fuller than the last, and
  the nearest rock to the head wears a red pulsing threat ring so the eye
  always knows where the danger is.
- **Feel**: restarts are instant (R or click), the comet answers in the same
  frame, every death has a visible cause (the rock, the mine, the eater),
  and the screen shakes on a hit. A nova orb is rare and golden: catch one
  and the tail grows longer — a longer sword, and a longer thing to protect.
- **Game over that shows the final score**: the end screen prints FINAL
  SCORE big, the wave reached, stardust eaten, rocks smashed, best combo
  and grazes, plus NEW BEST when the run beats the saved best.

## Controls

- ← → or A / D steer · mouse steers toward the pointer · hold Space (or the
  mouse button) to boost · P pause · M mute · R restart on game over ·
  Enter / Space / click to start.

## How it is built

Plain static files under `game/` — no build step, no library, no network
request. Canvas 2D vector art (seeded starfield, nebula, glowing comet and
tail, jagged asteroids with craters), WebAudio synthesized sound and music
(no audio files), a fixed-timestep loop, and a seeded generator so one seed
always replays the same run. The screenshots are staged by an autopilot that
plays the real rules forward (`game/src/shots.js`, `?shot=` scenes), so
each one is a real render of the game's own code.

## Files

- `game/index.html` — the page; `game/src/main.js` — loop and screens.
- `game/src/config.js` — tuning; `random.js` — seeded generator;
  `world.js` — rules; `render.js` — all drawing and the HUD;
  `audio.js` — synth; `input.js` — keyboard and mouse;
  `shots.js` — screenshot autopilot.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `serve.ts` — a tiny local static server for play-testing.
- `test/world.test.mjs`, `test/chrome.test.mjs` — rule tests and a headless
  Chrome play-through that takes the screenshots.
