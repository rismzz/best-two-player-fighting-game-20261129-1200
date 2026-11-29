# best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/rismzz/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/rismzz/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash — Duel of the Rift** — an original 2D two-player fighting game. Two fighters, Ash the ember brawler and Mira the frost lancer, duel best-of-3 rounds across three arenas (Neon Dojo, Sunset Rooftop, Frozen Shrine) with distinct movesets, super meter, stun, combos, hit-stop, particles, screen shake and synthesised WebAudio sound — all from static files, no network, no dependencies.

- **Two distinct fighters, a real match-up to learn**: Ash is fast with short-reach jabs and a quick fireball; Mira is slower with long spear pokes and a heavier ice lance. Light, heavy and special attacks each have their own reach, startup and recovery, so spacing and timing matter.
- **A complete fighting game**: health bars, 60-second round timer, round pips, super meter (spend 50 on a special), block with chip damage, stun/dizzy, dash and jump, combo counter with damage scaling, K.O. and time-up round ends, rematch.
- **Three ways to play**: versus CPU, two players on one keyboard, or a CPU-vs-CPU demo. Character select lets each side pick Ash or Mira; stage select picks the arena.
- **Feel and polish**: hit-stop freezes the action on every landed blow, hits burst into sparks, the screen shakes, K.O. slows time, and every sound is a tiny WebAudio synth — no audio files anywhere.
- **Deterministic core**: one seeded RNG stream and a fixed 1/60 s timestep, so the staged screenshot scenes (`?shot=cover|fight|ko|select&seed=7`) replay exactly — see `test/simulate.mjs`.

Controls: P1 — A/D move, W jump, S block, F light, G heavy, H special, E dash. P2 — ←/→ move, ↑ jump, ↓ block, J light, K heavy, L special, U dash (Numpad 1/2/3/0 work too). 1/2/3 on the title screen pick vs CPU / two players / demo; M mutes, R rematches, Esc returns to the title. Runs offline from static files — no network, no dependencies.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json`. Then serve `out/game/` with any static server (for example `python3 -m http.server` inside it) and open it in desktop Chrome. Headless balance/determinism check without a browser:

```sh
node test/simulate.mjs
```

Requires Node.js 22 or later (main.ts is TypeScript, run as-is).

---

<sub>Entered on [make.fun](https://make.fun/?ref=aa4mcy45&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
