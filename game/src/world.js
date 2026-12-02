// COMETTAIL rules: one comet, one tail, one field of hazards. The comet never
// stops: steer it with the tail as your sword — sweep asteroids apart with the
// tail, eat stardust with the head, and never let the head touch a rock.
import { FIELD, PLAYER, COMBO_WINDOW, MAX_MULT, TAIL_SMASH_REACH, SCORES, waveQuota, asteroidTarget, mineTarget, eaterTarget } from './config.js';
import { makeRng } from './random.js';

export const EVENT_OVER = 1;

const TAU = Math.PI * 2;

function wrapAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset(seed);
  }

  reset(seed = this.seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    const s = this.state = {
      score: 0,
      best: 0,
      lives: 3,
      wave: 1,
      combo: 0,
      comboTimer: 0,
      mult: 1,
      time: 0,
      shake: 0,
      destroyed: 0,
      quota: waveQuota(1),
      dustEaten: 0,
      novaEaten: 0,
      grazes: 0,
      maxCombo: 0,
      asteroidsSmashed: 0,
      over: false,
      player: {
        x: FIELD.width / 2,
        y: FIELD.height / 2,
        angle: -Math.PI / 2,
        speed: PLAYER.baseSpeed,
        invuln: 0,
        lastSampleX: FIELD.width / 2,
        lastSampleY: FIELD.height / 2,
      },
      tail: [],
      tailMax: PLAYER.tailStart,
      dust: [],
      novas: [],
      asteroids: [],
      mines: [],
      eaters: [],
      particles: [],
      popups: [],
      banner: { text: 'WAVE 1', sub: 'eat the dust — smash the rocks', t: 2.4 },
      novaTimer: 9,
      eaterTimer: 12,
    };
    for (let i = 0; i < 24; i += 1) this.spawnDust(true);
    for (let i = 0; i < 5; i += 1) this.spawnAsteroid(true);
    this.fx = [];
  }

  // ---- spawning ----

  spawnDust(anywhere = false) {
    const p = this.state.player;
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries += 1) {
      x = this.rng.range(40, FIELD.width - 40);
      y = this.rng.range(60, FIELD.height - 40);
      if (anywhere || dist2(x, y, p.x, p.y) > 180 * 180) break;
    }
    this.state.dust.push({
      x, y,
      vx: this.rng.range(-9, 9),
      vy: this.rng.range(-9, 9),
      phase: this.rng.range(0, TAU),
      gold: this.rng.chance(0.12),
    });
  }

  spawnAsteroid(anywhere = false) {
    const s = this.state;
    const edge = this.rng.int(0, 3);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = -40; y = this.rng.range(0, FIELD.height); }
    else if (edge === 1) { x = FIELD.width + 40; y = this.rng.range(0, FIELD.height); }
    else if (edge === 2) { y = -40; x = this.rng.range(0, FIELD.width); }
    else { y = FIELD.height + 40; x = this.rng.range(0, FIELD.width); }
    if (anywhere) {
      x = this.rng.range(80, FIELD.width - 80);
      y = this.rng.range(100, FIELD.height - 80);
    }
    const angle = Math.atan2(FIELD.height / 2 - y, FIELD.width / 2 - x) + this.rng.range(-0.6, 0.6);
    const speed = this.rng.range(45, 75) + s.wave * 7;
    const verts = [];
    const n = 9;
    for (let i = 0; i < n; i += 1) verts.push(this.rng.range(0.72, 1.12));
    const craters = [];
    for (let i = 0; i < 3; i += 1) craters.push({ a: this.rng.range(0, TAU), d: this.rng.range(0.1, 0.55), r: this.rng.range(0.12, 0.26) });
    s.asteroids.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: this.rng.range(15, 34),
      rot: this.rng.range(0, TAU),
      vr: this.rng.range(-1.2, 1.2),
      verts, craters,
      grazed: false,
    });
  }

  spawnMine() {
    const s = this.state;
    const p = s.player;
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries += 1) {
      x = this.rng.range(60, FIELD.width - 60);
      y = this.rng.range(90, FIELD.height - 60);
      if (dist2(x, y, p.x, p.y) > 220 * 220) break;
    }
    s.mines.push({ x, y, r: 18, phase: this.rng.range(0, TAU) });
  }

  spawnNova() {
    const s = this.state;
    const p = s.player;
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries += 1) {
      x = this.rng.range(80, FIELD.width - 80);
      y = this.rng.range(100, FIELD.height - 80);
      if (dist2(x, y, p.x, p.y) > 200 * 200) break;
    }
    s.novas.push({ x, y, t: 9, phase: this.rng.range(0, TAU) });
  }

  spawnEater() {
    const s = this.state;
    const edge = this.rng.int(0, 3);
    let x = 0;
    let y = 0;
    if (edge === 0) x = -30;
    else if (edge === 1) x = FIELD.width + 30;
    else if (edge === 2) y = -30;
    else y = FIELD.height + 30;
    if (x === 0 || x === FIELD.width + 30) y = this.rng.range(0, FIELD.height);
    if (y === 0 || y === FIELD.height + 30) x = this.rng.range(0, FIELD.width);
    s.eaters.push({ x, y, angle: 0, speed: 135 + s.wave * 6, biteCooldown: 0, jaw: 0 });
  }

  // ---- scoring ----

  addScore(base, x, y, label) {
    const s = this.state;
    const points = base * s.mult;
    s.score += points;
    s.popups.push({ x, y, text: `+${points}${label ?? ''}`, t: 0, life: 0.9, color: '#eaf6ff' });
    return points;
  }

  registerEat() {
    const s = this.state;
    s.combo += 1;
    s.comboTimer = COMBO_WINDOW;
    s.mult = Math.min(1 + Math.floor(s.combo / 4), MAX_MULT);
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;
  }

  burst(x, y, color, count, speed, life = 0.7) {
    const s = this.state;
    for (let i = 0; i < count; i += 1) {
      const a = this.rng.angle();
      const v = this.rng.range(speed * 0.3, speed);
      s.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        t: 0,
        life: this.rng.range(life * 0.5, life),
        size: this.rng.range(2, 5),
        color,
      });
    }
  }

  // ---- the hit ----

  loseLife(x, y) {
    const s = this.state;
    if (s.player.invuln > 0 || s.over) return;
    s.lives -= 1;
    s.combo = 0;
    s.comboTimer = 0;
    s.mult = 1;
    s.shake = 16;
    s.player.invuln = 2;
    s.tailMax = Math.max(PLAYER.tailStart, s.tailMax - 6);
    if (s.tail.length > s.tailMax) s.tail.length = s.tailMax;
    this.burst(x, y, '#ff5a4e', 26, 260, 0.9);
    this.burst(x, y, '#ffd76a', 12, 180, 0.7);
    this.fx.push('hit');
    if (s.lives <= 0) {
      s.over = true;
      this.burst(x, y, '#7ff3ff', 40, 320, 1.2);
      this.fx.push('over');
    }
  }

  clearWave() {
    const s = this.state;
    s.wave += 1;
    s.destroyed = 0;
    s.quota = waveQuota(s.wave);
    const bonus = 100 * s.wave;
    s.score += bonus;
    s.banner = { text: `WAVE ${s.wave}`, sub: `clear bonus +${bonus}`, t: 2.4 };
    this.burst(s.player.x, s.player.y, '#ffd76a', 30, 300, 1);
    this.fx.push('wave');
    for (let i = 0; i < 3; i += 1) this.spawnAsteroid();
    this.spawnNova();
  }

  // ---- the step ----

  /**
   * Advance the world one fixed step. `input` is { turn: -1|0|1, boost: bool,
   * targetAngle: number|null } — keys steer, the pointer steers, either works.
   * Returns EVENT_OVER once, on the step the run ends.
   */
  step(dt, input) {
    const s = this.state;
    this.fx = [];
    s.time += dt;
    if (s.banner !== null) {
      s.banner.t -= dt;
      if (s.banner.t <= 0) s.banner = null;
    }
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 30);
    if (s.player.invuln > 0) s.player.invuln -= dt;

    // Particles and popups always animate, even after the run ends.
    for (let i = s.particles.length - 1; i >= 0; i -= 1) {
      const p = s.particles[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
      p.vy *= 0.985;
      if (p.t >= p.life) s.particles.splice(i, 1);
    }
    for (let i = s.popups.length - 1; i >= 0; i -= 1) {
      const p = s.popups[i];
      p.t += dt;
      p.y -= 34 * dt;
      if (p.t >= p.life) s.popups.splice(i, 1);
    }
    if (s.over) return 0;

    const p = s.player;

    // Steering: the pointer wins when it moved recently, keys otherwise.
    if (input.targetAngle !== null && input.targetAngle !== undefined) {
      const diff = wrapAngle(input.targetAngle - p.angle);
      const maxTurn = PLAYER.turn * dt;
      p.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
    } else if (input.turn !== 0) {
      p.angle += input.turn * PLAYER.turn * dt;
    }
    p.speed = (PLAYER.baseSpeed + s.wave * PLAYER.speedPerWave) * (input.boost ? PLAYER.boost : 1);
    p.x += Math.cos(p.angle) * p.speed * dt;
    p.y += Math.sin(p.angle) * p.speed * dt;
    // The walls bounce the comet back into the field, tail and all.
    if (p.x < PLAYER.radius) { p.x = PLAYER.radius; p.angle = Math.PI - p.angle; }
    if (p.x > FIELD.width - PLAYER.radius) { p.x = FIELD.width - PLAYER.radius; p.angle = Math.PI - p.angle; }
    if (p.y < 56 + PLAYER.radius) { p.y = 56 + PLAYER.radius; p.angle = -p.angle; }
    if (p.y > FIELD.height - PLAYER.radius) { p.y = FIELD.height - PLAYER.radius; p.angle = -p.angle; }
    p.angle = wrapAngle(p.angle);

    // The tail remembers where the head has been.
    if (dist2(p.x, p.y, p.lastSampleX, p.lastSampleY) > PLAYER.sampleGap * PLAYER.sampleGap) {
      s.tail.unshift({ x: p.x, y: p.y });
      p.lastSampleX = p.x;
      p.lastSampleY = p.y;
      if (s.tail.length > s.tailMax) s.tail.length = s.tailMax;
    }

    // Combo clock.
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) {
        s.combo = 0;
        s.mult = 1;
      }
    }

    // Stardust drifts, twinkles, and is eaten by the head.
    for (let i = s.dust.length - 1; i >= 0; i -= 1) {
      const d = s.dust[i];
      d.phase += dt * 2;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < 20) { d.x = 20; d.vx = Math.abs(d.vx); }
      if (d.x > FIELD.width - 20) { d.x = FIELD.width - 20; d.vx = -Math.abs(d.vx); }
      if (d.y < 70) { d.y = 70; d.vy = Math.abs(d.vy); }
      if (d.y > FIELD.height - 20) { d.y = FIELD.height - 20; d.vy = -Math.abs(d.vy); }
      if (dist2(d.x, d.y, p.x, p.y) < 30 * 30) {
        s.dust.splice(i, 1);
        this.registerEat();
        s.dustEaten += 1;
        this.addScore(d.gold ? SCORES.gold : SCORES.dust, d.x, d.y);
        this.burst(d.x, d.y, d.gold ? '#ffd76a' : '#9ff5ff', d.gold ? 12 : 7, 130, 0.5);
        this.fx.push(d.gold ? 'gold' : 'eat');
        this.spawnDust();
      }
    }
    const dustTarget = Math.min(22 + s.wave, 30);
    while (s.dust.length < dustTarget) this.spawnDust();

    // Nova orbs: rare, golden, worth a longer tail.
    s.novaTimer -= dt;
    if (s.novaTimer <= 0 && s.novas.length === 0) {
      this.spawnNova();
      s.novaTimer = 11;
    }
    for (let i = s.novas.length - 1; i >= 0; i -= 1) {
      const n = s.novas[i];
      n.t -= dt;
      n.phase += dt * 3;
      if (n.t <= 0) { s.novas.splice(i, 1); continue; }
      if (dist2(n.x, n.y, p.x, p.y) < 34 * 34) {
        s.novas.splice(i, 1);
        this.registerEat();
        s.novaEaten += 1;
        s.tailMax = Math.min(PLAYER.tailMax, s.tailMax + PLAYER.tailPerNova);
        this.addScore(50, n.x, n.y, ' NOVA');
        this.burst(n.x, n.y, '#ffe9a3', 24, 240, 0.9);
        this.fx.push('nova');
      }
    }

    // Asteroids drift, wrap, and are smashed by the tail — or smash the head.
    while (s.asteroids.length < asteroidTarget(s.wave)) this.spawnAsteroid();
    for (let i = s.asteroids.length - 1; i >= 0; i -= 1) {
      const a = s.asteroids[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.vr * dt;
      if (a.x < -60) a.x = FIELD.width + 50;
      if (a.x > FIELD.width + 60) a.x = -50;
      if (a.y < -60) a.y = FIELD.height + 50;
      if (a.y > FIELD.height + 60) a.y = -50;
      const dHead = dist2(a.x, a.y, p.x, p.y);
      // Graze: close enough to feel it, far enough to live — pays for risk.
      if (!a.grazed && dHead < (a.r + 70) * (a.r + 70) && dHead > (a.r + PLAYER.radius) * (a.r + PLAYER.radius)) {
        a.grazed = true;
        s.grazes += 1;
        this.addScore(SCORES.graze, p.x, p.y - 24, ' GRAZE');
        this.fx.push('graze');
      }
      if (dHead > (a.r + 130) * (a.r + 130)) a.grazed = false;
      // The head must never touch a rock.
      if (dHead < (a.r + PLAYER.radius - 2) * (a.r + PLAYER.radius - 2)) {
        this.loseLife(p.x, p.y);
        s.asteroids.splice(i, 1);
        this.spawnAsteroid();
        if (s.over) return EVENT_OVER;
        continue;
      }
      // The tail is the sword: any segment smashes the rock.
      let smashed = false;
      for (let t = 0; t < s.tail.length; t += 2) {
        const seg = s.tail[t];
        const segR = 13 - (t / Math.max(1, s.tail.length)) * 9 + TAIL_SMASH_REACH;
        if (dist2(a.x, a.y, seg.x, seg.y) < (a.r + segR) * (a.r + segR)) {
          smashed = true;
          break;
        }
      }
      if (smashed) {
        s.asteroids.splice(i, 1);
        s.asteroidsSmashed += 1;
        s.destroyed += 1;
        this.registerEat();
        this.addScore(SCORES.asteroid, a.x, a.y);
        this.burst(a.x, a.y, '#c9b8a3', 18, 220, 0.8);
        this.burst(a.x, a.y, '#ff8a5c', 8, 160, 0.5);
        this.fx.push('smash');
        this.spawnAsteroid();
        if (s.destroyed >= s.quota) this.clearWave();
      }
    }

    // Void mines: the tail pops them, the head must not touch them.
    while (s.mines.length < mineTarget(s.wave)) this.spawnMine();
    for (let i = s.mines.length - 1; i >= 0; i -= 1) {
      const m = s.mines[i];
      m.phase += dt * 4;
      if (dist2(m.x, m.y, p.x, p.y) < (m.r + PLAYER.radius - 2) * (m.r + PLAYER.radius - 2)) {
        s.mines.splice(i, 1);
        this.loseLife(p.x, p.y);
        if (s.over) return EVENT_OVER;
        continue;
      }
      let popped = false;
      for (let t = 0; t < s.tail.length; t += 2) {
        const seg = s.tail[t];
        if (dist2(m.x, m.y, seg.x, seg.y) < (m.r + 10 + TAIL_SMASH_REACH) * (m.r + 10 + TAIL_SMASH_REACH)) { popped = true; break; }
      }
      if (popped) {
        s.mines.splice(i, 1);
        this.registerEat();
        this.addScore(SCORES.mine, m.x, m.y);
        this.burst(m.x, m.y, '#ff3b30', 22, 260, 0.8);
        this.fx.push('smash');
      }
    }

    // Star-eaters hunt the tail: let one bite and the tail shortens; sweep
    // it with the tail first and it pays 150.
    while (s.eaters.length < eaterTarget(s.wave)) this.spawnEater();
    s.eaterTimer -= dt;
    for (let i = s.eaters.length - 1; i >= 0; i -= 1) {
      const e = s.eaters[i];
      e.jaw += dt * 5;
      if (e.biteCooldown > 0) e.biteCooldown -= dt;
      const mid = s.tail[Math.floor(s.tail.length / 2)] ?? { x: p.x, y: p.y };
      const want = Math.atan2(mid.y - e.y, mid.x - e.x);
      e.angle += wrapAngle(want - e.angle) * Math.min(1, dt * 2.2);
      e.x += Math.cos(e.angle) * e.speed * dt;
      e.y += Math.sin(e.angle) * e.speed * dt;
      if (e.x < -40) e.x = FIELD.width + 30;
      if (e.x > FIELD.width + 40) e.x = -30;
      if (e.y < -40) e.y = FIELD.height + 30;
      if (e.y > FIELD.height + 40) e.y = -30;
      if (dist2(e.x, e.y, p.x, p.y) < 28 * 28) {
        s.eaters.splice(i, 1);
        this.loseLife(p.x, p.y);
        if (s.over) return EVENT_OVER;
        continue;
      }
      // A bite: the eater chews five tail segments off the end.
      if (e.biteCooldown <= 0) {
        let bitten = false;
        for (let t = Math.max(0, s.tail.length - 12); t < s.tail.length; t += 1) {
          const seg = s.tail[t];
          if (dist2(e.x, e.y, seg.x, seg.y) < 20 * 20) { bitten = true; break; }
        }
        if (bitten) {
          s.tail.length = Math.max(0, s.tail.length - 5);
          s.combo = 0;
          s.comboTimer = 0;
          s.mult = 1;
          s.shake = 8;
          e.biteCooldown = 4;
          e.x = this.rng.chance(0.5) ? -30 : FIELD.width + 30;
          e.y = this.rng.range(80, FIELD.height - 40);
          this.burst(p.x, p.y, '#b06bff', 14, 200, 0.7);
          this.fx.push('bite');
          continue;
        }
      }
      // ...unless the tail sweeps it first.
      let killed = false;
      for (let t = 0; t < Math.max(0, s.tail.length - 12); t += 2) {
        const seg = s.tail[t];
        if (dist2(e.x, e.y, seg.x, seg.y) < (24 + TAIL_SMASH_REACH) * (24 + TAIL_SMASH_REACH)) { killed = true; break; }
      }
      if (killed) {
        s.eaters.splice(i, 1);
        this.registerEat();
        this.addScore(SCORES.eater, e.x, e.y, ' EATER');
        this.burst(e.x, e.y, '#b06bff', 26, 280, 0.9);
        this.fx.push('smash');
      }
    }
    if (s.eaterTimer <= 0 && s.eaters.length < eaterTarget(s.wave)) {
      this.spawnEater();
      s.eaterTimer = 14;
    }

    return 0;
  }
}
