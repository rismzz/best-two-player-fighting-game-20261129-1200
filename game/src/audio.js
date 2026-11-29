// Synthesised sound effects through WebAudio — no audio files, nothing
// loaded over the network. Created lazily on the first user gesture so the
// AudioContext is allowed to start; every call is a no-op while muted or
// before the first gesture.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    filter.Q.value = 0.9;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    light() { noise(0.07, 0.5, 2400, 700); tone(180, 0.06, 'triangle', 0.35, 90); },
    heavy() { noise(0.14, 0.8, 1200, 220); tone(110, 0.14, 'sine', 0.7, 45); },
    block() { tone(920, 0.05, 'square', 0.16, 700); noise(0.05, 0.25, 3800, 2400); },
    whoosh() { noise(0.16, 0.3, 900, 2600); },
    special() { tone(620, 0.22, 'sawtooth', 0.25, 180); noise(0.2, 0.35, 1600, 4200); },
    jump() { noise(0.09, 0.18, 600, 1800); },
    dash() { noise(0.1, 0.22, 1400, 3200); },
    ko() { tone(70, 0.6, 'sine', 0.9, 30); noise(0.5, 0.7, 500, 90); },
    bell() { tone(880, 0.5, 'sine', 0.4); tone(1320, 0.4, 'sine', 0.22); },
    select() { tone(660, 0.07, 'triangle', 0.3, 880); },
    round() { tone(440, 0.12, 'square', 0.25, 440); tone(660, 0.2, 'square', 0.25, 660); },
  };
}
