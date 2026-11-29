// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and
// the renderer paints what is there. The game moves between four screens:
// title, select, fight and matchEnd.
//
// ?seed=N fixes the match randomness. ?shot=cover|fight|ko|select (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { FIGHTER_IDS, STAGES, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { PHASE, aiInput, createWorld, stepWorld } from './world.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();

if (shot) {
  // Staged screenshot: paint the scene twice and signal readiness.
  const { world, screen } = stageShot(shot, seed);
  screen.time = 3.2;
  renderer.render(screen, world, 3.2);
  renderer.render(screen, world, 3.2);
  window.__shotReady = true;
  document.title = `Ember Clash — ${shot}`;
} else {
  runGame();
}

function runGame() {
  const input = createInput();
  let screen = { kind: 'title', time: 0 };
  let world = null;
  let mode = 'cpu'; // 'cpu' | 'versus' | 'demo'
  let sel = { p1: 'ash', p2: 'mira', stage: 0, p1Locked: false, p2Locked: false };
  let bannerUntil = 0;
  let time = 0;
  let last = performance.now();

  function setStatus(text) {
    status.textContent = text;
  }

  function startMatch() {
    world = createWorld(seed, sel.p1, sel.p2, sel.stage);
    screen = { kind: 'fight', time: 0, banner: `ROUND ${world.round}`, bannerSub: `${world.fighters[0].def.name}  VS  ${world.fighters[1].def.name}`, bannerColor: '#ffffff', bannerScale: 1 };
    bannerUntil = time + 1.6;
    setStatus(`Round 1: ${world.fighters[0].def.name} versus ${world.fighters[1].def.name}. ${STAGES[sel.stage].name}.`);
  }

  function playEvents(events) {
    for (const e of events) {
      if (e.type === 'roundStart') { audio.round(); }
      else if (e.type === 'fight') {
        screen.banner = 'FIGHT!';
        screen.bannerSub = null;
        screen.bannerColor = '#ffd23f';
        bannerUntil = time + 0.8;
        audio.bell();
      } else if (e.type === 'hit') {
        if (e.blocked) audio.block();
        else if (e.damage >= 11) audio.heavy();
        else audio.light();
      } else if (e.type === 'block') audio.block();
      else if (e.type === 'special') audio.special();
      else if (e.type === 'projectile') audio.whoosh();
      else if (e.type === 'ko') {
        screen.banner = 'K.O.!';
        screen.bannerSub = null;
        screen.bannerColor = '#ff2e2e';
        bannerUntil = time + 1.8;
        audio.ko();
      } else if (e.type === 'timeUp') {
        screen.banner = 'TIME UP';
        screen.bannerSub = null;
        screen.bannerColor = '#ffffff';
        bannerUntil = time + 1.8;
        audio.bell();
      } else if (e.type === 'matchEnd') {
        screen = { kind: 'matchEnd', time: 0 };
        setStatus(`${e.fighter.def.name} wins the match. Press R for a rematch or Escape for the title.`);
      } else if (e.type === 'stun') {
        setStatus(`${e.fighter.def.name} is stunned!`);
      }
    }
  }

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    time += dt;
    screen.time = time;

    if (screen.kind === 'title') {
      const key = input.anyMenuKey();
      if (key === 'Digit1' || key === 'Numpad1') { mode = 'cpu'; sel = { p1: 'ash', p2: 'mira', stage: 0, p1Locked: false, p2Locked: false }; screen = { kind: 'select', time }; audio.select(); audio.unlock(); }
      else if (key === 'Digit2' || key === 'Numpad2') { mode = 'versus'; sel = { p1: 'ash', p2: 'mira', stage: 0, p1Locked: false, p2Locked: false }; screen = { kind: 'select', time }; audio.select(); audio.unlock(); }
      else if (key === 'Digit3' || key === 'Numpad3') { mode = 'demo'; sel = { p1: 'ash', p2: 'mira', stage: 0, p1Locked: true, p2Locked: true }; startMatch(); audio.select(); audio.unlock(); }
      if (key === 'KeyM') audio.toggleMute();
    } else if (screen.kind === 'select') {
      // P1 picks with A/D, locks with F; P2 picks with arrows, locks with J.
      if (input.menu('KeyA')) { sel.p1 = FIGHTER_IDS[(FIGHTER_IDS.indexOf(sel.p1) + 1) % 2]; audio.select(); }
      if (input.menu('KeyD')) { sel.p1 = FIGHTER_IDS[(FIGHTER_IDS.indexOf(sel.p1) + 1) % 2]; audio.select(); }
      if (input.menu('ArrowLeft') || input.menu('ArrowRight')) { sel.p2 = FIGHTER_IDS[(FIGHTER_IDS.indexOf(sel.p2) + 1) % 2]; audio.select(); }
      if (input.menu('KeyF')) { sel.p1Locked = true; audio.select(); }
      if (input.menu('KeyJ')) { sel.p2Locked = true; audio.select(); }
      if (input.menu('Digit1') || input.menu('Numpad1')) sel.stage = 0;
      if (input.menu('Digit2') || input.menu('Numpad2')) sel.stage = 1;
      if (input.menu('Digit3') || input.menu('Numpad3')) sel.stage = 2;
      if (input.menu('Enter')) { sel.p1Locked = true; sel.p2Locked = true; }
      if (input.menu('Escape')) { screen = { kind: 'title', time }; }
      if (input.menu('KeyM')) audio.toggleMute();
      if (sel.p1Locked && sel.p2Locked) startMatch();
    } else if (screen.kind === 'fight' || screen.kind === 'matchEnd') {
      if (input.menu('Escape')) {
        screen = { kind: 'title', time };
        world = null;
        setStatus('Ember Clash. Press 1 for versus CPU, 2 for two players, 3 for a CPU demo.');
      } else if (input.menu('KeyR')) {
        startMatch();
      } else if (input.menu('KeyM')) {
        audio.toggleMute();
      } else if (world && screen.kind === 'fight') {
        const i1 = input.read(0);
        const i2 = mode === 'versus' ? input.read(1) : aiInput(world, world.fighters[1], world.rng);
        if (mode === 'demo') {
          const demo1 = aiInput(world, world.fighters[0], world.rng);
          playEvents(stepWorld(world, [demo1, i2]));
        } else {
          playEvents(stepWorld(world, [i1, i2]));
        }
        if (world.phase === PHASE.INTRO && world.phaseFrame === 1) {
          screen.banner = `ROUND ${world.round}`;
          screen.bannerSub = `${world.fighters[0].def.name}  VS  ${world.fighters[1].def.name}`;
          screen.bannerColor = '#ffffff';
          bannerUntil = time + 1.6;
        }
        if (screen.banner && time > bannerUntil && world.phase === PHASE.FIGHT) {
          screen.banner = null;
          screen.bannerSub = null;
        }
      }
    }

    renderer.render(screen, world, time);
    requestAnimationFrame(frame);
  }

  setStatus('Ember Clash. Press 1 for versus CPU, 2 for two players, 3 for a CPU demo.');
  requestAnimationFrame(frame);
}
