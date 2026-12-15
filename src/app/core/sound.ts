import { signal } from '@angular/core';

/** Sonidos hechos con el navegador, sin archivos: se pueden silenciar y la preferencia queda en este celular. */
const KEY = 'dl-sonido';
export const soundOn = signal(localStorage.getItem(KEY) !== 'no');
export function toggleSound(): void {
  soundOn.update(v => !v);
  localStorage.setItem(KEY, soundOn() ? 'si' : 'no');
  if (soundOn()) play('pop');
}

let ctx: AudioContext | undefined;
const audio = (): AudioContext | undefined => {
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); return ctx; } catch { return undefined; }
};

function tone(a: AudioContext, freq: number[], at: number, len: number, type: OscillatorType = 'sine', vol = .16): void {
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq[0], t);
  freq.slice(1).forEach((f, i) => o.frequency.linearRampToValueAtTime(f, t + len * (i + 1) / (freq.length - 1)));
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + .02);
  g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + len + .05);
}

function noise(a: AudioContext, len: number, from: number, to: number, vol = .12): void {
  const buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
  src.buffer = buf; f.type = 'lowpass';
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * .4); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export type Sound = 'pop' | 'boom' | 'chime' | 'meow' | 'waves' | 'fanfare' | 'kiss';
export function play(sound: Sound): void {
  if (!soundOn()) return;
  const a = audio();
  if (!a) return;
  switch (sound) {
    case 'pop': tone(a, [520, 880], 0, .12, 'triangle'); break;
    case 'boom': tone(a, [160, 45], 0, .35, 'sine', .35); noise(a, .3, 2000, 200, .08); break;
    case 'chime': [784, 988, 1319].forEach((f, i) => tone(a, [f], i * .09, .5, 'sine', .12)); break;
    case 'meow': tone(a, [620, 980, 760, 520], 0, .55, 'sawtooth', .05); tone(a, [1240, 1960, 1520, 1040], 0, .55, 'sine', .04); break;
    case 'waves': noise(a, 1.6, 400, 1800, .1); break;
    case 'fanfare': [523, 659, 784, 1047].forEach((f, i) => tone(a, [f], i * .12, i === 3 ? .6 : .2, 'triangle', .14)); break;
    case 'kiss': tone(a, [1800, 2600], 0, .08, 'sine', .1); tone(a, [2400, 1200], .09, .08, 'sine', .08); break;
  }
}
