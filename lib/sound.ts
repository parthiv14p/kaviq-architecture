/**
 * Zero-asset procedural spatial soundscape using the Web Audio API.
 * Includes a warm compressor-leveled architectural pad, pencil friction, lake breeze,
 * shoreline ripples, hearth crackle, rain texture, and tactile sheet-turn clicks.
 */

type SpatialState = {
  t: number;
  pointerSpeed: number;
  fire: number;
  water: number;
  mist: number;
  rain: number;
};

type Engine = {
  ctx: AudioContext;
  master: GainNode;
  padGain: GainNode;
  padFilter: BiquadFilterNode;
  pencilGain: GainNode;
  windGain: GainNode;
  windFilter: BiquadFilterNode;
  waterGain: GainNode;
  rainGain: GainNode;
  nextCrackle: number;
};

let engine: Engine | null = null;
let enabled = false;
const listeners = new Set<(on: boolean) => void>();

export const isSoundOn = () => enabled;
export function subscribeSound(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function makeNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Normalized pink noise (~0.45 RMS) for rich organic air, water and paper texture
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.96300 * b1 + white * 0.2965164;
    b2 = 0.57000 * b2 + white * 1.0526913;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.22));
  }
  return buf;
}

function ensureEngine(): Engine | null {
  if (typeof window === "undefined") return null;
  if (engine) return engine;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  const ctx = new Ctor();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 14;
  comp.ratio.value = 4;
  comp.attack.value = 0.005;
  comp.release.value = 0.2;
  comp.connect(ctx.destination);

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(comp);

  const noiseBuf = makeNoiseBuffer(ctx, 4);

  // 1. Warm architectural harmonic bed (D3 + A3 + E4 + F4 subtle chord)
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 620;
  padFilter.Q.value = 0.7;
  const padGain = ctx.createGain();
  padGain.gain.value = 0.09;
  padFilter.connect(padGain).connect(master);

  const chordFreqs = [
    { hz: 146.83, type: "sine" as OscillatorType, g: 0.36 },     // D3
    { hz: 220.0, type: "sine" as OscillatorType, g: 0.28 },      // A3
    { hz: 329.63, type: "triangle" as OscillatorType, g: 0.14 }, // E4
    { hz: 349.23, type: "sine" as OscillatorType, g: 0.12 },     // F4
  ];
  for (const n of chordFreqs) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = n.type;
    osc.frequency.value = n.hz;
    g.gain.value = n.g;
    osc.connect(g).connect(padFilter);
    osc.start();
  }

  // 2. Graphite pencil on vellum paper
  const pencilSrc = ctx.createBufferSource();
  pencilSrc.buffer = noiseBuf;
  pencilSrc.loop = true;
  const pencilFilter = ctx.createBiquadFilter();
  pencilFilter.type = "bandpass";
  pencilFilter.frequency.value = 2400;
  pencilFilter.Q.value = 1.8;
  const pencilGain = ctx.createGain();
  pencilGain.gain.value = 0;
  pencilSrc.connect(pencilFilter).connect(pencilGain).connect(master);
  pencilSrc.start();

  // 3. Lakeside breeze & atmospheric mist
  const windSrc = ctx.createBufferSource();
  windSrc.buffer = noiseBuf;
  windSrc.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "lowpass";
  windFilter.frequency.value = 440;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.08;
  windSrc.connect(windFilter).connect(windGain).connect(master);
  windSrc.start();

  // 4. Water ripples (slowly modulated shoreline shimmer)
  const waterSrc = ctx.createBufferSource();
  waterSrc.buffer = noiseBuf;
  waterSrc.loop = true;
  const waterFilter = ctx.createBiquadFilter();
  waterFilter.type = "bandpass";
  waterFilter.frequency.value = 960;
  waterFilter.Q.value = 1.4;
  const waterGain = ctx.createGain();
  waterGain.gain.value = 0.03;
  const waterLfo = ctx.createOscillator();
  waterLfo.frequency.value = 0.24;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 260;
  waterLfo.connect(lfoDepth).connect(waterFilter.frequency);
  waterLfo.start();
  waterSrc.connect(waterFilter).connect(waterGain).connect(master);
  waterSrc.start();

  // 5. Rain shower texture
  const rainSrc = ctx.createBufferSource();
  rainSrc.buffer = noiseBuf;
  rainSrc.loop = true;
  const rainFilter = ctx.createBiquadFilter();
  rainFilter.type = "highpass";
  rainFilter.frequency.value = 1900;
  const rainGain = ctx.createGain();
  rainGain.gain.value = 0;
  rainSrc.connect(rainFilter).connect(rainGain).connect(master);
  rainSrc.start();

  engine = {
    ctx,
    master,
    padGain,
    padFilter,
    pencilGain,
    windGain,
    windFilter,
    waterGain,
    rainGain,
    nextCrackle: 0,
  };
  return engine;
}

function playEnableSwell(eng: Engine) {
  const now = eng.ctx.currentTime;
  [293.66, 440.0].forEach((freq, i) => {
    const osc = eng.ctx.createOscillator();
    const g = eng.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + i * 0.09);
    g.gain.setValueAtTime(0.0001, now + i * 0.09);
    g.gain.linearRampToValueAtTime(0.11, now + i * 0.09 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 1.25);
    osc.connect(g).connect(eng.master);
    osc.start(now + i * 0.09);
    osc.stop(now + i * 0.09 + 1.3);
  });
}

export async function toggleSound(force?: boolean): Promise<boolean> {
  enabled = force ?? !enabled;
  const eng = ensureEngine();
  if (eng) {
    if (enabled && eng.ctx.state === "suspended") {
      await eng.ctx.resume().catch(() => {});
    }
    eng.master.gain.setTargetAtTime(enabled ? 0.78 : 0, eng.ctx.currentTime, 0.18);
    if (enabled) {
      playSheetTick(0.9);
      playEnableSwell(eng);
    }
  }
  listeners.forEach((fn) => fn(enabled));
  return enabled;
}

/** Resume AudioContext on any explicit click if Chrome suspended it while sound is enabled. */
export function ensureSoundAwake() {
  if (enabled && engine && engine.ctx.state === "suspended") {
    void engine.ctx.resume().catch(() => {});
  }
}

function triggerFireCrackle(eng: Engine) {
  const now = eng.ctx.currentTime;
  const osc = eng.ctx.createOscillator();
  const filter = eng.ctx.createBiquadFilter();
  const g = eng.ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1350 + Math.random() * 2200, now);
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.032);
  filter.type = "bandpass";
  filter.frequency.value = 1650;
  g.gain.setValueAtTime(0.065 * (0.6 + Math.random() * 0.6), now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
  osc.connect(filter).connect(g).connect(eng.master);
  osc.start(now);
  osc.stop(now + 0.042);
}

/** Tactile paper/ruler click when crossing drawing wipes or toggling controls. */
export function playSheetTick(intensity = 1) {
  if (!enabled || !engine || engine.ctx.state !== "running") return;
  const now = engine.ctx.currentTime;
  const osc = engine.ctx.createOscillator();
  const g = engine.ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1450, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.022);
  g.gain.setValueAtTime(0.08 * intensity, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
  osc.connect(g).connect(engine.master);
  osc.start(now);
  osc.stop(now + 0.028);
}

/** Continuously adapts spatial sound layers to the architectural story & pointer. */
export function updateSpatialAudio(s: SpatialState) {
  if (!enabled || !engine || engine.ctx.state !== "running") return;
  const now = engine.ctx.currentTime;

  const onPencil = s.t < 0.24 ? 1 - s.t / 0.24 : 0;
  const pencilAmp = Math.min(0.22, s.pointerSpeed * 0.14) * onPencil;
  engine.pencilGain.gain.setTargetAtTime(pencilAmp, now, 0.05);

  // Subtle ambient breeze (gentler indoors in Hall/Table/Rest)
  const indoor = s.t > 4.95 && s.t < 5.56 ? 0.35 : s.t > 5.82 && s.t < 6.02 ? 0.45 : 1;
  const windAmp = (0.075 + s.mist * 0.08 + s.rain * 0.05) * indoor;
  engine.windGain.gain.setTargetAtTime(windAmp, now, 0.25);
  engine.windFilter.frequency.setTargetAtTime(360 + s.mist * 220 + s.rain * 280, now, 0.3);

  // Shoreline water ripples
  const waterAmp = (0.03 + 0.11 * s.water + 0.05 * s.rain) * (s.t > 0.8 && s.t < 5.5 ? 0.25 : 1);
  engine.waterGain.gain.setTargetAtTime(waterAmp, now, 0.25);

  // Architectural harmonic pad opens subtly inside Section, Hall, and Closing
  const openFilter = s.t > 4.0 && s.t < 6.05 ? 920 : s.t > 6.0 ? 780 : 540;
  const padAmp = s.t > 4.0 && s.t < 5.36 ? 0.13 : 0.085;
  engine.padGain.gain.setTargetAtTime(padAmp, now, 0.35);
  engine.padFilter.frequency.setTargetAtTime(openFilter, now, 0.45);

  // Rain shower
  engine.rainGain.gain.setTargetAtTime(s.rain * 0.18 * (indoor === 1 ? 1 : 0.38), now, 0.25);

  // Hearth fire crackle inside Hall
  if (s.fire > 0.2 && now >= engine.nextCrackle) {
    triggerFireCrackle(engine);
    engine.nextCrackle = now + 0.08 + Math.random() * 0.26;
  }
}
