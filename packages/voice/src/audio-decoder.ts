import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { UnsupportedAudioFormatError } from './errors';

export const SAMPLE_RATE = 16_000;

export type AudioFormat = 'wav' | 'webm' | 'ogg' | 'mp3' | 'mp4';

const SILENCE_RMS_THRESHOLD = 0.005;

export function detectAudioFormat(buffer: Buffer): AudioFormat | undefined {
  if (buffer.length < 12) return undefined;

  const ascii = (start: number, end: number) =>
    buffer.subarray(start, end).toString('latin1');

  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'wav';
  if (buffer.readUInt32BE(0) === 0x1a45dfa3) return 'webm';
  if (ascii(0, 4) === 'OggS') return 'ogg';
  if (ascii(4, 8) === 'ftyp') return 'mp4';
  if (ascii(0, 3) === 'ID3') return 'mp3';
  if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) return 'mp3';
  return undefined;
}

export async function decodeToPcm(buffer: Buffer): Promise<Float32Array> {
  if (!ffmpegPath) {
    throw new Error('ffmpeg binary is not available for this platform');
  }

  const inputPath = path.join(tmpdir(), `jarvis-voice-${randomUUID()}`);
  await writeFile(inputPath, buffer);

  try {
    const pcm = await runFfmpeg(ffmpegPath, [
      '-hide_banner',
      '-loglevel', 'error',
      '-i', inputPath,
      '-ac', '1',
      '-ar', String(SAMPLE_RATE),
      '-f', 'f32le',
      'pipe:1',
    ]);
    const aligned = new Uint8Array(pcm).buffer;
    return new Float32Array(aligned, 0, Math.floor(pcm.length / 4));
  } finally {
    await rm(inputPath, { force: true });
  }
}

export function isSilent(samples: Float32Array): boolean {
  let sumOfSquares = 0;
  for (const sample of samples) {
    sumOfSquares += sample * sample;
  }
  const rms = Math.sqrt(sumOfSquares / samples.length);
  return rms < SILENCE_RMS_THRESHOLD;
}

export function encodeWav(samples: Float32Array, sampleRate: number): Buffer {
  const dataSize = samples.length * 2;
  const wav = Buffer.alloc(44 + dataSize);

  wav.write('RIFF', 0, 'latin1');
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write('WAVE', 8, 'latin1');
  wav.write('fmt ', 12, 'latin1');
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36, 'latin1');
  wav.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    wav.writeInt16LE(Math.round(clamped * 0x7fff), 44 + i * 2);
  }
  return wav;
}

function runFfmpeg(binary: string, args: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { windowsHide: true });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];

    child.stdout.on('data', (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => stderr.push(chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve(Buffer.concat(stdout));
        return;
      }
      const details = Buffer.concat(stderr).toString().trim();
      reject(
        new UnsupportedAudioFormatError('Audio could not be decoded', {
          cause: new Error(details || `ffmpeg exited with code ${code}`),
        }),
      );
    });
  });
}
