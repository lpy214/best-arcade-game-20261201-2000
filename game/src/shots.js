// NOVA SALVAGE — screenshot scenes behind ?shot=title|play|combo|over.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (flee the nearest rock,
// chase the nearest pod, shoot the nearest rock), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { FIELD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 6;
const PLAY_SECONDS = 14;
const COMBO_SECONDS = 55;
const OVER_LIMIT_SECONDS = 600;

/** Steer the ship: flee close rocks, chase the nearest pod, else hunt rocks. */
function autopilot(world, cautious, podHungry) {
  const state = world.state;
  const player = state.player;
  const dangerR = cautious ? 190 : 130;

  let tx = FIELD.width / 2;
  let ty = FIELD.height / 2;
  let nearestPod = null;
  let nearestPodDist = Infinity;
  for (const pod of state.pods) {
    const d = Math.hypot(pod.x - player.x, pod.y - player.y);
    if (d < nearestPodDist) {
      nearestPodDist = d;
      nearestPod = pod;
    }
  }
  if (nearestPod) {
    tx = nearestPod.x;
    ty = nearestPod.y;
  }

  // Repulsion from every rock inside the danger radius. While a combo chain
  // is running and pods are the target, the pilot takes tighter lines so the
  // next pod is reached before the chain drains.
  let rx = 0;
  let ry = 0;
  const fleeR = podHungry && state.combo > 0 ? 70 : dangerR;
  for (const rock of state.rocks) {
    const dx = player.x - rock.x;
    const dy = player.y - rock.y;
    const d = Math.hypot(dx, dy);
    if (d < fleeR && d > 1) {
      const push = (fleeR - d) / fleeR;
      rx += (dx / d) * push * 2.2;
      ry += (dy / d) * push * 2.2;
    }
  }

  let dx = tx - player.x + rx * 60;
  let dy = ty - player.y + ry * 60;
  const len = Math.hypot(dx, dy) || 1;
  const thrustX = Math.max(-1, Math.min(1, dx / len));
  const thrustY = Math.max(-1, Math.min(1, dy / len));

  // Aim at the nearest rock and fire while one is in range.
  let aimX = null;
  let aimY = null;
  let firing = false;
  let nearestRock = null;
  let nearestRockDist = Infinity;
  for (const rock of state.rocks) {
    const d = Math.hypot(rock.x - player.x, rock.y - player.y);
    if (d < nearestRockDist) {
      nearestRockDist = d;
      nearestRock = rock;
    }
  }
  if (nearestRock && nearestRockDist < 520) {
    aimX = nearestRock.x;
    aimY = nearestRock.y;
    firing = true;
  }
  return { thrustX, thrustY, aimX, aimY, firing };
}

/** A pilot that does nothing: the ship sits still while the rocks close in. */
function recklessPilot() {
  return { thrustX: 0, thrustY: 0, aimX: null, aimY: null, firing: false };
}

/** Run the world forward `seconds` under the autopilot. Returns true if over. */
function simulate(world, seconds, cautious) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world, cautious));
    if (events.indexOf(SCREEN_OVER) !== -1 || world.state.screen === SCREEN_OVER) return true;
    if (world.state.screen !== SCREEN_PLAY) return true;
  }
  return world.state.screen === SCREEN_OVER;
}

/** Run the world forward `seconds` while the ship sits still. True if over. */
function simulateReckless(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, recklessPilot());
    if (world.state.screen === SCREEN_OVER) return true;
  }
  return world.state.screen === SCREEN_OVER;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Names: title, play, combo (a later wave with a chain running), over.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'combo' && name !== 'over') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, { thrustX: 0, thrustY: 0, aimX: null, aimY: null, firing: false });
    }
    return { screen: SCREEN_TITLE };
  }

  // Play starts from the title: launch straight into the action.
  world.state.screen = SCREEN_PLAY;
  if (name === 'play') {
    simulate(world, PLAY_SECONDS, false);
    return { screen: world.state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }

  if (name === 'combo') {
    // Chase a frame with a combo chain running on a later wave; retry more
    // cautiously if the pilot dies before it gets there.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (attempt > 0) {
        world.reset();
        world.state.screen = SCREEN_PLAY;
      }
      const steps = Math.floor(COMBO_SECONDS / STEP);
      for (let i = 0; i < steps; i += 1) {
        world.step(STEP, autopilot(world, attempt > 0, true));
        if (world.state.screen === SCREEN_OVER) break;
        if (world.state.combo >= 2 && world.state.wave >= 2) {
          return { screen: SCREEN_PLAY };
        }
      }
      if (world.state.screen === SCREEN_PLAY && world.state.combo >= 1) {
        return { screen: SCREEN_PLAY };
      }
    }
    return { screen: world.state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }

  // Over: the ship sits still while the rocks close in, so the frame is a
  // real game over with a real final score, never a staged one.
  simulateReckless(world, OVER_LIMIT_SECONDS);
  return { screen: world.state.screen };
}
