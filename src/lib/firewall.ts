// Client-side helpers: decode any audio file -> mono 16kHz WAV PCM, base64 encode,
// and POST to the intercept-call edge function.

import { supabase } from "@/integrations/supabase/client";

const TARGET_SR = 16000;
const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/intercept-call`;

export type Verdict = {
  decision: "ALLOW" | "BLOCK";
  confidence: number;
  latency_ms: number;
  reasons: string[];
  layer_scores: { spectral: number; biological: number; adversarial: number };
  features: Record<string, number>;
  log_id: string | null;
};

// Decode any browser-supported audio (wav/mp3/m4a/webm) into mono Float32Array
export async function decodeAudioToMono(file: Blob | ArrayBuffer): Promise<{
  samples: Float32Array;
  sampleRate: number;
}> {
  const buf = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
  const ctx = new AC();
  try {
    const audio = await ctx.decodeAudioData(buf.slice(0));
    const len = audio.length;
    const out = new Float32Array(len);
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const data = audio.getChannelData(c);
      for (let i = 0; i < len; i++) out[i] += data[i];
    }
    for (let i = 0; i < len; i++) out[i] /= audio.numberOfChannels;
    return { samples: out, sampleRate: audio.sampleRate };
  } finally {
    ctx.close();
  }
}

function resample(input: Float32Array, srIn: number, srOut: number): Float32Array {
  if (srIn === srOut) return input;
  const ratio = srIn / srOut;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const idx = i * ratio;
    const i0 = Math.floor(idx);
    const i1 = Math.min(input.length - 1, i0 + 1);
    const frac = idx - i0;
    out[i] = input[i0] * (1 - frac) + input[i1] * frac;
  }
  return out;
}

// Encode mono Float32 PCM to a 16-bit WAV ArrayBuffer
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);

  const writeStr = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let off = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    off += 2;
  }
  return buf;
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(bin);
}

export async function prepareWav(file: Blob | ArrayBuffer): Promise<{ wavBuffer: ArrayBuffer; durationMs: number }> {
  const { samples, sampleRate } = await decodeAudioToMono(file);
  const resampled = resample(samples, sampleRate, TARGET_SR);
  // Cap to 8 seconds for fast inference
  const capped = resampled.length > TARGET_SR * 8 ? resampled.subarray(0, TARGET_SR * 8) : resampled;
  return {
    wavBuffer: encodeWav(capped, TARGET_SR),
    durationMs: Math.round((capped.length / TARGET_SR) * 1000),
  };
}

export async function intercept(opts: {
  file?: Blob;
  filename?: string;
  source?: "upload" | "mic" | "demo";
  uploadToStorage?: boolean;
}): Promise<Verdict> {
  if (!opts.file) throw new Error("No audio provided");

  const { wavBuffer } = await prepareWav(opts.file);
  let audioPath: string | null = null;

  if (opts.uploadToStorage) {
    const path = `calls/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.wav`;
    const { error } = await supabase.storage
      .from("call-audio")
      .upload(path, new Blob([wavBuffer], { type: "audio/wav" }), {
        contentType: "audio/wav",
        upsert: false,
      });
    if (!error) audioPath = path;
  }

  const audio_base64 = arrayBufferToBase64(wavBuffer);

  const resp = await fetch(FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({
      audio_base64,
      filename: opts.filename ?? "stream.wav",
      source: opts.source ?? "upload",
      audio_path: audioPath,
    }),
  });

  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.error || `Interception failed (${resp.status})`);
  }
  return data as Verdict;
}

// Light client-side waveform peak extraction for visualization
export async function getWaveformPeaks(file: Blob, buckets = 240): Promise<number[]> {
  const { samples } = await decodeAudioToMono(file);
  const step = Math.floor(samples.length / buckets);
  const peaks: number[] = [];
  for (let i = 0; i < buckets; i++) {
    let max = 0;
    const start = i * step;
    const end = Math.min(samples.length, start + step);
    for (let j = start; j < end; j++) {
      const a = Math.abs(samples[j]);
      if (a > max) max = a;
    }
    peaks.push(max);
  }
  return peaks;
}
