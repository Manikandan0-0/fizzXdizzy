// Client-side helpers: decode any audio file -> mono 16kHz WAV PCM,
// send as FormData to the FastAPI /predict endpoint.

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export type Verdict = {
  decision: "ALLOW" | "BLOCK";
  confidence: number;
  latency_ms: number;
  reasons: string[];
  layer_scores: { spectral: number; biological: number; adversarial: number } | null;
  features: Record<string, number> | null;
  log_id: string | null;
};

// Light client-side waveform peak extraction for visualization
export async function getWaveformPeaks(file: Blob | ArrayBuffer, buckets = 240): Promise<number[]> {
  const buf = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  const AC = (window.AudioContext || (window as any).webkitAudioContext);
  const ctx = new AC();
  let audio: AudioBuffer;
  try {
    audio = await ctx.decodeAudioData(buf);
  } finally {
    ctx.close();
  }
  
  const samples = audio.getChannelData(0); // Just use the first channel for peaks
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

export async function intercept(opts: {
  file?: Blob;
  filename?: string;
  source?: "upload" | "mic" | "demo";
  uploadToStorage?: boolean;
}): Promise<Verdict> {
  if (!opts.file) throw new Error("No audio provided");
  if (opts.file.size === 0) throw new Error("Audio blob is empty — nothing to analyze");

  const formData = new FormData();
  let fname = opts.filename ?? "audio.wav";
  let endpoint = `${API_BASE}/predict`;

  if (opts.source === "mic") {
    // For microphone, we send the raw webm directly to the new endpoint
    fname = opts.filename?.replace(/\.[^.]+$/, ".webm") ?? "mic_recording.webm";
    formData.append("file", opts.file, fname);
    endpoint = `${API_BASE}/predict/mic`;
  } else {
    // For file uploads, we just send it to the regular endpoint.
    // Assuming backend can handle it, or it is already a supported format.
    formData.append("file", opts.file, fname);
  }

  console.log(`[VoiceGuard] Sending to FastAPI ${endpoint}:`, {
    filename: fname,
    blobSize: opts.file.size,
    blobType: opts.file.type,
    source: opts.source,
  });

  const resp = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  const data = await resp.json();
  console.log("[VoiceGuard] Raw FastAPI response:", JSON.stringify(data, null, 2));

  if (!resp.ok) {
    throw new Error(data?.detail || `Prediction failed (${resp.status})`);
  }

  let decision: "ALLOW" | "BLOCK";
  if (data.decision === "ALLOW") {
    decision = "ALLOW";
  } else if (data.decision === "BLOCK") {
    decision = "BLOCK";
  } else {
    console.warn(
      `[VoiceGuard] ⚠️ Unexpected decision value: "${data.decision}". ` +
      `Falling back to label field: "${data.label}"`
    );
    decision = data.label === "real" ? "ALLOW" : "BLOCK";
  }

  const confidence: number = typeof data.confidence === "number" ? data.confidence : 0;
  const latency_ms: number = typeof data.latency_ms === "number" ? data.latency_ms : 0;
  const reasons: string[] = Array.isArray(data.reasons) ? data.reasons : [];
  const log_id: string | null = data.id ?? null;

  console.log("[VoiceGuard] ✅ Parsed verdict:", {
    decision,
    label: data.label,
    confidence,
    raw_decision_value: data.raw_decision_value,
    latency_ms,
    reasons,
    log_id,
  });

  return {
    decision,
    confidence,
    latency_ms,
    reasons,
    layer_scores: null,
    features: null,
    log_id,
  };
}
