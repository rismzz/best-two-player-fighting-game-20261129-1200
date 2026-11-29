// Keyboard input. Two players share one keyboard:
//   P1 — move A/D, jump W, block S, light F, heavy G, special H, dash E
//   P2 — move ←/→, jump ↑, block ↓, light J (or Numpad1), heavy K (or
//        Numpad2), special L (or Numpad3), dash U (or Numpad0)
// Attack keys fire once per press (edge-triggered); movement and block are
// held. Menu keys: 1 = vs CPU, 2 = 2 players, 3 = demo, Enter = confirm,
// M = mute, R = rematch, Esc = back to title.
export const ACTION = {
  LEFT: 'left', RIGHT: 'right', JUMP: 'jump', BLOCK: 'block',
  LIGHT: 'light', HEAVY: 'heavy', SPECIAL: 'special', DASH: 'dash',
};

const P1_KEYS = {
  KeyA: ACTION.LEFT, KeyD: ACTION.RIGHT, KeyW: ACTION.JUMP, KeyS: ACTION.BLOCK,
  KeyF: ACTION.LIGHT, KeyG: ACTION.HEAVY, KeyH: ACTION.SPECIAL, KeyE: ACTION.DASH,
};

const P2_KEYS = {
  ArrowLeft: ACTION.LEFT, ArrowRight: ACTION.RIGHT, ArrowUp: ACTION.JUMP, ArrowDown: ACTION.BLOCK,
  KeyJ: ACTION.LIGHT, KeyK: ACTION.HEAVY, KeyL: ACTION.SPECIAL, KeyU: ACTION.DASH,
  Numpad1: ACTION.LIGHT, Numpad2: ACTION.HEAVY, Numpad3: ACTION.SPECIAL, Numpad0: ACTION.DASH,
};

const EDGE_ACTIONS = new Set([ACTION.JUMP, ACTION.LIGHT, ACTION.HEAVY, ACTION.SPECIAL, ACTION.DASH]);

export function createInput() {
  const held = [new Set(), new Set()];
  const pressed = [new Set(), new Set()];
  const menuPressed = new Set();

  function onKeyDown(event) {
    const code = event.code;
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'Space') {
      event.preventDefault();
    }
    if (event.repeat) return;
    const p1 = P1_KEYS[code];
    const p2 = P2_KEYS[code];
    if (p1) {
      held[0].add(p1);
      if (EDGE_ACTIONS.has(p1)) pressed[0].add(p1);
    }
    if (p2) {
      held[1].add(p2);
      if (EDGE_ACTIONS.has(p2)) pressed[1].add(p2);
    }
    menuPressed.add(code);
  }

  function onKeyUp(event) {
    const p1 = P1_KEYS[event.code];
    const p2 = P2_KEYS[event.code];
    if (p1) held[0].delete(p1);
    if (p2) held[1].delete(p2);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    /** The per-frame intent for player `i` (0 or 1). Edge actions are
     *  consumed: they fire once, on the frame they were pressed. */
    read(i) {
      const input = {
        left: held[i].has(ACTION.LEFT),
        right: held[i].has(ACTION.RIGHT),
        jump: pressed[i].has(ACTION.JUMP),
        block: held[i].has(ACTION.BLOCK),
        light: pressed[i].has(ACTION.LIGHT),
        heavy: pressed[i].has(ACTION.HEAVY),
        special: pressed[i].has(ACTION.SPECIAL),
        dash: pressed[i].has(ACTION.DASH),
      };
      pressed[i].clear();
      return input;
    },
    /** True once for a menu key pressed since the last call. */
    menu(code) {
      const hit = menuPressed.has(code);
      if (hit) menuPressed.delete(code);
      return hit;
    },
    anyMenuKey() {
      if (menuPressed.size === 0) return null;
      const code = menuPressed.values().next().value;
      menuPressed.delete(code);
      return code;
    },
    clear() {
      held[0].clear(); held[1].clear();
      pressed[0].clear(); pressed[1].clear();
      menuPressed.clear();
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
