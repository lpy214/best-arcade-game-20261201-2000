// NOVA SALVAGE — rendering. One canvas, drawn shapes only: no image files,
// no fonts from the network (system fonts). The HUD is the arcade contract:
// score across the top, lives in a corner, the wave number, and a game over
// that shows the final score.
import { COLORS, FIELD, POD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.beginPath();
  for (let i = 0; i < rock.verts.length; i += 1) {
    const a = (i / rock.verts.length) * Math.PI * 2;
    const r = rock.radius * rock.verts[i];
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = COLORS.rockDark;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COLORS.rock;
  ctx.stroke();
  // A hot crater dot so the eye reads each rock as one solid threat.
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.rockHot;
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  // Mercy-time blink: the ship flashes while it cannot be hit.
  if (player.invulnerable > 0 && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.35;
  // Engine flame, longer the faster the ship flies.
  const speed = Math.hypot(player.vx, player.vy);
  const flame = 8 + (speed / 340) * 14 + Math.sin(time * 40) * 3;
  ctx.beginPath();
  ctx.moveTo(-12, 7);
  ctx.lineTo(-12 - flame, 0);
  ctx.lineTo(-12, -7);
  ctx.closePath();
  ctx.fillStyle = '#ffb347';
  ctx.fill();
  // Hull: a dart with swept wings.
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, 11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -11);
  ctx.closePath();
  ctx.fillStyle = COLORS.ship;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.shipDark;
  ctx.stroke();
  // Cockpit.
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#eaffff';
  ctx.fill();
  ctx.restore();
}

function drawPod(ctx, pod) {
  const glow = 0.7 + Math.sin(pod.pulse) * 0.3;
  const blink = pod.life < 3 ? (Math.floor(pod.life * 5) % 2 === 0 ? 0.35 : 1) : 1;
  ctx.save();
  ctx.globalAlpha = glow * blink;
  ctx.translate(pod.x, pod.y);
  ctx.beginPath();
  ctx.arc(0, 0, pod.radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(125,255,158,0.16)';
  ctx.fill();
  ctx.rotate(pod.pulse * 0.4);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * pod.radius;
    const y = Math.sin(a) * pod.radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = COLORS.pod;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.podCore;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.podCore;
  ctx.fill();
  ctx.restore();
}

function drawLivesIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-7, 8);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-7, -8);
  ctx.closePath();
  ctx.fillStyle = COLORS.ship;
  ctx.fill();
  ctx.restore();
}

/** The arcade HUD: score top centre, lives top left, wave top right. */
function drawHud(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 24);
  ctx.fillStyle = COLORS.score;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 54);

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 20, 24);
  for (let i = 0; i < state.lives; i += 1) drawLivesIcon(ctx, 28 + i * 26, 42, 1);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD.width - 20, 24);
  ctx.fillStyle = COLORS.score;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(state.wave).padStart(2, '0'), FIELD.width - 20, 54);

  // Combo chain: a bar under the score that drains while the chain lasts.
  if (state.combo > 0) {
    const barW = 150;
    const x0 = FIELD.width / 2 - barW / 2;
    ctx.fillStyle = 'rgba(125,255,158,0.25)';
    ctx.fillRect(x0, 66, barW, 6);
    ctx.fillStyle = COLORS.pod;
    ctx.fillRect(x0, 66, barW * Math.max(0, state.comboTimeLeft / POD.comboWindow), 6);
    ctx.fillStyle = COLORS.pod;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 92);
  }
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ship;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('NOVA SALVAGE', FIELD.width / 2, 190);
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('blast the rocks · grab the salvage · chain the combo', FIELD.width / 2, 226);
  ctx.fillStyle = COLORS.score;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — fly      Mouse — aim      Click / Space — fire', FIELD.width / 2, 300);
  ctx.fillText('P — pause      M — mute      R — restart', FIELD.width / 2, 328);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = COLORS.bullet;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', FIELD.width / 2, 400);
  }
  if (state.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`BEST  ${state.best}`, FIELD.width / 2, 448);
  }
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,11,26,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 210);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 258);
  ctx.fillStyle = COLORS.score;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 330);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}  ·  BEST ${state.best}`, FIELD.width / 2, 372);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = COLORS.bullet;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', FIELD.width / 2, 436);
  }
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,11,26,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.score;
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('press P to resume', FIELD.width / 2, FIELD.height / 2 + 36);
  ctx.restore();
}

/** Draw one frame of `world` onto `ctx` (the canvas is FIELD-sized). */
export function renderGame(ctx, world, paused) {
  const state = world.state;
  ctx.save();
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = COLORS.space;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Screen shake: the whole field jolts on a hit, then settles.
  if (state.shake > 0) {
    const s = state.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }

  // Starfield with a slow drift and a twinkle.
  for (const star of world.stars) {
    const a = 0.35 + 0.3 * Math.sin(state.time * 1.5 + star.twinkle) + star.layer * 0.15;
    ctx.globalAlpha = Math.max(0.1, Math.min(1, a));
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // A faint nebula wash so the black never reads as empty.
  const nebula = ctx.createRadialGradient(720, 130, 40, 720, 130, 320);
  nebula.addColorStop(0, 'rgba(255,92,138,0.10)');
  nebula.addColorStop(1, 'rgba(255,92,138,0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const nebula2 = ctx.createRadialGradient(180, 480, 30, 180, 480, 280);
  nebula2.addColorStop(0, 'rgba(125,249,255,0.09)');
  nebula2.addColorStop(1, 'rgba(125,249,255,0)');
  ctx.fillStyle = nebula2;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  for (const pod of state.pods) drawPod(ctx, pod);
  for (const rock of state.rocks) drawRock(ctx, rock);
  for (const bullet of state.bullets) {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.bullet;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fffbe8';
    ctx.fill();
  }
  if (state.screen !== SCREEN_TITLE && state.player.alive) drawShip(ctx, state.player, state.time);

  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  if (state.screen === SCREEN_PLAY) drawHud(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
  if (paused) drawPaused(ctx);

  // Red flash on a hit: the reason for the death is never ambiguous.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,60,60,${(state.flash * 0.35).toFixed(3)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
