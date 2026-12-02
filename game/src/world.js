// NOVA SALVAGE — the world. All rules live here and nowhere else: the ship,
// bullets, rocks that split, salvage pods that chain a combo, waves that
// escalate, lives, and the score. Rendering only reads this state; input only
// feeds it a control each step, so the same world can be driven by a player,
// by the screenshot autopilot, or by a test.
import { BULLET, COLORS, FIELD, PARTICLES, PLAYER, POD, ROCK, WAVES } from './config.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_SHOT = 'shot';
export const EVENT_ROCK = 'rock';
export const EVENT_POD = 'pod';
export const EVENT_HIT = 'hit';
export const EVENT_WAVE = 'wave';
export const EVENT_OVER = 'over';

/** A fresh, empty play state: score, lives, wave, combo and entity lists. */
export function freshState() {
  return {
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    lives: PLAYER.startLives,
    wave: 1,
    combo: 0,
    comboTimeLeft: 0,
    podTimer: 5,
    time: 0,
    shake: 0,
    flash: 0,
    wavePause: 0,
    player: {
      x: FIELD.width / 2,
      y: FIELD.height / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: PLAYER.radius,
      cooldown: 0,
      invulnerable: 0,
      alive: true,
    },
    bullets: [],
    rocks: [],
    pods: [],
    particles: [],
    floaters: [],
  };
}

export class World {
  constructor(seed = 20261201) {
    this.seed = seed;
    this.random = makeRandom(seed);
    this.state = freshState();
    this.loadBest();
    this.buildStarfield();
    this.startWave();
  }

  loadBest() {
    try {
      const saved = window.localStorage.getItem('nova-salvage-best');
      if (saved !== null) this.state.best = Math.max(0, parseInt(saved, 10) || 0);
    } catch {
      this.state.best = 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem('nova-salvage-best', String(this.state.best));
    } catch {
      // Storage may be blocked (private mode, hosted sandbox): the best score
      // is a nicety, never a reason to break the game.
    }
  }

  /** Three parallax star layers, fixed for the world's seed. */
  buildStarfield() {
    this.stars = [];
    for (let layer = 0; layer < 3; layer += 1) {
      const count = 46 - layer * 12;
      for (let i = 0; i < count; i += 1) {
        this.stars.push({
          x: this.random.range(0, FIELD.width),
          y: this.random.range(0, FIELD.height),
          size: 0.6 + layer * 0.6,
          layer,
          twinkle: this.random.range(0, Math.PI * 2),
        });
      }
    }
  }

  reset() {
    const best = this.state.best;
    this.random = makeRandom(this.seed);
    this.state = freshState();
    this.state.best = best;
    this.buildStarfield();
    this.startWave();
  }

  /** Wrap a position around the field edges (torus space). */
  wrap(body) {
    if (body.x < -body.radius) body.x += FIELD.width + body.radius * 2;
    else if (body.x > FIELD.width + body.radius) body.x -= FIELD.width + body.radius * 2;
    if (body.y < -body.radius) body.y += FIELD.height + body.radius * 2;
    else if (body.y > FIELD.height + body.radius) body.y -= FIELD.height + body.radius * 2;
  }

  spawnRock(sizeIndex, x, y) {
    const size = ROCK.sizes[sizeIndex];
    const speed = size.speed + Math.min(WAVES.maxSpeedBonus, (this.state.wave - 1) * WAVES.speedPerWave);
    const angle = this.random.angle();
    const verts = [];
    for (let i = 0; i < size.sides; i += 1) {
      verts.push(this.random.range(0.72, 1.18));
    }
    this.state.rocks.push({
      x,
      y,
      vx: Math.cos(angle) * this.random.range(0.6, 1) * speed,
      vy: Math.sin(angle) * this.random.range(0.6, 1) * speed,
      radius: size.radius,
      sizeIndex,
      angle: this.random.angle(),
      spin: this.random.range(-ROCK.spinMax, ROCK.spinMax),
      verts,
    });
  }

  /** Rocks enter from a random edge, never on top of the ship. */
  spawnWaveRocks() {
    const count = WAVES.baseRocks + (this.state.wave - 1) * WAVES.rocksPerWave;
    const player = this.state.player;
    for (let i = 0; i < count; i += 1) {
      let x = 0;
      let y = 0;
      let tries = 0;
      do {
        const edge = this.random.int(0, 3);
        if (edge === 0) { x = this.random.range(0, FIELD.width); y = -50; }
        else if (edge === 1) { x = FIELD.width + 50; y = this.random.range(0, FIELD.height); }
        else if (edge === 2) { x = this.random.range(0, FIELD.width); y = FIELD.height + 50; }
        else { x = -50; y = this.random.range(0, FIELD.height); }
        tries += 1;
      } while (tries < 8 && Math.hypot(x - player.x, y - player.y) < 220);
      this.spawnRock(0, x, y);
    }
  }

  spawnPod() {
    const player = this.state.player;
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = this.random.range(60, FIELD.width - 60);
      y = this.random.range(60, FIELD.height - 60);
      tries += 1;
    } while (tries < 8 && Math.hypot(x - player.x, y - player.y) < 120);
    const angle = this.random.angle();
    this.state.pods.push({
      x,
      y,
      vx: Math.cos(angle) * POD.drift,
      vy: Math.sin(angle) * POD.drift,
      radius: POD.radius,
      life: 18,
      pulse: this.random.range(0, Math.PI * 2),
    });
  }

  startWave() {
    this.state.wavePause = 0;
    this.spawnWaveRocks();
    for (let i = 0; i < WAVES.podsPerWave; i += 1) this.spawnPod();
  }

  addFloater(x, y, text, color) {
    this.state.floaters.push({ x, y, text, color, life: 1 });
  }

  burst(x, y, color, count, speed) {
    const list = this.state.particles;
    for (let i = 0; i < count; i += 1) {
      if (list.length >= PARTICLES.max) return;
      const angle = this.random.angle();
      const v = this.random.range(speed * 0.3, speed);
      list.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        radius: this.random.range(1, 3.4),
        color,
        life: this.random.range(0.4, PARTICLES.sparkLife),
        maxLife: PARTICLES.sparkLife,
      });
    }
  }

  addScore(points, x, y, label) {
    this.state.score += points;
    if (this.state.score > this.state.best) this.state.best = this.state.score;
    this.addFloater(x, y, label || `+${points}`, '#ffffff');
  }

  /** A bullet hit a rock: score it, split it, or shatter it. Returns events. */
  breakRock(rock) {
    const events = [];
    const size = ROCK.sizes[rock.sizeIndex];
    this.addScore(size.score, rock.x, rock.y);
    this.burst(rock.x, rock.y, rock.sizeIndex === 0 ? COLORS.rockHot : COLORS.rock, rock.sizeIndex === 0 ? 18 : 12, 220);
    events.push(EVENT_ROCK);
    if (rock.sizeIndex < ROCK.sizes.length - 1) {
      for (let i = 0; i < 2; i += 1) {
        const child = {
          x: rock.x + this.random.range(-8, 8),
          y: rock.y + this.random.range(-8, 8),
          vx: rock.vx + this.random.range(-70, 70),
          vy: rock.vy + this.random.range(-70, 70),
          radius: ROCK.sizes[rock.sizeIndex + 1].radius,
          sizeIndex: rock.sizeIndex + 1,
          angle: this.random.angle(),
          spin: this.random.range(-ROCK.spinMax, ROCK.spinMax),
          verts: [],
        };
        for (let v = 0; v < ROCK.sizes[rock.sizeIndex + 1].sides; v += 1) {
          child.verts.push(this.random.range(0.72, 1.18));
        }
        this.state.rocks.push(child);
      }
    }
    return events;
  }

  /** The ship was hit: lose a life, clear the near field, brief mercy time. */
  damagePlayer() {
    const state = this.state;
    const player = state.player;
    state.lives -= 1;
    state.combo = 0;
    state.comboTimeLeft = 0;
    state.shake = 14;
    state.flash = 0.5;
    this.burst(player.x, player.y, COLORS.ship, 30, 320);
    this.burst(player.x, player.y, COLORS.danger, 16, 200);
    // The blast shoves nearby rocks away so the respawn is survivable.
    for (const rock of state.rocks) {
      const dx = rock.x - player.x;
      const dy = rock.y - player.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 190) {
        const push = (190 - dist) * 2.4;
        rock.vx += (dx / dist) * push;
        rock.vy += (dy / dist) * push;
      }
    }
    player.x = FIELD.width / 2;
    player.y = FIELD.height / 2;
    player.vx = 0;
    player.vy = 0;
    player.invulnerable = PLAYER.invulnerableSeconds;
    if (state.lives <= 0) {
      state.screen = SCREEN_OVER;
      this.saveBest();
      return [EVENT_HIT, EVENT_OVER];
    }
    return [EVENT_HIT];
  }

  fireBullet() {
    const player = this.state.player;
    const noseX = player.x + Math.cos(player.angle) * (player.radius + 6);
    const noseY = player.y + Math.sin(player.angle) * (player.radius + 6);
    this.state.bullets.push({
      x: noseX,
      y: noseY,
      vx: Math.cos(player.angle) * PLAYER.bulletSpeed + player.vx * 0.4,
      vy: Math.sin(player.angle) * PLAYER.bulletSpeed + player.vy * 0.4,
      radius: BULLET.radius,
      life: BULLET.life,
    });
    player.cooldown = PLAYER.fireCooldown;
    return [EVENT_SHOT];
  }

  /**
   * One fixed step. `control` is { thrustX, thrustY (-1..1), aimX, aimY
   * (a point in field space), firing }. Returns the events of this step.
   */
  step(dt, control) {
    const state = this.state;
    const events = [];
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.4);
    if (state.comboTimeLeft > 0) {
      state.comboTimeLeft -= dt;
      if (state.comboTimeLeft <= 0) state.combo = 0;
    }

    // Title screen: the field drifts behind the title; nothing can die.
    if (state.screen === SCREEN_TITLE) {
      this.driftField(dt);
      return events;
    }
    if (state.screen === SCREEN_OVER) {
      this.driftField(dt);
      this.updateParticles(dt);
      this.updateFloaters(dt);
      return events;
    }

    const player = state.player;
    if (state.wavePause > 0) {
      state.wavePause -= dt;
      if (state.wavePause <= 0) {
        state.wave += 1;
        this.startWave();
        events.push(EVENT_WAVE);
      }
      this.driftField(dt);
      this.updateParticles(dt);
      this.updateFloaters(dt);
      return events;
    }

    // --- ship ---
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.cooldown > 0) player.cooldown -= dt;
    player.vx += control.thrustX * PLAYER.thrust * dt;
    player.vy += control.thrustY * PLAYER.thrust * dt;
    const drag = Math.pow(PLAYER.drag, dt * 60);
    player.vx *= drag;
    player.vy *= drag;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    this.wrap(player);
    // Aim: toward the pointer when one is given, else keep the last angle.
    if (control.aimX !== null && control.aimY !== null) {
      const dx = control.aimX - player.x;
      const dy = control.aimY - player.y;
      if (Math.hypot(dx, dy) > 12) player.angle = Math.atan2(dy, dx);
    }
    if (control.firing && player.cooldown <= 0) events.push(...this.fireBullet());

    // --- bullets ---
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = state.bullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.life <= 0 || bullet.x < -20 || bullet.x > FIELD.width + 20 ||
          bullet.y < -20 || bullet.y > FIELD.height + 20) {
        state.bullets.splice(i, 1);
      }
    }

    this.driftField(dt);

    // --- bullet vs rock ---
    for (let b = state.bullets.length - 1; b >= 0; b -= 1) {
      const bullet = state.bullets[b];
      let hit = false;
      for (let r = state.rocks.length - 1; r >= 0; r -= 1) {
        const rock = state.rocks[r];
        const dist = Math.hypot(bullet.x - rock.x, bullet.y - rock.y);
        if (dist < bullet.radius + rock.radius) {
          state.bullets.splice(b, 1);
          state.rocks.splice(r, 1);
          events.push(...this.breakRock(rock));
          hit = true;
          break;
        }
      }
      if (hit) continue;
    }

    // --- rock vs ship ---
    if (player.invulnerable <= 0) {
      for (const rock of state.rocks) {
        const dist = Math.hypot(rock.x - player.x, rock.y - player.y);
        if (dist < rock.radius + player.radius * 0.8) {
          events.push(...this.damagePlayer());
          break;
        }
      }
    }

    // --- pods: a slow drip keeps the combo chase alive all wave ---
    state.podTimer -= dt;
    if (state.podTimer <= 0) {
      state.podTimer = 6;
      if (state.pods.length < 3) this.spawnPod();
    }

    // --- pods: collect, chain the combo, drift and expire ---
    for (let i = state.pods.length - 1; i >= 0; i -= 1) {
      const pod = state.pods[i];
      pod.life -= dt;
      pod.pulse += dt * 5;
      if (pod.life <= 0) {
        state.pods.splice(i, 1);
        continue;
      }
      const dist = Math.hypot(pod.x - player.x, pod.y - player.y);
      if (dist < pod.radius + player.radius + 4) {
        state.combo = Math.min(POD.maxCombo, state.combo + 1);
        state.comboTimeLeft = POD.comboWindow;
        const points = POD.baseScore * state.combo;
        this.addScore(points, pod.x, pod.y - 14, `+${points} x${state.combo}`);
        this.burst(pod.x, pod.y, COLORS.pod, 14, 160);
        state.pods.splice(i, 1);
        events.push(EVENT_POD);
      }
    }

    // --- wave cleared: bonus, breather, next wave ---
    if (state.rocks.length === 0 && state.screen === SCREEN_PLAY) {
      const bonus = 100 * state.wave;
      this.addScore(bonus, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${bonus}`);
      state.wavePause = 2.2;
    }

    this.updateParticles(dt);
    this.updateFloaters(dt);
    return events;
  }

  /** Rocks, pods and stars drift; the title and game-over screens reuse it. */
  driftField(dt) {
    const state = this.state;
    for (const rock of state.rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      this.wrap(rock);
    }
    for (const pod of state.pods) {
      pod.x += pod.vx * dt;
      pod.y += pod.vy * dt;
      this.wrap(pod);
    }
  }

  updateParticles(dt) {
    const list = this.state.particles;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= dt;
      if (p.life <= 0) list.splice(i, 1);
    }
  }

  updateFloaters(dt) {
    const list = this.state.floaters;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const f = list[i];
      f.y -= 34 * dt;
      f.life -= dt * 0.9;
      if (f.life <= 0) list.splice(i, 1);
    }
  }
}
