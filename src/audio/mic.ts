import { audio } from './engine';
import { detectPitch, type Pitch } from './pitch';
import workletUrl from './tuner.worklet.ts?worker&url';

export type MicProblem = 'denied' | 'nomic' | 'unsupported';

export interface MicSession {
  stop: () => void;
}

/**
 * Listens to the microphone and reports pitch readings about 45 times a second. Uses an
 * AudioWorklet where the browser has one (all current browsers), else an AnalyserNode.
 * The sound never leaves the device.
 */
export async function listen(onPitch: (p: Pitch | null) => void): Promise<MicSession> {
  if (!navigator.mediaDevices?.getUserMedia) throw 'unsupported' satisfies MicProblem;
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // Voice processing smears pitch; turn it off where the browser allows.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (e) {
    const name = (e as DOMException)?.name;
    throw (name === 'NotFoundError' || name === 'OverconstrainedError' ? 'nomic' : 'denied') satisfies MicProblem;
  }
  const c = audio();
  const source = c.createMediaStreamSource(stream);
  let cleanup: () => void;

  try {
    await c.audioWorklet.addModule(workletUrl);
    const node = new AudioWorkletNode(c, 'thanuwa-tuner', { numberOfInputs: 1, numberOfOutputs: 0 });
    node.port.onmessage = (e: MessageEvent<Pitch | null>) => onPitch(e.data);
    source.connect(node);
    cleanup = () => {
      node.port.onmessage = null;
      source.disconnect();
    };
  } catch {
    const analyser = c.createAnalyser();
    analyser.fftSize = 4096;
    source.connect(analyser);
    const frame = new Float32Array(analyser.fftSize);
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(frame);
      onPitch(detectPitch(frame, c.sampleRate));
    }, 40);
    cleanup = () => {
      clearInterval(timer);
      source.disconnect();
    };
  }
  return {
    stop: () => {
      cleanup();
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
