/// <reference lib="webworker" />
/**
 * Runs on the audio thread: keeps the last 4096 microphone samples and, every 1024, measures their
 * pitch and posts it to the page. Nothing is recorded or sent anywhere.
 */
import { detectPitch } from './pitch';

declare const sampleRate: number;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(name: string, ctor: new () => AudioWorkletProcessor): void;

const SIZE = 4096;
const HOP = 1024;

class TunerProcessor extends AudioWorkletProcessor {
  private buf = new Float32Array(SIZE);
  private frame = new Float32Array(SIZE);
  private pos = 0;
  private sinceLast = 0;

  process(inputs: Float32Array[][]): boolean {
    const ch = inputs[0]?.[0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.buf[this.pos] = ch[i]!;
      this.pos = (this.pos + 1) % SIZE;
    }
    this.sinceLast += ch.length;
    if (this.sinceLast >= HOP) {
      this.sinceLast = 0;
      // unroll the ring buffer, oldest sample first
      this.frame.set(this.buf.subarray(this.pos), 0);
      this.frame.set(this.buf.subarray(0, this.pos), SIZE - this.pos);
      this.port.postMessage(detectPitch(this.frame, sampleRate));
    }
    return true;
  }
}

registerProcessor('thanuwa-tuner', TunerProcessor);
