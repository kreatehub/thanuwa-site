import { describe, expect, it } from 'vitest';
import { centsFrom, detectPitch, nearestNote, PitchSmoother } from './pitch';

const SR = 48000;
const N = 4096;

function sine(freq: number, amp = 0.5): Float32Array {
  const f = new Float32Array(N);
  for (let i = 0; i < N; i++) f[i] = amp * Math.sin((2 * Math.PI * freq * i) / SR);
  return f;
}

/** A plucked string (Karplus-Strong), like the app's own synth: rich in harmonics. */
function plucked(freq: number, seed = 1): Float32Array {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const period = SR / freq;
  const p = Math.floor(period);
  const frac = period - p;
  const len = N + 4000;
  const d = new Float32Array(len);
  for (let i = 0; i < p + 1; i++) d[i] = rand();
  for (let i = p + 1; i < len; i++) {
    // fractional delay by linear interpolation keeps the tuning exact
    const a = d[i - p]! * (1 - frac) + d[i - p - 1]! * frac;
    const b = d[i - p + 1]! * (1 - frac) + d[i - p]! * frac;
    d[i] = 0.996 * 0.5 * (a + b);
  }
  return d.slice(3000, 3000 + N);
}

const STRINGS = [82.41, 110, 146.83, 196, 246.94, 329.63];

describe('detectPitch', () => {
  it.each(STRINGS)('finds a %s Hz sine within 2 cents', (f) => {
    const p = detectPitch(sine(f), SR)!;
    expect(Math.abs(centsFrom(p.freq, nearestNote(f).midi) - centsFrom(f, nearestNote(f).midi))).toBeLessThan(2);
    expect(p.clarity).toBeGreaterThan(0.9);
  });

  it.each(STRINGS)('finds a plucked %s Hz string within 2 cents', (f) => {
    const p = detectPitch(plucked(f), SR)!;
    // The two-point average in the loop shortens the delay by half a sample: that is its true period.
    const truth = SR / (SR / f - 0.5);
    expect(Math.abs(1200 * Math.log2(p.freq / truth))).toBeLessThan(2);
  });

  it('reads a string 20 cents sharp as sharp', () => {
    const f = 110 * 2 ** (20 / 1200);
    const n = nearestNote(detectPitch(sine(f), SR)!.freq);
    expect(n.name).toBe('A');
    expect(n.cents).toBeGreaterThan(18);
    expect(n.cents).toBeLessThan(22);
  });

  it('ignores silence and noise', () => {
    expect(detectPitch(new Float32Array(N), SR)).toBeNull();
    let s = 7;
    const noise = new Float32Array(N).map(() => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1);
    const p = detectPitch(noise, SR);
    expect(p === null || p.clarity < 0.85).toBe(true);
  });
});

describe('nearestNote', () => {
  it('names notes and octaves, with calibration', () => {
    expect(nearestNote(440)).toMatchObject({ name: 'A', octave: 4, cents: 0 });
    expect(nearestNote(82.41)).toMatchObject({ name: 'E', octave: 2 });
    expect(nearestNote(432, 432)).toMatchObject({ name: 'A', cents: 0 });
    expect(nearestNote(440, 432).cents).toBeGreaterThan(30);
  });
});

describe('PitchSmoother', () => {
  it('drops a single outlier and restarts on a new note', () => {
    const s = new PitchSmoother(5);
    [110, 110.2, 220, 110.1, 109.9].forEach((f) => s.push(f));
    expect(s.push(110)).toBeCloseTo(110, 0);
    expect(s.push(196)).toBe(196);
  });
});

describe('the app synth is in tune', () => {
  it.each([40, 45, 50, 55, 59, 64, 76])('MIDI %i sounds within 3 cents', async (midi) => {
    const { ksString } = await import('./engine');
    let s = 3;
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const buf = ksString(440 * 2 ** ((midi - 69) / 12), SR, 12000, 0.996, rand).slice(6000, 6000 + N);
    const p = detectPitch(buf, SR)!;
    expect(Math.abs(centsFrom(p.freq, midi))).toBeLessThan(3);
  });
});
