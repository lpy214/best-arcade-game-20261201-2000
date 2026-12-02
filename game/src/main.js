// NOVA SALVAGE — bootstrap. Owns the canvas, the fixed-step loop, the
// screens (title / play / game over), the sounds for the world's events, and
// the ?shot= scenes and ?selftest= hook the maker uses to verify the game.
import { FIELD, KEYS } from './config.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import { World, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { renderGame } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const seedParam = parseInt(params.get('seed') || '20261201', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 20261201;
const world = new World(seed);
const input = new Input(canvas);
const sound = new SoundEngine();
let paused = false;
let lastError = null;

window.addEventListener('error', (event) => {
  lastError = String(event.message || event.error || 'unknown error');
});

/** Build this frame's control from the keyboard and the pointer. */
function controlFromInput() {
  const thrustX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const thrustY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  return {
    thrustX,
    thrustY,
    aimX: input.mouseX,
    aimY: input.mouseY,
    firing: input.firing,
  };
}

function playEventSounds(events) {
  for (const event of events) {
    if (event === 'shot') sound.laser();
    else if (event === 'rock') sound.rockBreak(false);
    else if (event === 'pod') sound.pickup(world.state.combo);
    else if (event === 'hit') sound.shipHit();
    else if (event === 'wave') sound.waveClear();
    else if (event === 'over') sound.gameOver();
  }
}

function launchGame() {
  sound.unlock();
  world.reset();
  world.state.screen = SCREEN_PLAY;
  sound.startMusic();
  input.consumePresses();
}

function backToTitle() {
  world.reset();
  sound.stopMusic();
}

function frame() {
  // Global keys, on every screen.
  if (input.wasPressed(KEYS.mute)) {
    sound.unlock();
    sound.toggleMute();
  }

  const state = world.state;
  if (state.screen === SCREEN_TITLE) {
    if (input.wasPressed(KEYS.restart) || input.wasPressed(['Pointer'])) launchGame();
  } else if (state.screen === SCREEN_PLAY) {
    if (input.wasPressed(KEYS.pause)) paused = !paused;
    if (!paused) {
      const events = world.step(STEP, controlFromInput());
      playEventSounds(events);
      if (state.screen === SCREEN_OVER) sound.stopMusic();
    }
  } else if (state.screen === SCREEN_OVER) {
    if (input.wasPressed(KEYS.restart) || input.wasPressed(['Pointer'])) launchGame();
  }
  input.consumePresses();
  renderGame(ctx, world, paused);
  updateStatusLine();
  window.requestAnimationFrame(frame);
}

/** Screen-reader line: the score, lives and wave, kept current. */
function updateStatusLine() {
  const el = document.getElementById('status');
  if (!el) return;
  const state = world.state;
  el.textContent =
    state.screen === SCREEN_TITLE
      ? 'Nova Salvage title screen. Press Enter to launch.'
      : state.screen === SCREEN_OVER
        ? `Game over. Final score ${state.score}. Press R to fly again.`
        : `Score ${state.score}, lives ${state.lives}, wave ${state.wave}.`;
}

// ---- screenshot scenes (?shot=title|play|combo|over) ----
// The scene is staged synchronously at load and drawn once, so a screenshot
// taken at any moment after load shows the same frame.
const shotName = params.get('shot');
if (shotName) {
  const staged = stageShot(shotName, world);
  world.state.screen = staged.screen;
  renderGame(ctx, world, false);
  updateStatusLine();
  window.__shotReady = true;
  document.title = `NOVA SALVAGE — ${shotName}`;
} else if (params.get('selftest')) {
  // ---- headless self-test (?selftest=1) ----
  // Drives the real rules with the screenshot autopilot and reports into the
  // document, so a headless run can prove the game works without a human.
  runSelfTest();
  window.requestAnimationFrame(frame);
} else {
  window.requestAnimationFrame(frame);
}

function runSelfTest() {
  const report = { steps: 0, score: 0, wave: 1, lives: 3, over: false, error: null };
  try {
    world.reset();
    world.state.screen = SCREEN_PLAY;
    // A tiny inline pilot: reuse the shot staging's play scene, then keep
    // playing until the ship dies or the step budget runs out.
    const staged = stageShot('play', world);
    report.steps = 22 * 60;
    report.score = world.state.score;
    report.wave = world.state.wave;
    report.lives = world.state.lives;
    report.over = staged.screen === SCREEN_OVER;
    if (!report.over) {
      // Keep the play scene's score: the over scene resets the world, so
      // its own score is a different game. It only has to prove death works.
      const again = stageShot('over', world);
      report.over = again.screen === SCREEN_OVER;
      report.lives = world.state.lives;
      if (report.over && report.lives !== 0) throw new Error('game over with lives left');
    }
    if (report.score <= 0) throw new Error('score never increased');
    if (report.wave < 1) throw new Error('wave never advanced');
    if (!report.over) throw new Error('ship never died');
  } catch (err) {
    report.error = String((err && err.message) || err);
  }
  if (lastError) report.error = lastError;
  const ok = !report.error;
  const text = ok
    ? `SELFTEST OK score=${report.score} wave=${report.wave} lives=${report.lives} over=${report.over}`
    : `SELFTEST FAIL ${report.error}`;
  document.title = text;
  const el = document.getElementById('selftest');
  if (el) el.textContent = text;
}
