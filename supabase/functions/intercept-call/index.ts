// Spectral Integrity Voice Firewall - intercept-call edge function
// Runs DSP feature extraction on PCM audio, then asks Gemini to classify.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ---------- DSP helpers ----------

// Iterative radix-2 FFT (in-place). re/im arrays length must be power of 2.
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  // bit-reverse
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang);
    const wIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let curRe = 1;
      let curIm = 0;
      for (let k = 0; k < len / 2; k++) {
        const aRe = re[i + k];
        const aIm = im[i + k];
        const bRe = re[i + k + len / 2] * curRe - im[i + k + len / 2] * curIm;
        const bIm = re[i + k + len / 2] * curIm + im[i + k + len / 2] * curRe;
        re[i + k] = aRe + bRe;
        im[i + k] = aIm + bIm;
        re[i + k + len / 2] = aRe - bRe;
        im[i + k + len / 2] = aIm - bIm;
        const nRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nRe;
      }
    }
  }
}

function nextPow2(n: number) {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

function hann(n: number) {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
  return w;
}

function mean(a: number[]) {
  return a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
}
function stddev(a: number[]) {
  const m = mean(a);
  return Math.sqrt(mean(a.map((x) => (x - m) ** 2)));
}

// Decode a WAV (PCM 16/8/32, mono or stereo) into mono Float32 [-1,1] + sampleRate
function decodeWav(buf: ArrayBuffer): { samples: Float32Array; sampleRate: number } {
  const view = new DataView(buf);
  if (view.getUint32(0, false) !== 0x52494646 /* RIFF */) throw new Error("Not a WAV file");
  if (view.getUint32(8, false) !== 0x57415645 /* WAVE */) throw new Error("Not a WAV file");

  let offset = 12;
  let fmt: { audioFormat: number; channels: number; sampleRate: number; bitsPerSample: number } | null = null;
  let dataOffset = -1;
  let dataLen = 0;

  while (offset < view.byteLength - 8) {
    const id = view.getUint32(offset, false);
    const size = view.getUint32(offset + 4, true);
    if (id === 0x666d7420 /* "fmt " */) {
      fmt = {
        audioFormat: view.getUint16(offset + 8, true),
        channels: view.getUint16(offset + 10, true),
        sampleRate: view.getUint32(offset + 12, true),
        bitsPerSample: view.getUint16(offset + 22, true),
      };
    } else if (id === 0x64617461 /* "data" */) {
      dataOffset = offset + 8;
      dataLen = size;
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (!fmt || dataOffset < 0) throw new Error("Malformed WAV");

  const { channels, sampleRate, bitsPerSample, audioFormat } = fmt;
  const bytesPerSample = bitsPerSample / 8;
  const totalFrames = Math.floor(dataLen / (bytesPerSample * channels));
  const out = new Float32Array(totalFrames);

  for (let i = 0; i < totalFrames; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++) {
      const o = dataOffset + (i * channels + c) * bytesPerSample;
      let s = 0;
      if (audioFormat === 1 && bitsPerSample === 16) {
        s = view.getInt16(o, true) / 32768;
      } else if (audioFormat === 1 && bitsPerSample === 8) {
        s = (view.getUint8(o) - 128) / 128;
      } else if (audioFormat === 1 && bitsPerSample === 32) {
        s = view.getInt32(o, true) / 2147483648;
      } else if (audioFormat === 3 && bitsPerSample === 32) {
        s = view.getFloat32(o, true);
      } else {
        throw new Error(`Unsupported WAV format ${audioFormat} @ ${bitsPerSample}bit`);
      }
      sum += s;
    }
    out[i] = sum / channels;
  }
  return { samples: out, sampleRate };
}

// Frame the signal and compute features
function extractFeatures(samples: Float32Array, sampleRate: number) {
  // Cap to ~6 seconds for cost/latency
  const maxLen = sampleRate * 6;
  const sig = samples.length > maxLen ? samples.subarray(0, maxLen) : samples;

  const frameSize = 1024;
  const hop = 512;
  const win = hann(frameSize);
  const fftSize = nextPow2(frameSize);

  const flatness: number[] = [];
  const centroid: number[] = [];
  const rolloff: number[] = [];
  const rms: number[] = [];
  const zcr: number[] = [];
  const harmonicity: number[] = [];
  const pitches: number[] = [];

  for (let start = 0; start + frameSize <= sig.length; start += hop) {
    const re = new Float64Array(fftSize);
    const im = new Float64Array(fftSize);
    let energy = 0;
    let zc = 0;
    let prev = 0;
    for (let i = 0; i < frameSize; i++) {
      const s = sig[start + i];
      energy += s * s;
      if (i > 0 && Math.sign(s) !== Math.sign(prev) && Math.abs(s - prev) > 0.01) zc++;
      prev = s;
      re[i] = s * win[i];
    }
    rms.push(Math.sqrt(energy / frameSize));
    zcr.push(zc / frameSize);

    fft(re, im);
    const half = fftSize / 2;
    const mag = new Float64Array(half);
    let sumMag = 0;
    let logSum = 0;
    let centroidNum = 0;
    for (let k = 0; k < half; k++) {
      mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]) + 1e-12;
      sumMag += mag[k];
      logSum += Math.log(mag[k]);
      centroidNum += k * mag[k];
    }
    const geo = Math.exp(logSum / half);
    const arith = sumMag / half;
    flatness.push(geo / arith);
    centroid.push((centroidNum / sumMag) * (sampleRate / fftSize));

    // 85% rolloff
    let cum = 0;
    let ro = 0;
    const target = sumMag * 0.85;
    for (let k = 0; k < half; k++) {
      cum += mag[k];
      if (cum >= target) {
        ro = (k * sampleRate) / fftSize;
        break;
      }
    }
    rolloff.push(ro);

    // Harmonicity proxy: ratio of peak energy to mean in 80-400Hz band
    const lo = Math.floor((80 * fftSize) / sampleRate);
    const hi = Math.floor((400 * fftSize) / sampleRate);
    let peak = 0;
    let peakK = lo;
    let bandSum = 0;
    for (let k = lo; k < hi; k++) {
      bandSum += mag[k];
      if (mag[k] > peak) {
        peak = mag[k];
        peakK = k;
      }
    }
    harmonicity.push(peak / (bandSum / Math.max(1, hi - lo)));
    pitches.push((peakK * sampleRate) / fftSize);
  }

  // Pause / breath gaps: % of frames with rms below 15% of median
  const rmsSorted = [...rms].sort((a, b) => a - b);
  const med = rmsSorted[Math.floor(rmsSorted.length / 2)] || 0;
  const silenceThreshold = med * 0.15;
  const pauseRatio = rms.filter((r) => r < silenceThreshold).length / Math.max(1, rms.length);

  // Pitch jitter: stddev of pitch differences for voiced frames
  const voicedPitches = pitches.filter((p, i) => rms[i] > silenceThreshold && p > 70 && p < 400);
  const jitter = voicedPitches.length > 1 ? stddev(voicedPitches) / (mean(voicedPitches) || 1) : 0;

  // Shimmer: relative amplitude variation
  const voicedRms = rms.filter((r) => r > silenceThreshold);
  const shimmer = voicedRms.length > 1 ? stddev(voicedRms) / (mean(voicedRms) || 1) : 0;

  // Adversarial sensitivity proxy: stddev of flatness across frames
  // (Real adversarial perturbation rerun is too costly here; this approximates
  // how "uniformly synthetic" the spectrum is — low variation = suspicious.)
  const flatnessVar = stddev(flatness);

  return {
    duration_s: +(sig.length / sampleRate).toFixed(2),
    sample_rate: sampleRate,
    frames: rms.length,
    spectral_flatness_mean: +mean(flatness).toFixed(4),
    spectral_flatness_var: +flatnessVar.toFixed(4),
    spectral_centroid_hz: +mean(centroid).toFixed(1),
    spectral_rolloff_hz: +mean(rolloff).toFixed(1),
    zcr_mean: +mean(zcr).toFixed(4),
    rms_mean: +mean(rms).toFixed(4),
    harmonicity_mean: +mean(harmonicity).toFixed(3),
    pitch_mean_hz: +(mean(voicedPitches) || 0).toFixed(1),
    pitch_jitter: +jitter.toFixed(4),
    amplitude_shimmer: +shimmer.toFixed(4),
    pause_ratio: +pauseRatio.toFixed(3),
    voiced_frame_ratio: +(voicedPitches.length / Math.max(1, rms.length)).toFixed(3),
  };
}

// ---------- Gemini classifier ----------

async function classifyWithAI(features: Record<string, number>) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

  const systemPrompt = `You are the classifier inside a real-time AI voice firewall designed to detect AI-cloned / TTS / deepfake voice calls.

You receive a vector of acoustic features extracted from an audio clip. Decide if the clip is most likely a REAL human voice (ALLOW) or a SYNTHETIC / cloned voice (BLOCK).

Heuristics to apply (these are not absolute — weigh them together):
- Real human speech: moderate spectral_flatness (~0.05-0.25), high pitch_jitter (>0.015), high amplitude_shimmer (>0.05), variable spectral_flatness across time (spectral_flatness_var > 0.02), pause_ratio between 0.05 and 0.4 (natural breaths), voiced_frame_ratio 0.4-0.85, harmonicity_mean noticeably variable.
- Synthetic / TTS / cloned: very low or very high spectral_flatness with low variance, low jitter (< 0.01), low shimmer (< 0.03), very low pause_ratio (< 0.03) or unnaturally regular pauses, overly consistent harmonicity, pitch_mean fixed near a "default" TTS pitch.
- Adversarial / suspicious: extremely flat distributions, near-zero variance in any feature, unrealistic combinations (e.g. very high pitch jitter with zero shimmer).

Return strictly via the tool. Confidence is your probability (0-1) that the decision is correct. Provide 2-4 short, specific reasons referencing the feature values you weighed.`;

  const tool = {
    type: "function",
    function: {
      name: "voice_firewall_decision",
      description: "Return the firewall verdict for the given audio features.",
      parameters: {
        type: "object",
        properties: {
          decision: { type: "string", enum: ["ALLOW", "BLOCK"] },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          reasons: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 4 },
          layer_scores: {
            type: "object",
            properties: {
              spectral: { type: "number", minimum: 0, maximum: 1 },
              biological: { type: "number", minimum: 0, maximum: 1 },
              adversarial: { type: "number", minimum: 0, maximum: 1 },
            },
            required: ["spectral", "biological", "adversarial"],
            additionalProperties: false,
          },
        },
        required: ["decision", "confidence", "reasons", "layer_scores"],
        additionalProperties: false,
      },
    },
  };

  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Feature vector:\n${JSON.stringify(features, null, 2)}\n\nClassify now.`,
        },
      ],
      tools: [tool],
      tool_choice: { type: "function", function: { name: "voice_firewall_decision" } },
    }),
  });

  if (!resp.ok) {
    const t = await resp.text();
    if (resp.status === 429) throw new Error("RATE_LIMIT");
    if (resp.status === 402) throw new Error("PAYMENT_REQUIRED");
    throw new Error(`AI gateway error ${resp.status}: ${t}`);
  }

  const data = await resp.json();
  const call = data?.choices?.[0]?.message?.tool_calls?.[0];
  if (!call?.function?.arguments) throw new Error("AI returned no tool call");
  return JSON.parse(call.function.arguments);
}

// ---------- HTTP handler ----------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const t0 = performance.now();

  try {
    const body = await req.json();
    const { audio_base64, filename, source = "upload", audio_path } = body || {};

    if (!audio_base64 || typeof audio_base64 !== "string") {
      return new Response(
        JSON.stringify({ error: "audio_base64 (WAV PCM) is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Decode base64 -> ArrayBuffer
    const bin = atob(audio_base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    const { samples, sampleRate } = decodeWav(bytes.buffer);
    if (samples.length < sampleRate * 0.3) {
      return new Response(
        JSON.stringify({ error: "Audio too short (need >0.3s)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const features = extractFeatures(samples, sampleRate);
    const verdict = await classifyWithAI(features);
    const latency_ms = Math.round(performance.now() - t0);

    // Persist log
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);
    const { data: logRow } = await supabase
      .from("call_logs")
      .insert({
        filename: filename ?? null,
        decision: verdict.decision,
        confidence: verdict.confidence,
        latency_ms,
        reasons: verdict.reasons,
        features: { ...features, layer_scores: verdict.layer_scores },
        audio_path: audio_path ?? null,
        source,
      })
      .select()
      .single();

    return new Response(
      JSON.stringify({
        decision: verdict.decision,
        confidence: verdict.confidence,
        latency_ms,
        reasons: verdict.reasons,
        layer_scores: verdict.layer_scores,
        features,
        log_id: logRow?.id ?? null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("intercept-call error:", msg);
    let status = 500;
    let userMsg = msg;
    if (msg === "RATE_LIMIT") {
      status = 429;
      userMsg = "AI rate limit reached. Try again in a moment.";
    } else if (msg === "PAYMENT_REQUIRED") {
      status = 402;
      userMsg = "AI credits exhausted. Add funds in Settings → Workspace → Usage.";
    }
    return new Response(
      JSON.stringify({ error: userMsg, latency_ms: Math.round(performance.now() - t0) }),
      { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
