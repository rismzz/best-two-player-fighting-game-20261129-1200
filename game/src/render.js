// All canvas drawing: stage backdrops, the two fighters (procedural
// vector figures with a pose per state), projectiles, particles, the HUD
// and the title / select / match-end screens. Nothing here touches the
// world except reading it.
import { COLORS, FLOOR_Y, STAGES, VIEW_H, VIEW_W } from './config.js';
import { STATE } from './fighter.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Pose angles for a fighter's limbs, from its state and animation time.
 *  All angles are in the fighter's local space (+x is forward). */
function poseFor(f) {
  const t = f.animTime;
  const sf = f.stateFrame;
  const p = {
    lean: 0, crouch: 0, hipY: -72,
    frontArm: { shoulder: 0.5, elbow: -0.9 },
    backArm: { shoulder: -0.4, elbow: -1.1 },
    frontLeg: { hip: 0.12, knee: 0.15 },
    backLeg: { hip: -0.12, knee: 0.2 },
    headTilt: 0,
  };
  switch (f.state) {
    case STATE.IDLE: {
      const bob = Math.sin(t * 3.1) * 2.5;
      p.hipY += bob;
      p.frontArm.shoulder = 0.45 + Math.sin(t * 3.1) * 0.08;
      p.backArm.shoulder = -0.35 + Math.sin(t * 3.1 + 1) * 0.08;
      break;
    }
    case STATE.WALK: {
      const s = Math.sin(t * 11);
      p.frontLeg.hip = s * 0.55;
      p.backLeg.hip = -s * 0.55;
      p.frontLeg.knee = Math.max(0, -s) * 0.7;
      p.backLeg.knee = Math.max(0, s) * 0.7;
      p.frontArm.shoulder = -s * 0.4;
      p.backArm.shoulder = s * 0.4;
      p.lean = 0.08;
      break;
    }
    case STATE.JUMP: {
      p.frontLeg.hip = -0.7; p.frontLeg.knee = 1.1;
      p.backLeg.hip = 0.5; p.backLeg.knee = 1.3;
      p.frontArm.shoulder = -1.6; p.backArm.shoulder = -1.2;
      break;
    }
    case STATE.DASH: {
      p.lean = 0.35;
      p.frontLeg.hip = -0.9; p.frontLeg.knee = 0.5;
      p.backLeg.hip = 0.7; p.backLeg.knee = 1.0;
      p.frontArm.shoulder = -0.9; p.backArm.shoulder = 0.9;
      break;
    }
    case STATE.BLOCK: {
      p.crouch = 10;
      p.frontArm.shoulder = 1.35; p.frontArm.elbow = -1.5;
      p.backArm.shoulder = 1.15; p.backArm.elbow = -1.6;
      p.frontLeg.hip = 0.35; p.backLeg.hip = -0.3;
      p.frontLeg.knee = 0.5; p.backLeg.knee = 0.45;
      break;
    }
    case STATE.LIGHT: {
      const ext = sf < 4 ? sf / 4 : sf < 7 ? 1 : Math.max(0, 1 - (sf - 7) / 9);
      p.frontArm.shoulder = 1.5 * ext;
      p.frontArm.elbow = -0.15 * ext;
      p.backArm.shoulder = -0.5;
      p.lean = 0.18 * ext;
      break;
    }
    case STATE.HEAVY: {
      const wind = sf < 11 ? sf / 11 : 1;
      const strike = sf < 11 ? 0 : Math.min(1, (sf - 11) / 3);
      p.frontArm.shoulder = -1.4 * wind + 1.6 * strike;
      p.frontArm.elbow = -0.3;
      p.backArm.shoulder = -0.6 * wind;
      p.lean = -0.12 * wind + 0.3 * strike;
      p.frontLeg.hip = 0.3 * strike;
      break;
    }
    case STATE.SPECIAL: {
      const ext = sf < 14 ? sf / 14 : sf < 16 ? 1 : Math.max(0, 1 - (sf - 16) / 20);
      p.frontArm.shoulder = 1.45 * ext;
      p.frontArm.elbow = -0.1 * ext;
      p.backArm.shoulder = 1.3 * ext;
      p.backArm.elbow = -0.15 * ext;
      p.lean = 0.12 * ext;
      break;
    }
    case STATE.HIT: {
      p.lean = -0.35;
      p.frontArm.shoulder = -1.2; p.frontArm.elbow = -0.4;
      p.backArm.shoulder = -1.5; p.backArm.elbow = -0.4;
      p.headTilt = -0.3;
      break;
    }
    case STATE.STUNNED: {
      p.lean = Math.sin(t * 9) * 0.14;
      p.headTilt = Math.sin(t * 9) * 0.2;
      p.frontArm.shoulder = -0.9; p.backArm.shoulder = -0.9;
      p.frontLeg.hip = 0.25; p.backLeg.hip = -0.25;
      break;
    }
    case STATE.WIN: {
      p.frontArm.shoulder = -2.6;
      p.frontArm.elbow = -0.15;
      p.backArm.shoulder = 0.3;
      p.lean = -0.06;
      break;
    }
    default:
      break;
  }
  return p;
}

function drawFighter(ctx, f) {
  const c = f.def.colors;
  const scale = f.def.height / 158;
  ctx.save();
  ctx.translate(f.x, f.y);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 46 * scale, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === STATE.KO) {
    // Lying flat on the floor, head away from the winner.
    ctx.rotate(f.facing * -Math.PI / 2 * 0.94);
    ctx.translate(0, -f.def.height * 0.32);
  }
  ctx.scale(f.facing * scale, scale);

  const p = poseFor(f);
  const hipY = p.hipY + p.crouch;
  const shoulderY = hipY - 52 + p.crouch * 0.4;
  const headY = shoulderY - 26;
  const leanX = p.lean * 30;

  // Legs (back first).
  const legLen = 72;
  const seg = (ax, ay, angle, len, w, color) => {
    const x2 = ax + Math.sin(angle) * len;
    const y2 = ay + Math.cos(angle) * len;
    limb(ctx, ax, ay, x2, y2, w, color);
    return [x2, y2];
  };
  const [bkx, bky] = seg(0, hipY, p.backLeg.hip + 0.12, legLen * 0.52, 15, c.boots);
  seg(bkx, bky, p.backLeg.hip + p.backLeg.knee + 0.12, legLen * 0.48, 13, c.boots);
  const [fkx, fky] = seg(leanX * 0.4, hipY, p.frontLeg.hip - 0.08, legLen * 0.52, 15, c.clothDark);
  seg(fkx, fky, p.frontLeg.hip + p.frontLeg.knee - 0.08, legLen * 0.48, 13, c.clothDark);

  // Torso: a tapered gi / coat.
  ctx.save();
  ctx.translate(leanX, 0);
  ctx.rotate(p.lean);
  ctx.fillStyle = c.cloth;
  ctx.beginPath();
  ctx.moveTo(-17, hipY + 4);
  ctx.lineTo(17, hipY + 4);
  ctx.lineTo(14, shoulderY + 6);
  ctx.lineTo(-14, shoulderY + 6);
  ctx.closePath();
  ctx.fill();
  // Belt + trim.
  ctx.fillStyle = c.trim;
  ctx.fillRect(-17, hipY - 4, 34, 5);
  ctx.fillStyle = c.clothDark;
  ctx.fillRect(-14, shoulderY + 6, 28, 5);
  ctx.restore();

  // Back arm.
  const armLen = 58;
  const [bax, bay] = seg(leanX - 4, shoulderY + 8, p.backArm.shoulder + Math.PI / 2 - 1.2, armLen * 0.55, 12, c.clothDark);
  seg(bax, bay, p.backArm.shoulder + p.backArm.elbow + Math.PI / 2 - 1.2, armLen * 0.45, 10, c.skin);

  // Head.
  ctx.save();
  ctx.translate(leanX + p.headTilt * 14, headY);
  ctx.rotate(p.headTilt);
  circle(ctx, 0, 0, 15, c.skin);
  // Hair: Ash gets spiky ember hair, Mira a long frost ponytail.
  ctx.fillStyle = c.hair;
  if (f.def.id === 'ash') {
    ctx.beginPath();
    ctx.moveTo(-15, -4);
    ctx.lineTo(-18, -22); ctx.lineTo(-8, -14); ctx.lineTo(-3, -26);
    ctx.lineTo(4, -15); ctx.lineTo(12, -24); ctx.lineTo(13, -10);
    ctx.lineTo(15, -2); ctx.lineTo(8, 2); ctx.lineTo(-12, 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, -6, 14, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.quadraticCurveTo(-26, 22, -18, 44);
    ctx.lineTo(-8, 40);
    ctx.quadraticCurveTo(-12, 12, -6, -6);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes: a determined slit facing forward.
  ctx.fillStyle = '#101018';
  ctx.fillRect(4, -3, 6, 2.5);
  ctx.restore();

  // Front arm (with fist glow on attacks).
  const [fax, fay] = seg(leanX + 4, shoulderY + 8, p.frontArm.shoulder + Math.PI / 2 - 1.2, armLen * 0.55, 12, c.cloth);
  const [hx, hy] = seg(fax, fay, p.frontArm.shoulder + p.frontArm.elbow + Math.PI / 2 - 1.2, armLen * 0.45, 10, c.skin);
  const attacking = f.state === STATE.LIGHT || f.state === STATE.HEAVY || f.state === STATE.SPECIAL;
  if (attacking) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    circle(ctx, hx, hy, f.state === STATE.SPECIAL ? 13 : 9, c.glow);
    ctx.globalAlpha = 0.35;
    circle(ctx, hx, hy, f.state === STATE.SPECIAL ? 22 : 15, c.accent);
    ctx.restore();
  }

  // Mira's spear: held in the front hand, extends on light/heavy.
  if (f.def.id === 'mira') {
    const reach = f.state === STATE.HEAVY ? 1 : f.state === STATE.LIGHT ? 0.8 : 0.35;
    const ang = p.frontArm.shoulder + p.frontArm.elbow - 0.5;
    const sx = hx - Math.cos(ang) * 30;
    const sy = hy - Math.sin(ang) * 30;
    const ex = hx + Math.cos(ang) * (46 + 74 * reach);
    const ey = hy + Math.sin(ang) * (46 + 74 * reach);
    limb(ctx, sx, sy, ex, ey, 4, '#c8d8e8');
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(ang) * 16, ey + Math.sin(ang) * 16);
    ctx.lineTo(ex - Math.sin(ang) * 7, ey + Math.cos(ang) * 7);
    ctx.lineTo(ex + Math.sin(ang) * 7, ey - Math.cos(ang) * 7);
    ctx.closePath();
    ctx.fill();
  }

  // Stun stars circling the head.
  if (f.state === STATE.STUNNED) {
    for (let i = 0; i < 3; i += 1) {
      const a = f.animTime * 5 + (i * Math.PI * 2) / 3;
      const sx = leanX + Math.cos(a) * 26;
      const sy = headY - 12 + Math.sin(a) * 7;
      circle(ctx, sx, sy, 4, '#ffe066');
    }
  }
  ctx.restore();
}

function drawStage(ctx, stage, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(0.55, stage.skyMid);
  grad.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun / moon.
  ctx.save();
  ctx.globalAlpha = 0.9;
  circle(ctx, 980, stage.sunY, 64, stage.sun);
  ctx.globalAlpha = 0.25;
  circle(ctx, 980, stage.sunY, 84, stage.sun);
  ctx.restore();

  ctx.fillStyle = 'rgba(8, 6, 16, 0.55)';
  if (stage.motif === 'city') {
    for (let i = 0; i < 14; i += 1) {
      const w = 60 + hash(i) * 90;
      const h = 120 + hash(i + 40) * 220;
      const x = i * 96 - 20;
      ctx.fillRect(x, FLOOR_Y - h, w, h);
      ctx.fillStyle = 'rgba(255, 190, 90, 0.75)';
      for (let wy = 0; wy < 6; wy += 1) {
        for (let wx = 0; wx < 3; wx += 1) {
          if (hash(i * 31 + wy * 7 + wx) > 0.45) ctx.fillRect(x + 10 + wx * 22, FLOOR_Y - h + 16 + wy * 30, 10, 14);
        }
      }
      ctx.fillStyle = 'rgba(8, 6, 16, 0.55)';
    }
  } else if (stage.motif === 'torii') {
    // Torii gate silhouette, centre-left.
    ctx.fillRect(180, 250, 18, FLOOR_Y - 250);
    ctx.fillRect(420, 250, 18, FLOOR_Y - 250);
    ctx.fillRect(140, 226, 320, 22);
    ctx.fillRect(168, 268, 264, 14);
    // Pine trees.
    for (const [tx, th] of [[1020, 190], [1100, 240], [940, 150]]) {
      ctx.beginPath();
      ctx.moveTo(tx, FLOOR_Y - th - 60);
      ctx.lineTo(tx - 46, FLOOR_Y - th + 40);
      ctx.lineTo(tx + 46, FLOOR_Y - th + 40);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(tx - 6, FLOOR_Y - th + 30, 12, FLOOR_Y - (FLOOR_Y - th + 30));
    }
    // Drifting snow.
    ctx.fillStyle = 'rgba(232, 246, 255, 0.8)';
    for (let i = 0; i < 40; i += 1) {
      const x = (hash(i) * VIEW_W + time * (12 + hash(i + 9) * 20)) % VIEW_W;
      const y = (hash(i + 3) * 560 + time * (24 + hash(i + 5) * 30)) % 560;
      circle(ctx, x, y, 2 + hash(i + 7) * 2, 'rgba(232, 246, 255, 0.8)');
    }
  } else {
    // Neon dojo: dark towers edged in neon, a glowing gate beam overhead.
    ctx.fillStyle = 'rgba(8, 6, 16, 0.6)';
    for (let i = 0; i < 5; i += 1) {
      const x = 60 + i * 240;
      ctx.fillRect(x, 300, 130, FLOOR_Y - 300);
    }
    // Neon sign bars with glow.
    ctx.save();
    ctx.shadowBlur = 18;
    const bars = [[90, 320, stage.accent], [330, 350, stage.accent], [570, 320, stage.accent2], [810, 350, stage.accent2], [1050, 320, stage.accent]];
    for (const [bx, by, bc] of bars) {
      ctx.fillStyle = bc;
      ctx.shadowColor = bc;
      ctx.fillRect(bx, by, 70, 8);
    }
    // Gate beam across the top centre.
    ctx.fillStyle = stage.accent;
    ctx.shadowColor = stage.accent;
    ctx.fillRect(520, 190, 240, 10);
    ctx.fillRect(540, 200, 12, 70);
    ctx.fillRect(728, 200, 12, 70);
    ctx.restore();
  }

  // Floor with a horizon glow line and a soft reflection band.
  const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  floorGrad.addColorStop(0, stage.floor);
  floorGrad.addColorStop(1, '#0a0812');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = stage.floorLine;
  ctx.globalAlpha = 0.8;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 3);
  ctx.globalAlpha = 0.12;
  ctx.fillRect(0, FLOOR_Y + 3, VIEW_W, 26);
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, h, frac, fill, back, flip) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = fill;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.save();
  ctx.fillStyle = COLORS.hudBg;
  ctx.fillRect(0, 0, VIEW_W, 96);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 96, VIEW_W, 2);

  // Health bars (P1 drains right-to-left on the left side).
  bar(ctx, 40, 26, 480, 26, a.health / 100, a.health <= 25 ? COLORS.healthLow : COLORS.healthFull, COLORS.healthBack, true);
  bar(ctx, 760, 26, 480, 26, b.health / 100, b.health <= 25 ? COLORS.healthLow : COLORS.healthFull, COLORS.healthBack, false);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText(`${a.def.name} — ${a.def.title.toUpperCase()}`, 40, 78);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} — ${b.def.title.toUpperCase()}`, 1240, 78);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    circle(ctx, 56 + i * 26, 92, 7, i < a.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)');
    circle(ctx, 1224 - i * 26, 92, 7, i < b.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)');
  }

  // Timer.
  ctx.fillStyle = '#0a0812';
  ctx.beginPath();
  ctx.arc(640, 48, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = world.timeLeft <= 10 ? '#ff4d2e' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = world.timeLeft <= 10 ? '#ff4d2e' : COLORS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(world.timeLeft)), 640, 49);
  ctx.textBaseline = 'alphabetic';

  // Round label.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`ROUND ${world.round}`, 640, 96);

  // Super meters, bottom corners.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('SUPER', 40, 692);
  bar(ctx, 40, 660, 260, 14, a.meter / 100, COLORS.meterFull, COLORS.meterBack, false);
  ctx.textAlign = 'right';
  ctx.fillText('SUPER', 1240, 692);
  bar(ctx, 980, 660, 260, 14, b.meter / 100, COLORS.meterFull, COLORS.meterBack, false);
  if (a.meter >= 50) { ctx.fillStyle = '#37e0ff'; ctx.textAlign = 'left'; ctx.fillText('SPECIAL READY — H', 40, 640); }
  if (b.meter >= 50) { ctx.fillStyle = '#37e0ff'; ctx.textAlign = 'right'; ctx.fillText('SPECIAL READY — L', 1240, 640); }

  // Combo counters.
  ctx.font = 'bold 26px system-ui, sans-serif';
  if (a.combo >= 2) {
    ctx.fillStyle = '#ffd23f';
    ctx.textAlign = 'left';
    ctx.fillText(`${a.combo} HITS!`, 60, 170);
  }
  if (b.combo >= 2) {
    ctx.fillStyle = '#9fe8ff';
    ctx.textAlign = 'right';
    ctx.fillText(`${b.combo} HITS!`, 1220, 170);
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    circle(ctx, p.x, p.y, p.size, p.color);
    ctx.restore();
  }
  for (const pr of world.projectiles) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    circle(ctx, pr.x, pr.y, pr.size * 1.5, pr.color);
    ctx.globalAlpha = 1;
    circle(ctx, pr.x, pr.y, pr.size * 0.7, pr.glow);
    ctx.fillStyle = '#ffffff';
    circle(ctx, pr.x, pr.y, pr.size * 0.28, '#ffffff');
    ctx.restore();
  }
  for (const popup of world.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.restore();
  }
}

function banner(ctx, text, sub, color, scale) {
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.font = '900 110px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = VIEW_W * dpr;
    canvas.height = VIEW_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  return {
    /** Draw one frame. `screen` is { kind, ... } from main.js; `time` is
     *  seconds since boot, for ambient animation. */
    render(screen, world, time) {
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      const stage = STAGES[world ? world.stageIndex : 0];
      ctx.save();
      if (world && world.shake > 0.5) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
      }
      drawStage(ctx, stage, time);
      if (screen.kind === 'title') drawTitle(ctx, screen);
      else if (screen.kind === 'select') drawSelect(ctx, screen);
      else if (world) {
        for (const f of world.fighters) drawFighter(ctx, f);
        drawParticles(ctx, world);
        drawHud(ctx, world);
        const bannerScale = screen.bannerScale ?? 1;
        if (screen.banner) banner(ctx, screen.banner, screen.bannerSub, screen.bannerColor || '#ffd23f', bannerScale);
        if (screen.kind === 'matchEnd') drawMatchEnd(ctx, screen, world);
      }
      ctx.restore();
    },
  };
}

function drawTitle(ctx, screen) {
  ctx.save();
  // Dim the stage so the text reads over any arena.
  ctx.fillStyle = 'rgba(6, 4, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  // Embers drifting up behind the title.
  for (let i = 0; i < 26; i += 1) {
    const x = (hash(i) * VIEW_W + Math.sin(screen.time * 0.4 + i) * 30) % VIEW_W;
    const y = VIEW_H - ((hash(i + 5) * 300 + screen.time * (20 + hash(i + 2) * 40)) % 420);
    ctx.globalAlpha = 0.5 + hash(i + 8) * 0.5;
    circle(ctx, x, y, 2 + hash(i + 11) * 3, i % 2 ? '#ffb347' : '#37c8ff');
  }
  ctx.globalAlpha = 1;
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText('EMBER CLASH', 640, 210);
  const grad = ctx.createLinearGradient(0, 130, 0, 210);
  grad.addColorStop(0, '#ffd23f');
  grad.addColorStop(1, '#ff5a00');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 210);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('DUEL OF THE RIFT  ·  A TWO-PLAYER FIGHTING GAME', 640, 258);

  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('1 — VS CPU      2 — TWO PLAYERS      3 — CPU DEMO', 640, 340);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('First to 2 rounds wins. Build super meter, spend 50 on a special.', 640, 380);

  // Controls table.
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('P1 — ASH or MIRA', 400, 440);
  ctx.fillText('P2 — ASH or MIRA', 880, 440);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  const rows = [
    ['Move  A / D', 'Move  ← / →'],
    ['Jump  W', 'Jump  ↑'],
    ['Block  S', 'Block  ↓'],
    ['Light  F', 'Light  J'],
    ['Heavy  G', 'Heavy  K'],
    ['Special  H', 'Special  L'],
    ['Dash  E', 'Dash  U'],
  ];
  rows.forEach((r, i) => {
    ctx.textAlign = 'right';
    ctx.fillText(r[0], 560, 476 + i * 28);
    ctx.textAlign = 'left';
    ctx.fillText(r[1], 720, 476 + i * 28);
  });
  ctx.textAlign = 'center';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('M mute  ·  R rematch  ·  Esc title  ·  Runs offline, no network', 640, 690);
  ctx.restore();
}

function drawSelect(ctx, screen) {
  ctx.save();
  // Dim the stage so the cards read over any arena.
  ctx.fillStyle = 'rgba(6, 4, 12, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('CHOOSE YOUR FIGHTER', 640, 110);
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 110);

  const cards = [
    { x: 330, id: 'ash', name: 'ASH', title: 'Ember Brawler', desc: 'Fast jabs, rising flame,\nshort reach, quick feet.' },
    { x: 950, id: 'mira', name: 'MIRA', title: 'Frost Lancer', desc: 'Long spear pokes,\nheavy hits, slower step.' },
  ];
  for (const card of cards) {
    const pickedP1 = screen.p1 === card.id;
    const pickedP2 = screen.p2 === card.id;
    ctx.fillStyle = pickedP1 || pickedP2 ? 'rgba(255, 210, 63, 0.16)' : 'rgba(10, 8, 18, 0.55)';
    ctx.strokeStyle = pickedP1 || pickedP2 ? '#ffd23f' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = pickedP1 || pickedP2 ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(card.x - 190, 150, 380, 300, 16);
    ctx.fill();
    ctx.stroke();
    // Mini fighter figure.
    ctx.save();
    ctx.translate(card.x, 400);
    ctx.scale(1.15, 1.15);
    const fake = { def: { id: card.id, height: card.id === 'ash' ? 148 : 168, width: 50, colors: card.id === 'ash'
      ? { skin: '#e8a06a', cloth: '#d84a1f', clothDark: '#8f2a0c', trim: '#ffc23f', hair: '#ff7a1a', accent: '#ff5a00', glow: '#ffb347', boots: '#4a2410' }
      : { skin: '#f0d0b8', cloth: '#2f7fc9', clothDark: '#173f6e', trim: '#9fe8ff', hair: '#bfe9ff', accent: '#37c8ff', glow: '#aee9ff', boots: '#12283f' } },
      x: 0, y: 0, facing: 1, state: 'win', stateFrame: 0, animTime: screen.time, health: 100 };
    drawFighter(ctx, fake);
    ctx.restore();
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(card.name, card.x, 500);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(card.title.toUpperCase(), card.x, 532);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    card.desc.split('\n').forEach((line, i) => ctx.fillText(line, card.x, 566 + i * 26));
  }

  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`P1: ${screen.p1.toUpperCase()}  (A/D to change, F to lock)`, 330, 640);
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText(`P2: ${screen.p2.toUpperCase()}  (←/→ to change, J to lock)`, 950, 640);

  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`STAGE: ${STAGES[screen.stage].name}  —  press 1 / 2 / 3, then ENTER to fight`, 640, 692);
  ctx.restore();
}

function drawMatchEnd(ctx, screen, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 4, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  const name = world.matchWinner ? world.matchWinner.def.name : '';
  ctx.strokeText(`${name} WINS!`, 640, 330);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`${name} WINS!`, 640, 330);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Rounds ${world.fighters[0].roundsWon} — ${world.fighters[1].roundsWon}  ·  ${STAGES[world.stageIndex].name}`, 640, 380);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('R — rematch    ·    Esc — title', 640, 430);
  ctx.restore();
}
