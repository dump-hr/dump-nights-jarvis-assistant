import { getAudioContext } from '@/helpers';
import { useRef, useState } from 'react';

const START_DELAY = 0.15;

interface Playback {
  sources: Set<AudioBufferSourceNode>;
  stopped: boolean;
  received: boolean;
}

const toSamples = (bytes: Uint8Array) => {
  const samples = new Int16Array(bytes.slice().buffer);
  const floats = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) floats[i] = samples[i] / 32768;
  return floats;
};

export const usePlayer = () => {
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const current = useRef<Playback | null>(null);

  const finish = (playback: Playback) => {
    if (current.current !== playback) return;
    current.current = null;
    setAnalyser(null);
  };

  const playStream = async (
    stream: ReadableStream<Uint8Array>,
    sampleRate: number,
    shouldContinue: () => boolean = () => true,
  ) => {
    const context = getAudioContext();
    if (context.state === 'suspended') await context.resume();

    const output = context.createAnalyser();
    output.connect(context.destination);

    const playback: Playback = {
      sources: new Set(),
      stopped: false,
      received: false,
    };
    current.current = playback;

    const reader = stream.getReader();
    let leftover: Uint8Array | null = null;
    let nextStart = 0;

    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (playback.stopped || !shouldContinue()) {
          await reader.cancel();
          break;
        }

        let bytes = value;
        if (leftover) {
          bytes = new Uint8Array(leftover.length + value.length);
          bytes.set(leftover);
          bytes.set(value, leftover.length);
        }
        const usable = bytes.length - (bytes.length % 2);
        leftover = usable < bytes.length ? bytes.slice(usable) : null;
        if (!usable) continue;

        const samples = toSamples(bytes.subarray(0, usable));
        const buffer = context.createBuffer(1, samples.length, sampleRate);
        buffer.copyToChannel(samples, 0);

        const node = context.createBufferSource();
        node.buffer = buffer;
        node.connect(output);

        if (!playback.received) {
          playback.received = true;
          nextStart = context.currentTime + START_DELAY;
          setAnalyser(output);
        }
        nextStart = Math.max(nextStart, context.currentTime);
        node.start(nextStart);
        nextStart += buffer.duration;

        playback.sources.add(node);
        node.onended = () => {
          playback.sources.delete(node);
          if (!playback.sources.size && playback.stopped) finish(playback);
        };
      }
    } finally {
      playback.stopped = true;
      if (!playback.sources.size) finish(playback);
    }
  };

  const stop = () => {
    const playback = current.current;
    if (!playback) return;
    playback.stopped = true;
    playback.sources.forEach((node) => node.stop());
    finish(playback);
  };

  return { isPlaying: analyser !== null, analyser, playStream, stop };
};
