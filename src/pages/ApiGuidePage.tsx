import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/ui/card";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function ApiGuidePage() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="container px-4 py-6">
        <h1 className="font-mono text-2xl font-bold tracking-wider sm:text-3xl">
          <span className="text-primary text-glow">/</span> API reference
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Drop-in HTTP endpoint for audio deepfake detection.
          Send a WAV/MP3/M4A clip; receive a verdict in a single round-trip.
        </p>

        <Card className="mt-6 border-border bg-card p-5">
          <h2 className="font-mono text-sm uppercase tracking-wider text-primary">POST /predict</h2>
          <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{API_BASE}/predict</code></pre>

          <h3 className="mt-5 font-mono text-xs uppercase tracking-wider text-muted-foreground">Request body (multipart/form-data)</h3>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{`Content-Type: multipart/form-data

Field: file (binary)
  - Supported formats: .wav, .mp3, .m4a, .webm, .ogg
  - Max recommended duration: 8 seconds`}</code></pre>

          <h3 className="mt-5 font-mono text-xs uppercase tracking-wider text-muted-foreground">Response</h3>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{`{
  "id": "uuid",
  "decision": "BLOCK",
  "confidence": 0.95,
  "latency_ms": 178,
  "reasons": [
    "The input audio is classified as fake.",
    "MFCC feature profile matches synthetic voice patterns."
  ],
  "model": "SVM-MFCC",
  "filename": "incoming-call.wav"
}`}</code></pre>

          <h3 className="mt-5 font-mono text-xs uppercase tracking-wider text-muted-foreground">curl</h3>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{`curl -X POST ${API_BASE}/predict \\
  -F "file=@sample.wav"`}</code></pre>
        </Card>

        <Card className="mt-4 border-border bg-card p-5">
          <h2 className="font-mono text-sm uppercase tracking-wider text-primary">GET /history</h2>
          <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{API_BASE}/history?limit=100&offset=0</code></pre>

          <h3 className="mt-5 font-mono text-xs uppercase tracking-wider text-muted-foreground">Response</h3>
          <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{`{
  "total": 42,
  "logs": [
    {
      "id": "uuid",
      "created_at": "2026-04-25T00:00:00Z",
      "filename": "sample.wav",
      "decision": "BLOCK",
      "confidence": 0.95,
      "latency_ms": 178,
      "reasons": ["The input audio is classified as fake."],
      "source": "upload"
    }
  ]
}`}</code></pre>
        </Card>

        <Card className="mt-4 border-border bg-card p-5">
          <h2 className="font-mono text-sm uppercase tracking-wider text-primary">GET /health</h2>
          <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-background p-4 text-xs font-mono text-foreground/90"><code>{API_BASE}/health</code></pre>
          <p className="mt-2 text-sm text-muted-foreground">Returns server status and model info.</p>
        </Card>

        <Card className="mt-4 border-warning/30 bg-warning/5 p-5">
          <h3 className="font-mono text-sm uppercase tracking-wider text-warning">Production notes</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-warning/90">
            <li>The classifier uses an SVM trained on MFCC features from the ASVspoof dataset. Confidence is fixed at 95% as the SVM does not natively output probabilities.</li>
            <li>For real-time telecom use, consider upgrading to a Wav2Vec2 or LFCC-CNN model behind a GPU endpoint for sub-200ms verdicts.</li>
            <li>Audio is transcoded to mono 16-bit 16 kHz WAV on the client side before upload.</li>
          </ul>
        </Card>
      </main>
    </div>
  );
}
