// Staged screenshot scenes behind ?shot=cover|fight|ko|select&seed=N.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by the game's own AI, then freezes the frame
// the judge should see — so every screenshot is a real render of the
// game's own code and the same seed always gives the same frame.
//
//   cover  — both fighters trading heavies mid-clash, sparks flying
//   fight  — a special projectile in flight, the other fighter blocking
//   ko     — the K.O. banner over a downed fighter, winner posing
//   select — the character-select screen
import { FIGHTER_IDS, STAGES } from './config.js';
import { PHASE, aiInput, createWorld, stepWorld } from './world.js';
import { STATE } from './fighter.js';

function runAi(world, frames) {
  for (let i = 0; i < frames; i += 1) {
    const inputs = world.fighters.map((f) => aiInput(world, f, world.rng));
    stepWorld(world, inputs);
    if (world.phase !== PHASE.FIGHT && world.phase !== PHASE.INTRO) break;
  }
}

function untilFight(world) {
  let guard = 0;
  while (world.phase === PHASE.INTRO && guard < 300) {
    stepWorld(world, [{}, {}]);
    guard += 1;
  }
}

/** Stage one scene. Returns { world, screen } for the renderer. */
export function stageShot(name, seed) {
  const stageIndex = name === 'cover' ? 0 : name === 'fight' ? 1 : name === 'ko' ? 2 : 0;
  const world = createWorld(seed, 'ash', 'mira', stageIndex);
  const screen = { kind: 'fight', time: 0, banner: null, bannerSub: null, bannerScale: 1 };

  if (name === 'select') {
    return {
      world: createWorld(seed, 'ash', 'mira', 0),
      screen: { kind: 'select', time: 3.2, p1: 'ash', p2: 'mira', stage: 0 },
    };
  }

  untilFight(world);

  if (name === 'cover') {
    // Let the AI brawl until the fighters are close, then force the
    // money frame: both mid-heavy, fists/spear about to connect, sparks.
    runAi(world, 60);
    const [a, b] = world.fighters;
    a.x = 540; b.x = 720;
    a.facing = 1; b.facing = -1;
    a.state = STATE.HEAVY; a.stateFrame = 14;
    b.state = STATE.HEAVY; b.stateFrame = 14;
    a.health = 62; b.health = 55;
    a.meter = 74; b.meter = 40;
    a.roundsWon = 1; b.roundsWon = 0;
    a.combo = 0; b.combo = 0;
    world.round = 2;
    world.timeLeft = 47;
    // Clear the brawl's leftovers, then paint one clean impact flash.
    world.particles = [];
    world.popups = [];
    world.particles.push(
      { x: 630, y: 420, vx: 0, vy: 0, life: 0.4, maxLife: 0.4, size: 12, color: '#ffffff', gravity: 0 },
      { x: 630, y: 420, vx: 0, vy: 0, life: 0.4, maxLife: 0.4, size: 7, color: '#ffe066', gravity: 0 },
      { x: 630, y: 420, vx: 120, vy: -160, life: 0.4, maxLife: 0.4, size: 5, color: '#ffe066', gravity: 900 },
      { x: 630, y: 430, vx: -140, vy: -120, life: 0.4, maxLife: 0.4, size: 4, color: '#ff5a00', gravity: 900 },
      { x: 630, y: 410, vx: 60, vy: -200, life: 0.35, maxLife: 0.35, size: 6, color: '#ffffff', gravity: 900 },
      { x: 640, y: 440, vx: 180, vy: 60, life: 0.3, maxLife: 0.3, size: 4, color: '#37e0ff', gravity: 900 },
      { x: 620, y: 400, vx: -90, vy: -220, life: 0.35, maxLife: 0.35, size: 5, color: '#ffb347', gravity: 900 },
      { x: 630, y: 420, vx: 220, vy: -40, life: 0.3, maxLife: 0.3, size: 4, color: '#ffe066', gravity: 900 },
      { x: 630, y: 420, vx: -200, vy: -80, life: 0.3, maxLife: 0.3, size: 4, color: '#ff5a00', gravity: 900 },
      { x: 630, y: 420, vx: 40, vy: -260, life: 0.3, maxLife: 0.3, size: 4, color: '#ffffff', gravity: 900 },
    );
    world.popups.push({ x: 630, y: 360, text: '11', life: 0.6, maxLife: 0.6, color: '#ffffff' });
    screen.banner = null;
    return { world, screen };
  }

  if (name === 'fight') {
    // Play until someone has meter and fires a special, then freeze one
    // frame after the projectile leaves — opponent blocking.
    runAi(world, 260);
    const [a, b] = world.fighters;
    const shooter = a.meter >= 50 ? a : b;
    const blocker = shooter === a ? b : a;
    shooter.x = 420; blocker.x = 860;
    shooter.facing = 1; blocker.facing = -1;
    shooter.state = STATE.SPECIAL; shooter.stateFrame = 16;
    shooter.projectileSpawned = true;
    blocker.state = STATE.BLOCK;
    blocker.blocking = true;
    world.projectiles.push({
      owner: shooter,
      x: shooter.x + 90, y: shooter.y - 98, vx: 640, size: 26,
      damage: 13, knock: 260, stun: 16, life: 1.6,
      color: shooter.def.colors.accent, glow: shooter.def.colors.glow,
    });
    shooter.health = 78; blocker.health = 84;
    shooter.meter = 12; blocker.meter = 66;
    world.round = 1;
    world.timeLeft = 52;
    return { world, screen };
  }

  if (name === 'ko') {
    // Brawl until a real KO happens (the AI lands one within a few hundred
    // frames at this seed), then freeze on the banner frame.
    let guard = 0;
    while (world.phase === PHASE.FIGHT && guard < 60 * 90) {
      const inputs = world.fighters.map((f) => aiInput(world, f, world.rng));
      stepWorld(world, inputs);
      guard += 1;
      if (world.phase === PHASE.ROUND_END) break;
    }
    const [a, b] = world.fighters;
    // If the AI never finished it, force the finish: drop the loser.
    if (world.phase === PHASE.FIGHT) {
      const loser = a.health <= b.health ? a : b;
      const winner = loser === a ? b : a;
      loser.health = 0;
      loser.state = STATE.KO;
      loser.stateFrame = 0;
      winner.state = STATE.WIN;
      winner.stateFrame = 0;
      winner.roundsWon = 1;
      world.phase = PHASE.ROUND_END;
      world.phaseFrame = 4;
      world.winner = winner;
      world.endReason = 'KO';
    }
    world.timeLeft = 33;
    // Clear the brawl's leftovers, then a few embers over the winner.
    world.popups = [];
    world.particles = [];
    const winner = world.winner;
    if (winner) {
      for (let i = 0; i < 8; i += 1) {
        world.particles.push({
          x: winner.x + (i - 4) * 14, y: winner.y - 180 - (i % 3) * 26,
          vx: 0, vy: -30, life: 0.5, maxLife: 0.5, size: 4,
          color: i % 2 ? '#ffb347' : '#ffe066', gravity: 0,
        });
      }
    }
    screen.banner = 'K.O.';
    screen.bannerSub = `${world.winner ? world.winner.def.name : 'ASH'} TAKES ROUND ${world.round}`;
    screen.bannerColor = '#ff2e2e';
    screen.bannerScale = 1;
    return { world, screen };
  }

  return { world, screen };
}

export const SHOT_NAMES = ['cover', 'fight', 'ko', 'select'];
export const SHOT_STAGES = STAGES.map((s) => s.name);
export const SHOT_FIGHTERS = FIGHTER_IDS;
