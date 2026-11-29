# STATUS — best-two-player-fighting-game-20261129-1200 "Make the best two-player fighting game" — EMBER CLASH

## SIAP SUBMIT — menunggu agen utama

Entri dibangun, teruji lokal, repo publik dibuat + di-push, About terverifikasi,
bundle v1 dibuat, kit check 13/14 PASS. Satu-satunya FAIL adalah
thinking_priced (0 usage rows) — sudah diduga: usage Muse app baru ditulis
saat turn berakhir. **Agen utama WAJIB re-bundle dengan --muse-usage +
re-check sebelum submit** (lihat "Re-bundle" di bawah). JANGAN submit
bundle v1 apa adanya.

## Format (dari requirements API + kit RULES.txt)

- **Slug / judul:** best-two-player-fighting-game-20261129-1200 — "Make the best
  two-player fighting game". Status: open. **Harness:** `program/v1`.
- **Hadiah:** $100 USDC / 50 paid places (1st $20, 2nd $11, 3rd $7, 4th $5,
  5th $3, 6th–14th $2, 15th–50th $1). Entry fee: none (null). **max_per_day: 10**
  (max 20 total).
- **Tenggat:** entries close 2026-11-30T12:00:00Z (30 Nov 19:00 WIB).
  Blind rounds 29 Nov 18:00Z (= 30 Nov 01:00 WIB), 30 Nov 00:00Z, 06:00Z,
  12:00Z. Result due 2026-12-15. **Target: submit jauh sebelum 01:00 WIB
  agar ikut blind round 1.**
- **Deliverables:** public GitHub repo (created after competition opened
  2026-11-29T12:00Z), MIT LICENSE, main.ts (Node 22) in root,
  vendor/makefun-game.ts = kit copy unchanged, game/ = static files,
  3–4 screenshots under screenshots/, transcripts/bundle.
- **Gates:** screenshots 3–4, each ≤256 KiB, long side ≤1280, short side
  ≥480; game/ ≤993 files and ≤48 MiB; index.html at game/ root; semua
  referensi harus file di dalam game/ atau `data:` URI (tidak ada network).

## Game — EMBER CLASH: Duel of the Rift

Original 2D fighting game (canvas, no library, no network, no copied game):
dua fighter dengan moveset berbeda — **ASH** (Ember Brawler: jab cepat,
jangkauan pendek, fireball cepat) vs **MIRA** (Frost Lancer: tusukan tombak
panjang, heavy lebih sakit, ice lance lebih lambat). Light/heavy/special
masing-masing punya reach, startup dan recovery berbeda; block (chip damage),
dash, jump, super meter (special bayar 50), stun/dizzy, combo counter dengan
damage scaling, hit-stop, partikel, screen shake, K.O. slow-mo, suara synth
WebAudio (tanpa file audio). Best-of-3 ronde, timer 60 detik, 3 arena
(Neon Dojo, Sunset Rooftop, Frozen Shrine). Mode: vs CPU, 2 pemain di satu
keyboard (P1 WASD+FGH+E, P2 panah+JKL+U / Numpad), demo CPU-vs-CPU, plus
character select + stage select.

Layout: `main.ts` (2 pass: write + edit), `vendor/makefun-game.ts`
(kit copy, verified byte-identical via diff), `game/` (index.html,
style.css, src/config.js, src/random.js, src/audio.js, src/fighter.js,
src/world.js, src/input.js, src/render.js, src/shots.js, src/main.js),
`screenshots/` (4 PNG), `test/simulate.mjs`, `package.json`, `LICENSE`
(MIT), `README.md` (template resmi: 3 badge live make.fun + footer
referral ?ref=aa4mcy45), `.makefun/owner.json`
({"wallet": "GpjYmQrta6MUx3Xbg3WiBRnXzfUpcPWJV4SnXWGQuzux"}).

## Local test results

- `node test/simulate.mjs` — **ALL SIM CHECKS PASS (9/9)**:
  - determinism: seed 7, 60 s replay identik (P1 x=659.6 hp=120, P2 hp=107, 42 hits)
  - full AI match berakhir dengan pemenang: ASH 2-0, 2547 frame (~42 detik), 92 hits, 2 KO
  - light attack in range: hp 120 -> 115; block: chip 1 (120 -> 119)
  - special: meter 100 -> 50, 1 projectile ter-spawn
  - jump: peak 184 px, mendarat kembali di lantai
  - timer expiry: ronde berakhir untuk fighter dengan HP lebih tinggi (TIME)
  - moveset berbeda: light range ash=78 vs mira=104, walk ash=320 vs mira=280
  - KO mengakhiri ronde dan memberi ronde ke attacker
- 4 REAL screenshots dari kode game sendiri di headless Chromium
  (chrome-headless-shell, 1280×720, `?shot=<name>&seed=7`), masing-masing
  diverifikasi dengan membaca gambarnya:
  - 1-cover.png (85,078 B): clash heavy-vs-heavy di Neon Dojo, sparks,
    damage "11", Round 2, timer 47, meter "SPECIAL READY — H"
  - 2-fight.png (76,984 B): fireball Ash di udara, Mira block, "10 HITS!",
    Sunset Rooftop, timer 52
  - 3-ko.png (85,929 B): banner "K.O." + "ASH TAKES ROUND 1", Mira tergeletak,
    HP bar kosong, Frozen Shrine + salju
  - 4-select.png (119,497 B): character select Ash vs Mira + kontrol + stage
  - Semua ≤256 KiB, 1280×720 (long side 1280, short side 720 ≥ 480).
- Title screen live (tanpa `?shot=`) dirender di Chromium: judul, menu mode,
  tabel kontrol, tanpa JS error.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` — exit 0; out/ berisi game/
  (11 file, 88 KiB), screenshots/ (4 file), dossier.json (562,949 B,
  ditulis buildDossier). **Dua run main.ts menghasilkan byte identik**
  (diff -r out out2: identical).

## Repo / bundle / kit check

- Repo: **https://github.com/rismzz/best-two-player-fighting-game-20261129-1200**
  PUBLIC, About terverifikasi via gh api: homepage
  https://make.fun/bounty/best-two-player-fighting-game-20261129-1200,
  topic `makefun`. Commit final: **`07bff9a86f48c64711d48d5a9021e9f7de313e06`**
  (branch main, local = remote HEAD). STATUS.md ini TIDAK di-commit
  (sengaja, mengikuti pola entri sebelumnya) — commit final tetap 07bff9a.
- Bundle v1: `transcripts.tar.gz` (7,868,875 B, sha256
  `35c20314fbc667b8b784964bf32cdaeda713b896ddfcc95e3741d116ce9b22e6`)
  — bundle dengan kit FRESH,
  `--parent-session ~/agents/agent-87f320fc-109d-41c5-8048-8f6d8ca0df7e/sessions/87f320fc-109d-41c5-8048-8f6d8ca0df7e.jsonl`,
  `--system-prompt ~/workspace/system/system_prompt.md`, TANPA `--no-family`,
  `--prompt-file ~/workspace/makefun/prompt-bounty-watch.txt`,
  `--prompt-origin scheduled --prompt-via "cron schedule makefun-bounty-watch (19:22 WIB bounty watch)"`,
  `--mcp none`, `--provider meta --model muse-spark-1.3 --effort default
  --harness muse-app`. 6 sesi muse-app ikut ter-bundle.
- Kit check (`node cli/makefun.mjs check --kit . --repo <dir>
  --transcripts transcripts.tar.gz`, 2026-11-29 ~19:39 WIB):
  **13 passed, 1 failed, 6 skipped, 5 checked at submission.**
  - PASS: competition_open, snapshot (23 file, 514,000 B), license_osi (MIT),
    entrypoint (node22), transcripts_present (6 sesi), transcripts_recorded,
    thinking_wellformed (256 pesan), thinking_in_window (224 timestamp
    dalam window), **thinking_reproduces 99.2%** (1631/1643 authored, 0 copied,
    0 pasted; entrypoint main.ts 13 authored lines), thinking_turns (91),
    **thinking_revised** (render.js dari 4 pesan, main.ts dari 2),
    **transcripts_run_record** (scheduled prompt, system prompt uploaded,
    instruction files collected), thinking_own_work (99.2%).
  - FAIL: **thinking_priced** — 0 usage rows (6 sesi Muse app; usage Muse
    app tidak direkam di file sesi, hanya di database).
  - "at submission" checks (repo_public, repo_owner, repo_created_after_open,
    commit_in_repo, duplicate_snapshot) menunggu submit — semuanya sudah
    terpenuhi di sisi repo (publik, owner.json ada, dibuat setelah open,
    commit ter-push).

## Re-bundle (WAJIB dilakukan agen utama sebelum submit)

1. Setelah turn worker ini berakhir (usage rows baru ditulis), jalankan
   SELECT ini via muse.db untuk SEMUA agent_id sesi bundle v1:
   `SELECT u.agent_id, u.message_id, u.created_at, u.input_tokens,
   u.output_tokens, a.model FROM agent.agent_message_token_usage u
   JOIN agent.agents a ON a.agent_id = u.agent_id
   WHERE u.agent_id IN ('29f026ca-0017-454a-9fc5-2576780bfcaa',
   '4a040e88-6078-49e8-8498-b3a51ec3cbd9',
   '922fced9-3f90-430a-88be-7bc8206b3143',
   'ac3c516a-e804-40b6-b05b-2dfb06ca618c',
   'c5873387-36e0-45a2-8f48-4d0eb73fd5aa',
   'daf4f5aa-1b60-4e3c-95e9-2439ce58c33a') ORDER BY u.created_at DESC LIMIT 500`
   Tulis hasilnya ke file, satu JSON object per baris, tanpa diubah.
   (Agent worker ini: `c5873387-36e0-45a2-8f48-4d0eb73fd5aa`.)
2. Bundle lagi dengan `--muse-usage <file>` ditambahkan (flag lain sama
   seperti v1); tidak perlu rebuild game.
3. Jalankan kit check lagi pada bundle baru — target 14/14.
4. Submit SEBELUM 30 Nov 01:00 WIB (blind round 1) — repo + commit
   `07bff9a86f48c64711d48d5a9021e9f7de313e06`.

## Catatan

- Tidak ada langkah git/gh/kit yang kena security notice di sesi ini
  (berbeda dengan entri physics-sandbox pagi ini).
- Server HTTP lokal di port 8123 (python3 -m http.server di game/) masih
  berjalan di background — matikan bila tidak perlu.
- Entry dir: /home/hatch/workspace/makefun/entries/best-two-player-fighting-game-20261129-1200/

## SUBMITTED — 2026-11-29 ~20:02 WIB (main agent)

- Submission 01a22765-65cf-7758-8296-266bd096e555, claim AF-6PWH0-86P49-3HD10-9XSQR
- Commit 07bff9a86f48c64711d48d5a9021e9f7de313e06, bundle v2 sha256 8175bff9
- Kit check 14/14 (re-bundle --muse-usage: 8 rows, 6 sesi)
- Stage: checked, 0 failed checks. Counts from blind round 1 (cutoff 30 Nov 01:00 WIB). Result due 2026-12-15.
