/**
 * WebAudio sound for the cover games. A few events use small CC0 samples
 * (public/audio/sfx, see CREDITS.md); everything else — and any sample that
 * hasn't loaded yet — falls back to a tiny synth.
 * The AudioContext is created lazily on the first sound, which only ever
 * happens after the visitor has pressed/tapped to play; samples are fetched then too.
 */

export type SfxName =
  | "start" | "jump" | "point" | "hit" | "eat" | "turn" | "paddle" | "wall" | "brick"
  | "shoot" | "explode" | "pop" | "march" | "life" | "level" | "thrust" | "collect"
  | "gameover" | "best" | "land" | "duck" | "whoosh" | "era";
export type Sfx = (name: SfxName, arg?: number) => void;

const KEY = "cover-sound";
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

/** sample file (in /audio/sfx), its playback level, and optional pitch from the sfx arg */
type Sample = { file: string; vol: number; rate?: (arg: number) => number };
const SAMPLES: Partial<Record<SfxName, Sample>> = {
  start: { file: "start", vol: 0.8 },
  jump: { file: "jump", vol: 0.55 },
  land: { file: "land", vol: 0.9 },
  point: { file: "point", vol: 0.7 },
  hit: { file: "hit", vol: 0.9 },
  era: { file: "era", vol: 0.6 },
  gameover: { file: "gameover", vol: 0.7 },
  best: { file: "best", vol: 0.9 },
  // snake, cave, breakout, invaders, asteroids (turn / march / thrust stay synth: they fire constantly)
  eat: { file: "eat", vol: 0.8 },
  collect: { file: "collect", vol: 0.8 },
  shoot: { file: "shoot", vol: 0.35 },
  explode: { file: "explode", vol: 0.6 },
  pop: { file: "pop", vol: 0.6 },
  life: { file: "life", vol: 0.9 },
  level: { file: "level", vol: 0.8 },
  paddle: { file: "paddle", vol: 0.6 },
  wall: { file: "wall", vol: 0.45 },
  brick: { file: "brick", vol: 0.55, rate: (row) => 1 + row * 0.08 },
};
const buffers: Partial<Record<SfxName, AudioBuffer>> = {};

/** bytes (~50 KB total) are fetched when the game cover loads, so the first tap already has them */
const raw = typeof window === "undefined" ? [] : (Object.entries(SAMPLES) as [SfxName, Sample][]).map(
  ([name, s]) => [name, fetch(`/audio/sfx/${s.file}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))] as const,
);
raw.forEach(([, p]) => p.catch(() => { /* keep the synth fallback */ }));

function loadSamples(a: AudioContext) {
  for (const [name, bytes] of raw) {
    bytes
      .then((b) => a.decodeAudioData(b.slice(0)))
      .then((buf) => { buffers[name] = buf; })
      .catch(() => { /* keep the synth fallback */ });
  }
}

function sample(a: AudioContext, name: SfxName, arg: number) {
  const buf = buffers[name];
  if (!buf) return false;
  const src = a.createBufferSource(), g = a.createGain();
  src.buffer = buf;
  const def = SAMPLES[name];
  g.gain.value = def?.vol ?? 0.7;
  if (def?.rate) src.playbackRate.value = def.rate(arg);
  src.connect(g).connect(master!);
  src.start();
  return true;
}
let muted = (() => { try { return localStorage.getItem(KEY) === "off"; } catch { return false; } })();

const listeners = new Set<() => void>();
export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem(KEY, m ? "off" : "on"); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
}
export function onMuteChange(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

function ctx() {
  if (typeof window === "undefined") return null;
  if (!ac) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let n = 0; n < d.length; n++) d[n] = Math.random() * 2 - 1;
    loadSamples(ac);
  }
  if (ac.state === "suspended") void ac.resume();
  return ac;
}

type Tone = { f0: number; f1?: number; dur: number; vol?: number; type?: OscillatorType; delay?: number };

function tone(a: AudioContext, { f0, f1 = f0, dur, vol = 0.12, type = "square", delay = 0 }: Tone) {
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(a: AudioContext, dur: number, vol: number, from: number, to: number, delay = 0) {
  const t = a.currentTime + delay;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf;
  f.type = "lowpass";
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master!);
  s.start(t);
  s.stop(t + dur + 0.02);
}

const notes = (a: AudioContext, fs: number[], step: number, vol = 0.1, type: OscillatorType = "square") =>
  fs.forEach((f, k) => tone(a, { f0: f, dur: step * 1.1, vol, type, delay: k * step }));

const MARCH = [98, 87, 78, 73];

/** one short fanfare per dino era: cretaceous → stone age → industrial → AI age → future */
const ERA_TUNES: { fs: number[]; type: OscillatorType }[] = [
  { fs: [392, 523, 659], type: "triangle" },
  { fs: [196, 262, 330, 392], type: "triangle" },
  { fs: [330, 415, 494, 659], type: "square" },
  { fs: [523, 784, 1047, 1568], type: "sine" },
  { fs: [659, 988, 1319, 1976], type: "sawtooth" },
];

/** call from a pointerup / click so iOS Safari lets the AudioContext start */
export function unlock() {
  if (!muted) ctx();
}

export const play: Sfx = (name, arg = 0) => {
  if (muted) return;
  const a = ctx();
  if (!a) return;
  if (sample(a, name, arg)) return;
  switch (name) {
    case "start": notes(a, [660, 990], 0.06, 0.08); break;
    case "jump": tone(a, { f0: 360, f1: 760, dur: 0.12, vol: 0.09 }); break;
    case "point": notes(a, [880, 1320], 0.07, 0.07); break;
    case "hit": noise(a, 0.3, 0.3, 1400, 120); tone(a, { f0: 220, f1: 55, dur: 0.3, vol: 0.12, type: "sawtooth" }); break;
    case "eat": tone(a, { f0: 520, f1: 1040, dur: 0.08, vol: 0.1, type: "triangle" }); tone(a, { f0: 780, f1: 1560, dur: 0.08, vol: 0.08, type: "triangle", delay: 0.06 }); break;
    case "turn": tone(a, { f0: 200, dur: 0.03, vol: 0.035 }); break;
    case "paddle": tone(a, { f0: 440, f1: 520, dur: 0.06, vol: 0.09 }); break;
    case "wall": tone(a, { f0: 260, dur: 0.04, vol: 0.05 }); break;
    case "brick": tone(a, { f0: 520 + arg * 110, dur: 0.07, vol: 0.08 }); break;
    case "shoot": tone(a, { f0: 1100, f1: 240, dur: 0.09, vol: 0.045 }); break;
    case "explode": noise(a, 0.35, 0.28, 2400, 160); break;
    case "pop": noise(a, 0.14, 0.18, 3000, 400); tone(a, { f0: 300, f1: 120, dur: 0.1, vol: 0.05 }); break;
    case "march": tone(a, { f0: MARCH[arg % 4], dur: 0.09, vol: 0.13, type: "square" }); break;
    case "life": tone(a, { f0: 480, f1: 90, dur: 0.45, vol: 0.12, type: "sawtooth" }); noise(a, 0.3, 0.15, 1800, 200); break;
    case "level": notes(a, [523, 659, 784, 1047], 0.07, 0.08); break;
    case "thrust": noise(a, 0.09, 0.05, 700, 300); break;
    case "collect": tone(a, { f0: 1200, f1: 1900, dur: 0.1, vol: 0.07, type: "sine" }); tone(a, { f0: 1800, f1: 2600, dur: 0.1, vol: 0.05, type: "sine", delay: 0.07 }); break;
    case "gameover": notes(a, [392, 330, 262, 196], 0.13, 0.09, "triangle"); break;
    case "land": noise(a, 0.06, 0.12, 500, 80); tone(a, { f0: 120, f1: 60, dur: 0.06, vol: 0.06, type: "sine" }); break;
    case "duck": noise(a, 0.08, 0.06, 2200, 500); break;
    case "whoosh": noise(a, 0.18, 0.07, 600, 2600); break;
    case "era": {
      const tune = ERA_TUNES[arg % ERA_TUNES.length];
      notes(a, tune.fs, 0.09, tune.type === "sawtooth" ? 0.05 : 0.08, tune.type);
      break;
    }
    case "best": notes(a, [523, 659, 784, 1047, 784, 1047], 0.08, 0.09); break;
  }
};
