import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/ui/card";

export default function ApiGuidePage() {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/intercept-call`;

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="container px-4 py-6">
        <h1 className="font-mono text-2xl font-bold tracking-wider sm:text-3xl">
          <span className="text-primary text-glow">/</span> telecom integration
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Drop-in HTTP endpoint for SBC / SIP-trunk media-fork intercept pipelines.
          Send a 0.3–8 second WAV PCM clip; receive a verdict in a single round-trip.
        </p>

        <Card className="mt-6 border-border bg-card p-5">
          <h2 className="font-mono text-sm uppercase tracking-wider text-primary">POST /intercept-call</h2>
          <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{url}</code></pre>

          <h3 className="mt-5 font-mono text-xs uppercase tracking-wider text-muted-foreground">Request body (JSON)</h3>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{`{
  "audio_base64": "<base64 of WAV PCM, mono, ≤8s>",
  "filename": "incoming-CDR-12345.wav",
  "source": "telecom",
  "audio_path": null
}`}</code></pre>

          <h3 className="mt-5 font-mono text-xs uppercase tracking-wider text-muted-foreground">Response</h3>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{`{
  "decision": "BLOCK",
  "confidence": 0.92,
  "latency_ms": 178,
  "reasons": [
    "Spectral flatness uniformly low across frames",
    "No breathing pauses detected",
    "Pitch jitter near zero — synthetic source"
  ],
  "layer_scores": { "spectral": 0.88, "biological": 0.91, "adversarial": 0.74 },
  "features": { "...": "..." },
  "log_id": "uuid"
}`}</code></pre>

          <h3 className="mt-5 font-mono text-xs uppercase tracking-wider text-muted-foreground">curl</h3>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{`AUDIO=$(base64 -w0 sample.wav)
curl -X POST ${url} \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <PUBLISHABLE_KEY>" \\
  -d "{\\"audio_base64\\": \\"$AUDIO\\", \\"filename\\": \\"sample.wav\\"}"`}</code></pre>
        </Card>

        <Card className="mt-4 border-warning/30 bg-warning/5 p-5">
          <h3 className="font-mono text-sm uppercase tracking-wider text-warning">Production notes</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-warning/90">
            <li>This demo uses an AI-assisted heuristic classifier (Gemini + DSP feature vector), not a trained ASVspoof CNN. Latency includes the LLM hop and typically lands at ~800–2000ms.</li>
            <li>For sub-200ms verdicts on a real telecom feed, deploy a trained ONNX model behind your own GPU endpoint and call it from this same edge function.</li>
            <li>Audio must be WAV PCM. The browser SDK transparently transcodes mp3/m4a/webm → 16-bit mono 16 kHz before upload.</li>
          </ul>
        </Card>
      </main>
    </div>
  );
}
