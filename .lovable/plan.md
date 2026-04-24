## Spectral Integrity Voice Firewall — Build Plan

A dark, cyber-themed dashboard that intercepts uploaded or live-mic audio, runs a real feature-extraction + AI classification pipeline on the backend, and returns ALLOW / BLOCK with confidence, latency, and human-readable reasons.

### Honest scope

- **Backend ML** = Lovable Cloud edge function that extracts real DSP features in Deno and uses **Gemini (via Lovable AI Gateway)** as the classifier. Not a trained ASVspoof CNN — disclosed in the UI as "AI-assisted heuristic firewall (demo)".
- **Latency target**: spec asks for <200ms. Realistic with a hosted LLM call is ~800–2000ms. UI will display the true measured latency. The <200ms badge will only light up if the backend genuinely returns under 200ms (it usually won't with the AI hop). I won't fake the number.
- **No FastAPI / Python / PyTorch / WebSocket server** — those don't run in this environment.

### Architecture

```text
 ┌─────────────────────────┐        ┌──────────────────────────────┐
 │  React Dashboard        │  POST  │  Edge Function               │
 │  - Upload .wav/.mp3     │ ─────▶ │  /intercept-call             │
 │  - Live mic (3s slices) │        │  1. Decode audio (WAV PCM)   │
 │  - Waveform + heatmap   │        │  2. Extract features:        │
 │  - BLOCK / ALLOW status │        │     spectral / bio / adv     │
 │  - Confidence, latency  │ ◀───── │  3. Gemini classify          │
 │  - Call log table       │  JSON  │  4. Return decision+reasons  │
 └─────────────────────────┘        │  5. Insert row in call_logs  │
                                    └──────────────────────────────┘
                                              │
                                              ▼
                                    ┌──────────────────────┐
                                    │ Supabase: call_logs  │
                                    └──────────────────────┘
```

### Feature pipeline (runs in the edge function, in Deno)

1. **Spectral layer** — FFT per frame, then: spectral flatness (synthetic voices skew flat), centroid, rolloff, harmonic smoothness, MFCC-style mel-band energies.
2. **Biological layer** — RMS envelope → pause/breath gap stats; autocorrelation pitch tracking → jitter & shimmer; micro-tremor variance.
3. **Adversarial layer** — re-extract features after a tiny additive-noise perturbation; sensitivity delta becomes an "adversarial robustness" score.

The feature vector + short summary are sent to Gemini with a strict JSON schema asking for `{decision: "ALLOW"|"BLOCK", confidence: 0–1, reasons: string[]}`.

### Pages & components

- `/` — main dashboard
  - **Top bar**: "SPECTRAL INTEGRITY • Voice Firewall" + status pill
  - **Left panel — Source**: file uploader, live-mic toggle (3-second rolling capture), "Run interception" button
  - **Center panel — Live analysis**: waveform canvas with confidence-heatmap overlay (color per frame from spectral score), real-time latency counter
  - **Right panel — Verdict**: huge BLOCKED (red) / CONNECTED (green) / INTERCEPTING (amber) state, confidence %, measured latency ms, bullet-list reasons
- `/demo` — split-screen Scammer ↔ Victim simulation
  - Left: "Scammer" card playing the chosen sample with synthetic waveform
  - Right: "Victim" phone screen that shows ringing → intercepting → 🚨 BLOCKED or ✅ CONNECTED
- `/logs` — paginated table of past intercepts (timestamp, filename, decision, confidence, latency, top reason)
- `/api-guide` — static page documenting the `/intercept-call` endpoint shape for "telecom integration"

### Backend (Lovable Cloud)

- Edge function `intercept-call`
  - Input: multipart upload OR base64 audio + sample rate
  - WAV decoder in Deno (mp3 → ask client to decode to PCM via WebAudio before upload, keeps function light)
  - Feature extraction (~20–40ms frames, Hann window, radix-2 FFT)
  - Gemini call via `https://ai.gateway.lovable.dev` with JSON-mode + structured output
  - Returns `{decision, confidence, latency_ms, reasons, features}`
  - Inserts into `call_logs`
- Storage bucket `call-audio` (private) for uploaded clips, signed URLs for log playback
- Table `call_logs` (id, created_at, filename, decision, confidence, latency_ms, reasons jsonb, features jsonb, audio_path) with public-read RLS for the demo (no auth in this build)

### Design

- Dark cyber theme: near-black background, neon-cyan primary, neon-red for BLOCK, neon-green for ALLOW, amber for processing
- Monospace accents (JetBrains Mono) for metrics, Inter for UI
- Subtle scanline + grid background, glow on verdict cards
- All colors as HSL tokens in `index.css`; semantic Tailwind tokens (no hardcoded colors in components)

### Out of scope (explicit)

- No real trained deepfake CNN
- No telecom SIP/RTP integration — `/intercept-call` is a mock HTTP endpoint as specified
- No <200ms guarantee — real latency shown
- No user auth (demo app, single shared log)

### Deliverables

1. Dashboard, demo, logs, api-guide pages
2. `intercept-call` edge function with real DSP + Gemini classifier
3. `call_logs` table + storage bucket with RLS
4. Two built-in toggleable mock scenarios ("known clean sample", "known cloned sample") plus your own uploads and live mic
5. README section in the api-guide page explaining the endpoint contract
