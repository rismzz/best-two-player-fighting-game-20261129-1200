// One fighter: position, velocity, state machine and moves. A fighter is
// pure data plus step logic — no DOM, no canvas — so the headless test can
// import it and the renderer only reads it.
//
// States: idle | walk | jump | dash | block | light | heavy | special |
// hit | stunned | ko | win. Attacks run on frame counts (60 fps): startup,
// active, recover. A hit lands once, on the first active frame whose reach
// box overlaps the opponent's body box.
import { COMBO_WINDOW, FLOOR_Y, GRAVITY, MAX_HEALTH, MAX_METER, SPECIAL_COST, STUN_MAX, VIEW_W } from './config.js';

export const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', DASH: 'dash', BLOCK: 'block',
  LIGHT: 'light', HEAVY: 'heavy', SPECIAL: 'special', HIT: 'hit',
  STUNNED: 'stunned', KO: 'ko', WIN: 'win',
};

const ATTACKABLE = new Set([STATE.IDLE, STATE.WALK, STATE.JUMP, STATE.BLOCK, STATE.DASH]);

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    state: STATE.IDLE,
    stateFrame: 0,
    health: MAX_HEALTH,
    meter: 0,
    stun: 0,
    roundsWon: 0,
    blocking: false,
    onGround: true,
    attackHasHit: false,
    projectileSpawned: false,
    combo: 0,
    comboTimer: 0,
    animTime: 0,
  };
}

/** The body box a hit must overlap: centre x, feet y, width, height. */
export function bodyBox(f) {
  const w = f.def.width;
  const h = f.state === STATE.KO ? 34 : f.def.height;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

/** The reach box of the attack currently in its active frames, or null. */
export function attackBox(f) {
  if (f.state !== STATE.LIGHT && f.state !== STATE.HEAVY) return null;
  const move = f.def[f.state];
  const frame = f.stateFrame;
  if (frame < move.startup || frame >= move.startup + move.active) return null;
  const reach = move.range;
  const x0 = f.facing === 1 ? f.x : f.x - reach;
  return { x: x0, y: f.y - f.def.height + 26, w: reach, h: 52 };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function isAttacking(f) {
  return f.state === STATE.LIGHT || f.state === STATE.HEAVY || f.state === STATE.SPECIAL;
}

export function isBusy(f) {
  return !ATTACKABLE.has(f.state) && f.state !== STATE.HIT && f.state !== STATE.STUNNED;
}

/** Start an attack if the fighter can act; returns true when it started. */
export function startAttack(f, kind) {
  if (!ATTACKABLE.has(f.state)) return false;
  if (kind === 'special') {
    if (f.meter < SPECIAL_COST) return false;
    f.meter -= SPECIAL_COST;
    f.projectileSpawned = false;
  }
  f.state = kind === 'light' ? STATE.LIGHT : kind === 'heavy' ? STATE.HEAVY : STATE.SPECIAL;
  f.stateFrame = 0;
  f.attackHasHit = false;
  f.blocking = false;
  return true;
}

export function startJump(f) {
  if (!f.onGround || !ATTACKABLE.has(f.state)) return false;
  f.vy = -f.def.jumpVel;
  f.onGround = false;
  f.state = STATE.JUMP;
  f.stateFrame = 0;
  f.blocking = false;
  return true;
}

export function startDash(f) {
  if (!f.onGround || !ATTACKABLE.has(f.state)) return false;
  f.state = STATE.DASH;
  f.stateFrame = 0;
  f.vx = f.facing * 780;
  f.blocking = false;
  return true;
}

/** Apply a landed hit. Returns the damage actually dealt (after block). */
export function applyHit(victim, attacker, move, isProjectile) {
  const blocked = victim.blocking && victim.onGround && victim.state === STATE.BLOCK;
  const chip = blocked ? 1 : 0;
  // Combo scaling: each hit in a combo deals 10% less, down to half.
  const scale = Math.max(0.5, 1 - 0.1 * attacker.combo);
  const damage = blocked ? chip : Math.max(1, Math.round(move.damage * scale));
  victim.health = Math.max(0, victim.health - damage);
  victim.meter = Math.min(MAX_METER, victim.meter + (blocked ? 4 : 8));
  attacker.meter = Math.min(MAX_METER, attacker.meter + (blocked ? 3 : 9));
  if (!blocked) {
    victim.stun = Math.min(STUN_MAX, victim.stun + move.stun);
    victim.vx = attacker.facing * move.knock * (isProjectile ? 0.6 : 1);
    if (!victim.onGround) victim.vy = -140;
  }
  if (victim.health <= 0) {
    victim.state = STATE.KO;
    victim.stateFrame = 0;
    victim.vx = attacker.facing * 160;
    return { damage, blocked, ko: true, stun: false };
  }
  if (!blocked && victim.stun >= STUN_MAX) {
    victim.state = STATE.STUNNED;
    victim.stateFrame = 0;
    victim.stun = 0;
    return { damage, blocked, ko: false, stun: true };
  }
  if (!blocked) {
    victim.state = STATE.HIT;
    victim.stateFrame = 0;
  }
  return { damage, blocked, ko: false, stun: false };
}

/** One fixed step of the fighter's own state machine. `input` is the
 *  resolved per-frame intent {left, right, jump, block, light, heavy,
 *  special, dash}; `push` is the separation force from the opponent. */
export function stepFighter(f, input, dt, push) {
  f.animTime += dt;
  if (f.state === STATE.KO || f.state === STATE.WIN) {
    f.stateFrame += 1;
    f.x += f.vx * dt;
    f.vx *= 0.9;
    f.x = Math.max(50, Math.min(VIEW_W - 50, f.x));
    return;
  }

  // Combo bookkeeping.
  if (f.comboTimer > 0) {
    f.comboTimer -= dt;
    if (f.comboTimer <= 0) f.combo = 0;
  }
  if (f.stun > 0 && f.state !== STATE.HIT && f.state !== STATE.STUNNED) {
    f.stun = Math.max(0, f.stun - 14 * dt);
  }

  const move = f.state === STATE.LIGHT || f.state === STATE.HEAVY || f.state === STATE.SPECIAL
    ? f.def[f.state] : null;

  switch (f.state) {
    case STATE.HIT: {
      f.stateFrame += 1;
      if (f.stateFrame >= 12) { f.state = STATE.IDLE; f.stateFrame = 0; }
      break;
    }
    case STATE.STUNNED: {
      f.stateFrame += 1;
      if (f.stateFrame >= 90) { f.state = STATE.IDLE; f.stateFrame = 0; }
      break;
    }
    case STATE.LIGHT:
    case STATE.HEAVY:
    case STATE.SPECIAL: {
      f.stateFrame += 1;
      const total = move.startup + move.active + move.recover;
      if (f.stateFrame >= total) { f.state = STATE.IDLE; f.stateFrame = 0; }
      break;
    }
    case STATE.DASH: {
      f.stateFrame += 1;
      f.x += f.vx * dt;
      if (f.stateFrame >= 12) { f.state = STATE.IDLE; f.stateFrame = 0; f.vx = 0; }
      break;
    }
    case STATE.JUMP: {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (input.left) f.x -= f.def.walkSpeed * 0.55 * dt;
      if (input.right) f.x += f.def.walkSpeed * 0.55 * dt;
      if (f.y >= FLOOR_Y) {
        f.y = FLOOR_Y; f.vy = 0; f.onGround = true;
        f.state = STATE.IDLE; f.stateFrame = 0;
      }
      break;
    }
    default: {
      // Idle / walk / block: read movement and blocking.
      f.blocking = !!input.block;
      if (f.blocking) {
        f.state = STATE.BLOCK;
      } else if (input.left || input.right) {
        f.state = STATE.WALK;
        const dir = input.left ? -1 : 1;
        f.x += dir * f.def.walkSpeed * dt;
        // Walking into the opponent is slowed by body push (handled below).
      } else {
        f.state = STATE.IDLE;
      }
      break;
    }
  }

  // Horizontal push-apart so the two bodies never overlap.
  if (push) f.x += push * dt;
  f.x = Math.max(50, Math.min(VIEW_W - 50, f.x));
}
