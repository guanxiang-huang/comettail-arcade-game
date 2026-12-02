# COMETTAIL — Your Tail Is Your Sword

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/guanxiang-huang/comettail-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/guanxiang-huang/comettail-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

COMETTAIL is a complete, original arcade game for make.fun's "Make the best arcade game" bounty (`best-arcade-game-20261201-2000`). You are a comet that never stops flying: steer with the arrow keys or the mouse, eat the stardust, and smash the drifting asteroids with your glowing tail — the tail is your sword. Graze a rock for bonus points, catch a golden nova to grow a longer tail, and never let the head touch a rock, a void mine, or a star-eater. Waves escalate, the combo multiplier climbs to ×8, and the game-over screen shows your final score and run stats.

## Run it

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: the game is plain static files, and its sounds and music are synthesized live with WebAudio.

## How to play

- **Steer:** ← → or A / D, or move the mouse — the comet turns toward the pointer.
- **Boost:** hold **Space** or the mouse button.
- **Pause:** P · **Mute:** M · **Restart after game over:** R or click.
- **Score:** stardust +10, gold dust +30, smashed rock +25, popped mine +40, star-eater +150, graze +5 — all multiplied by the combo (up to ×8). Clearing a wave's smash quota pays +100 × wave.
- **Lives:** 3. Losing one halves nothing but your nerve: the tail shortens and the combo resets.

## How it is built

- `game/src/config.js` — every tuning number in one place.
- `game/src/random.js` — a seeded generator, so one seed always replays the same run.
- `game/src/world.js` — the rules: steering, tail, dust, rocks, mines, star-eaters, waves, combo, scoring.
- `game/src/render.js` — the whole look, drawn as vectors: starfield, nebula, comet, asteroids, HUD.
- `game/src/audio.js` — WebAudio synth: eat blips that climb with the combo, smashes, wave fanfares, a bass pulse.
- `game/src/input.js` — keyboard and mouse, read fresh every frame.
- `game/src/shots.js` — the autopilot that stages the screenshots from real play.
- `game/src/main.js` — the loop, the screens, and the `?shot=` screenshot mode.

## Tests

```sh
node test/world.test.mjs    # rules, headless: determinism, eating, smashing, lives, waves
node test/chrome.test.mjs   # plays the game in headless Chrome, checks zero console
                            # errors and zero network requests, takes the screenshots
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=lucky-beacon-91-4456&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
