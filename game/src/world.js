// The match: two fighters, projectiles, particles, rounds and the clock.
// Pure logic — no DOM, no canvas — so the headless test imports this file
// and plays whole matches in Node.
//
// Phases: intro (fighters walk in, "ROUND 1") -> fight -> roundEnd
// ("K.O." / "TIME") -> next round or matchEnd ("ASH WINS").
// The world emits events the renderer and the sound layer consume:
// roundStart, hit, block, special, projectile, ko, timeUp, matchEnd, stun.
import {
  COMBO_WINDOW, FIGHTERS, FLOOR_Y, HITSTOP_HEAVY, HITSTOP_LIGHT, HITSTOP_SPECIAL,
  MAX_HEALTH, MAX_METER, ROUNDS_TO_WIN, ROUND_TIME, SPECIAL_COST, STEP, VIEW_W,
} from './config.js';
import {
  applyHit, attackBox, bodyBox, createFighter, isAttacking,
  startAttack, startDash, startJump, STATE, stepFighter,
} from './fighter.js';
import { createRandom } from './random.js';

export const PHASE = {
  INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd',
};

const INTRO_FRAMES = 100;
const ROUND_END_FRAMES = 150;

export function createWorld(seed, fighterIdA, fighterIdB, stageIndex) {
  const rng = createRandom(seed);
  return {
    rng,
    seed,
    stageIndex,
    phase: PHASE.INTRO,
    phaseFrame: 0,
    timeLeft: ROUND_TIME,
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    round: 1,
    winner: null,
    matchWinner: null,
    endReason: null,
    events: [],
    fighters: [
      createFighter(FIGHTERS[fighterIdA], 380, 1),
      createFighter(FIGHTERS[fighterIdB], VIEW_W - 380, -1),
    ],
    projectiles: [],
    particles: [],
    popups: [],
  };
}

function addParticles(world, x, y, count, color, speed, life, gravity) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - speed * 0.3,
      life: world.rng.range(life * 0.5, life),
      maxLife: life,
      size: world.rng.range(2, 6),
      color,
      gravity: gravity ?? 900,
    });
  }
}

function spawnProjectile(world, owner) {
  const move = owner.def.special;
  const p = {
    owner,
    x: owner.x + owner.facing * (owner.def.width / 2 + 12),
    y: owner.y - owner.def.height * 0.62,
    vx: owner.facing * move.projectileSpeed,
    size: move.projectileSize,
    damage: move.damage,
    knock: move.knock,
    stun: move.stun,
    life: 1.6,
    color: owner.def.colors.accent,
    glow: owner.def.colors.glow,
  };
  world.projectiles.push(p);
  world.events.push({ type: 'projectile', fighter: owner });
}

function resolveAttack(world, attacker, victim) {
  if (attacker.attackHasHit) return;
  const box = attackBox(attacker);
  if (!box) return;
  if (!boxesOverlap(box, bodyBox(victim))) return;
  attacker.attackHasHit = true;
  const move = attacker.def[attacker.state];
  const result = applyHit(victim, attacker, move, false);
  attacker.combo += 1;
  attacker.comboTimer = COMBO_WINDOW;
  world.hitstop = attacker.state === STATE.HEAVY ? HITSTOP_HEAVY : HITSTOP_LIGHT;
  world.shake = Math.max(world.shake, attacker.state === STATE.HEAVY ? 9 : 5);
  const cx = victim.x - victim.facing * 30;
  const cy = victim.y - victim.def.height * 0.6;
  addParticles(world, cx, cy, result.blocked ? 6 : 16, result.blocked ? '#9fe8ff' : '#ffe066', 420, 0.45);
  if (!result.blocked) addParticles(world, cx, cy, 6, attacker.def.colors.accent, 300, 0.35);
  world.popups.push({ x: cx, y: cy - 40, text: String(result.damage), life: 0.6, maxLife: 0.6, color: result.blocked ? '#9fe8ff' : '#ffffff' });
  world.events.push({ type: result.blocked ? 'block' : 'hit', fighter: attacker, victim, damage: result.damage, blocked: result.blocked });
  if (result.stun) world.events.push({ type: 'stun', fighter: victim });
  if (result.ko) endRound(world, attacker, 'KO');
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function endRound(world, winner, reason) {
  if (world.phase !== PHASE.FIGHT) return;
  world.phase = PHASE.ROUND_END;
  world.phaseFrame = 0;
  world.winner = winner;
  world.endReason = reason;
  winner.roundsWon += 1;
  winner.state = STATE.WIN;
  winner.stateFrame = 0;
  const loser = world.fighters.find((f) => f !== winner);
  if (reason === 'KO' && loser.state !== STATE.KO) {
    loser.state = STATE.KO;
    loser.stateFrame = 0;
  }
  world.slowmo = 40;
  world.events.push({ type: reason === 'KO' ? 'ko' : 'timeUp', fighter: winner });
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    world.matchWinner = winner;
  }
}

function startRound(world) {
  world.round += 1;
  world.timeLeft = ROUND_TIME;
  world.phase = PHASE.INTRO;
  world.phaseFrame = 0;
  world.winner = null;
  world.endReason = null;
  world.projectiles = [];
  world.particles = [];
  world.popups = [];
  world.hitstop = 0;
  world.shake = 0;
  world.slowmo = 0;
  const [a, b] = world.fighters;
  a.x = 380; a.y = FLOOR_Y; a.vx = 0; a.vy = 0; a.facing = 1;
  b.x = VIEW_W - 380; b.y = FLOOR_Y; b.vx = 0; b.vy = 0; b.facing = -1;
  for (const f of world.fighters) {
    f.health = MAX_HEALTH;
    f.meter = Math.min(f.meter, MAX_METER);
    f.stun = 0;
    f.state = STATE.IDLE;
    f.stateFrame = 0;
    f.blocking = false;
    f.onGround = true;
    f.combo = 0;
    f.comboTimer = 0;
  }
}

/** Resolve one fixed step. `inputs` is [inputA, inputB] with the shape
 *  stepFighter expects; `ai` optionally overrides a fighter's input. */
export function stepWorld(world, inputs) {
  world.events = [];
  const [a, b] = world.fighters;

  if (world.phase === PHASE.INTRO) {
    world.phaseFrame += 1;
    if (world.phaseFrame === 1) world.events.push({ type: 'roundStart', round: world.round });
    if (world.phaseFrame >= INTRO_FRAMES) {
      world.phase = PHASE.FIGHT;
      world.phaseFrame = 0;
      world.events.push({ type: 'fight' });
    }
    stepParticles(world);
    return world.events;
  }

  if (world.phase === PHASE.ROUND_END) {
    world.phaseFrame += 1;
    if (world.slowmo > 0) world.slowmo -= 1;
    for (const f of world.fighters) stepFighter(f, {}, STEP, 0);
    stepParticles(world);
    if (world.phaseFrame >= ROUND_END_FRAMES) {
      if (world.matchWinner) {
        world.phase = PHASE.MATCH_END;
        world.phaseFrame = 0;
        world.events.push({ type: 'matchEnd', fighter: world.matchWinner });
      } else {
        startRound(world);
      }
    }
    return world.events;
  }

  if (world.phase === PHASE.MATCH_END) {
    world.phaseFrame += 1;
    for (const f of world.fighters) stepFighter(f, {}, STEP, 0);
    stepParticles(world);
    return world.events;
  }

  // --- FIGHT phase ---
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    stepParticles(world, true);
    return world.events;
  }
  const slow = world.slowmo > 0;
  if (slow) world.slowmo -= 1;
  const dt = slow ? STEP * 0.35 : STEP;

  // Face each other (unless knocked out).
  for (const f of world.fighters) {
    if (f.state !== STATE.KO) {
      const other = f === a ? b : a;
      f.facing = other.x >= f.x ? 1 : -1;
    }
  }

  // Read attacks before stepping so a pressed button lands this frame.
  const acts = [inputs[0] ?? {}, inputs[1] ?? {}];
  for (let i = 0; i < 2; i += 1) {
    const f = world.fighters[i];
    const input = acts[i];
    if (f.state === STATE.KO || f.state === STATE.STUNNED) continue;
    if (input.jump) startJump(f);
    else if (input.dash) startDash(f);
    else if (input.light) startAttack(f, 'light');
    else if (input.heavy) startAttack(f, 'heavy');
    else if (input.special) {
      if (startAttack(f, 'special')) world.events.push({ type: 'special', fighter: f });
    }
  }

  // Body push-apart: fighters never overlap.
  const overlap = (a.def.width / 2 + b.def.width / 2 + 6) - Math.abs(a.x - b.x);
  let pushA = 0;
  let pushB = 0;
  if (overlap > 0 && a.onGround && b.onGround && a.state !== STATE.KO && b.state !== STATE.KO) {
    const dir = a.x <= b.x ? -1 : 1;
    pushA = dir * overlap * 6;
    pushB = -dir * overlap * 6;
  }

  stepFighter(a, acts[0], dt, pushA);
  stepFighter(b, acts[1], dt, pushB);

  // Specials spawn their projectile at the first active frame.
  for (const f of world.fighters) {
    if (f.state === STATE.SPECIAL && !f.projectileSpawned && f.stateFrame >= f.def.special.startup) {
      f.projectileSpawned = true;
      spawnProjectile(world, f);
    }
  }

  // Melee hits.
  if (isAttacking(a)) resolveAttack(world, a, b);
  if (isAttacking(b)) resolveAttack(world, b, a);

  // Projectiles: move, trail, hit the opponent, die on the floor edge.
  for (const p of world.projectiles) {
    p.x += p.vx * dt;
    p.life -= dt;
    if (world.rng.next() < 0.6) {
      world.particles.push({
        x: p.x, y: p.y + world.rng.range(-8, 8), vx: -p.vx * 0.08, vy: world.rng.range(-30, 30),
        life: 0.3, maxLife: 0.3, size: world.rng.range(2, 4), color: p.glow, gravity: 0,
      });
    }
    const victim = p.owner === a ? b : a;
    const box = { x: p.x - p.size / 2, y: p.y - p.size / 2, w: p.size, h: p.size };
    if (victim.state !== STATE.KO && boxesOverlap(box, bodyBox(victim))) {
      const result = applyHit(victim, p.owner, p.owner.def.special, true);
      p.owner.combo += 1;
      p.owner.comboTimer = COMBO_WINDOW;
      world.hitstop = HITSTOP_SPECIAL;
      world.shake = Math.max(world.shake, 8);
      addParticles(world, p.x, p.y, 18, p.glow, 460, 0.5);
      world.popups.push({ x: p.x, y: p.y - 40, text: String(result.damage), life: 0.6, maxLife: 0.6, color: result.blocked ? '#9fe8ff' : '#ffffff' });
      world.events.push({ type: result.blocked ? 'block' : 'hit', fighter: p.owner, victim, damage: result.damage, blocked: result.blocked });
      if (result.ko) endRound(world, p.owner, 'KO');
      p.life = 0;
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > -60 && p.x < VIEW_W + 60);

  // Clock.
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    const winner = a.health === b.health ? null : (a.health > b.health ? a : b);
    if (winner) endRound(world, winner, 'TIME');
    else {
      // A drawn round: nobody takes it, replay the round.
      world.phase = PHASE.ROUND_END;
      world.phaseFrame = 0;
      world.endReason = 'DRAW';
      world.events.push({ type: 'timeUp', fighter: null });
    }
  }

  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.7);
  stepParticles(world);
  return world.events;
}

function stepParticles(world, frozen = false) {
  for (const p of world.particles) {
    if (!frozen) {
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.vy += p.gravity * STEP;
      p.life -= STEP;
    }
  }
  world.particles = world.particles.filter((p) => p.life > 0 && p.y < 760);
  for (const popup of world.popups) {
    popup.life -= STEP;
    popup.y -= 42 * STEP;
  }
  world.popups = world.popups.filter((p) => p.life > 0);
}

// --- Simple AI: approach, poke in range, block sometimes, jump over
// projectiles, spend meter on specials. Good enough for a training
// opponent and for the attract/demo mode. -------------------------------
export function aiInput(world, me, rng) {
  const other = world.fighters.find((f) => f !== me);
  const dist = Math.abs(other.x - me.x);
  const dir = other.x > me.x ? 1 : -1;
  const input = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, dash: false };
  if (me.state === STATE.KO || me.state === STATE.STUNNED || me.state === STATE.HIT) return input;

  // Jump over an incoming projectile.
  for (const p of world.projectiles) {
    if (p.owner !== me && Math.abs(p.x - me.x) < 190 && Math.sign(p.vx) === Math.sign(me.x - p.x)) {
      if (rng.next() < 0.5) input.jump = true;
      else input.block = true;
      return input;
    }
  }
  // Block a telegraphed heavy.
  if ((other.state === STATE.HEAVY || other.state === STATE.SPECIAL) && other.stateFrame < other.def[other.state].startup && dist < 200 && rng.next() < 0.45) {
    input.block = true;
    return input;
  }
  if (dist > me.def.heavy.range + 10) {
    input.right = dir === 1;
    input.left = dir === -1;
    if (dist > 340 && rng.next() < 0.02) input.dash = true;
    if (me.meter >= SPECIAL_COST && dist > 260 && rng.next() < 0.06) input.special = true;
  } else if (dist > me.def.light.range - 6) {
    if (rng.next() < 0.5) input.light = true;
    else { input.right = dir === 1; input.left = dir === -1; }
  } else {
    const roll = rng.next();
    if (roll < 0.4) input.light = true;
    else if (roll < 0.55) input.heavy = true;
    else if (roll < 0.62 && me.meter >= SPECIAL_COST) input.special = true;
    else if (roll < 0.7) input.block = true;
    else if (roll < 0.78) input.jump = true;
  }
  return input;
}
