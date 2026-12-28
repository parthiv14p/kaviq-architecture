/**
 * Zero-asset procedural spatial soundscape using the Web Audio API.
 * Muted by default; activates smoothly when the visitor toggles Sound ON.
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
  pencilGain: GainNode;
  windGain: GainNode;
  windFilter: BiquadFilterNode;
  waterGain: GainNode;
  waterLfo: OscillatorNode;
  hallGain: GainNode;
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

function makeNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-ish tilt for organic paper, wind and water texture
    last = 0.92 * last + 0.08 * white;
    data[i] = last * 3.2 + white * 0.25;
  }
  return buf;
}

function ensureEngine(): Engine | null {
  if (typeof window === "undefined") return null;
  if (engine) return engine;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  const ctx = new Ctor();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const noiseBuf = makeNoiseBuffer(ctx, 4);

  // 1. Graphite pencil on vellum paper
  const pencilSrc = ctx.createBufferSource();
  pencilSrc.buffer = noiseBuf;
  pencilSrc.loop = true;
  const pencilFilter = ctx.createBiquadFilter();
  pencilFilter.type = "bandpass";
  pencilFilter.frequency.value = 2600;
  pencilFilter.Q.value = 2.4;
  const pencilGain = ctx.createGain();
  pencilGain.gain.value = 0;
  pencilSrc.connect(pencilFilter).connect(pencilGain).connect(master);
  pencilSrc.start();

  // 2. Lakeside breeze & atmospheric mist
  const windSrc = ctx.createBufferSource();
  windSrc.buffer = noiseBuf;
  windSrc.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "lowpass";
  windFilter.frequency.value = 340;
  const windGain = ctx.createGain();
  windGain.gain.value = 0;
  windSrc.connect(windFilter).connect(windGain).connect(master);
  windSrc.start();

  // 3. Water ripples (modulated high-band shimmer)
  const waterSrc = ctx.createBufferSource();
  waterSrc.buffer = noiseBuf;
  waterSrc.loop = true;
  const waterFilter = ctx.createBiquadFilter();
  waterFilter.type = "bandpass";
  waterFilter.frequency.value = 980;
  waterFilter.Q.value = 1.6;
  const waterGain = ctx.createGain();
  waterGain.gain.value = 0;
  const waterLfo = ctx.createOscillator();
  waterLfo.frequency.value = 0.22;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 220;
  waterLfo.connect(lfoDepth).connect(waterFilter.frequency);
  waterLfo.start();
  waterSrc.connect(waterFilter).connect(waterGain).connect(master);
  waterSrc.start();

  // 4. Hall acoustic resonance (D3 + A3 soft architectural tone)
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = "sine";
  osc2.type = "sine";
  osc1.frequency.value = 146.83; // D3
  osc2.frequency.value = 220.0; // A3
  const hallGain = ctx.createGain();
  hallGain.gain.value = 0;
  osc1.connect(hallGain);
  osc2.connect(hallGain);
  hallGain.connect(master);
  osc1.start();
  osc2.start();

  // 5. Rain shimmer
  const rainSrc = ctx.createBufferSource();
  rainSrc.buffer = noiseBuf;
  rainSrc.loop = true;
  const rainFilter = ctx.createBiquadFilter();
  rainFilter.type = "highpass";
  rainFilter.frequency.value = 2200;
  const rainGain = ctx.createGain();
  rainGain.gain.value = 0;
  rainSrc.connect(rainFilter).connect(rainGain).connect(master);
  rainSrc.start();

  engine = {
    ctx,
    master,
    pencilGain,
    windGain,
    windFilter,
    waterGain,
    waterLfo,
    hallGain,
    rainGain,
    nextCrackle: 0,
  };
  return engine;
}

export async function toggleSound(): Promise<boolean> {
  enabled = !enabled;
  const eng = ensureEngine();
  if (eng) {
    if (enabled && eng.ctx.state === "suspended") {
      await eng.ctx.resume().catch(() => {});
    }
    eng.master.gain.setTargetAtTime(enabled ? 0.42 : 0, eng.ctx.currentTime, 0.22);
    if (enabled) playSheetTick(0.8);
  }
  listeners.forEach((fn) => fn(enabled));
  return enabled;
}

function triggerFireCrackle(eng: Engine) {
  const now = eng.ctx.currentTime;
  const osc = eng.ctx.createOscillator();
  const filter = eng.ctx.createBiquadFilter();
  const g = eng.ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1400 + Math.random() * 2400, now);
  osc.frequency.exponentialRampToValueAtTime(280, now + 0.028);
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  g.gain.setValueAtTime(0.022 * (0.5 + Math.random() * 0.7), now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
  osc.connect(filter).connect(g).connect(eng.master);
  osc.start(now);
  osc.stop(now + 0.035);
}

/** Tactile paper/ruler click when crossing drawing wipes or toggling controls. */
export function playSheetTick(intensity = 1) {
  if (!enabled || !engine || engine.ctx.state !== "running") return;
  const now = engine.ctx.currentTime;
  const osc = engine.ctx.createOscillator();
  const g = engine.ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1550, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.018);
  g.gain.setValueAtTime(0.032 * intensity, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
  osc.connect(g).connect(engine.master);
  osc.start(now);
  osc.stop(now + 0.022);
}

/** Continuously adapts spatial sound layers to the architectural story & pointer. */
export function updateSpatialAudio(s: SpatialState) {
  if (!enabled || !engine || engine.ctx.state !== "running") return;
  const now = engine.ctx.currentTime;
  const onPencil = s.t < 0.24 ? 1 - s.t / 0.24 : 0;
  const pencilAmp = Math.min(0.06, s.pointerSpeed * 0.05) * onPencil;
  engine.pencilGain.gain.setTargetAtTime(pencilAmp, now, 0.05);

  // Subtle air & lake wind (stronger outdoors, hushed inside Hall/Table/Rest)
  const indoor = s.t > 4.95 && s.t < 5.56 ? 0.25 : s.t > 5.82 && s.t < 6.02 ? 0.35 : 1;
  const windAmp = (0.04 + s.mist * 0.04 + s.rain * 0.03) * indoor;
  engine.windGain.gain.setTargetAtTime(windAmp, now, 0.25);
  engine.windFilter.frequency.setTargetAtTime(280 + s.mist * 180 + s.rain * 220, now, 0.3);

  // Shoreline water ripples
  const waterAmp = (0.028 * s.water + 0.015 * s.rain) * (s.t > 0.8 && s.t < 5.5 ? 0.2 : 1);
  engine.waterGain.gain.setTargetAtTime(waterAmp, now, 0.25);

  // Double-height Hall architectural drone during Section & Hall
  const inSectionOrHall = (s.t > 4.05 && s.t < 4.95) || (s.t > 5.05 && s.t < 5.34);
  engine.hallGain.gain.setTargetAtTime(inSectionOrHall ? 0.024 : 0.0, now, 0.45);

  // Rain shimmer
  engine.rainGain.gain.setTargetAtTime(s.rain * 0.055 * (indoor === 1 ? 1 : 0.35), now, 0.25);

  // Hearth fire crackle inside Hall
  if (s.fire > 0.25 && now >= engine.nextCrackle) {
    triggerFireCrackle(engine);
    engine.nextCrackle = now + 0.09 + Math.random() * 0.32;
  }
}
