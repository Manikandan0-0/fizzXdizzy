import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/components/AppHeader";
import { Waveform } from "@/components/Waveform";
import { VerdictPanel } from "@/components/VerdictPanel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Mic, Square, Upload, Zap, Database, Info } from "lucide-react";
import { intercept, getWaveformPeaks, type Verdict } from "@/lib/firewall";
import { toast } from "sonner";

type Status = "idle" | "intercepting" | "ALLOW" | "BLOCK";

export default function FirewallPage() {
  const [status, setStatus] = useState<Status>("idle");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [filename, setFilename] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [tick, setTick] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tickStartRef = useRef<number>(0);
  const tickIntervalRef = useRef<number | null>(null);

  // Counter while intercepting
  useEffect(() => {
    if (status === "intercepting") {
      tickStartRef.current = performance.now();
      tickIntervalRef.current = window.setInterval(() => {
        setTick(Math.round(performance.now() - tickStartRef.current));
      }, 33);
    } else {
      if (tickIntervalRef.current) window.clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
    return () => {
      if (tickIntervalRef.current) window.clearInterval(tickIntervalRef.current);
    };
  }, [status]);

  async function runOnFile(file: Blob, name: string, source: "upload" | "mic" = "upload") {
    setFilename(name);
    setVerdict(null);
    setStatus("intercepting");
    try {
      const [p, v] = await Promise.all([
        getWaveformPeaks(file).catch(() => []),
        intercept({ file, filename: name, source, uploadToStorage: source === "upload" }),
      ]);
      setPeaks(p);
      setVerdict(v);
      setStatus(v.decision);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      toast.error(msg);
      setStatus("idle");
    }
  }

  function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    void runOnFile(f, f.name, "upload");
    e.target.value = "";
  }

  async function startMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mime });
        if (blob.size > 0) void runOnFile(blob, "live-mic.webm", "mic");
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
      // Auto-stop after 4s
      setTimeout(() => {
        if (recorderRef.current?.state === "recording") {
          recorderRef.current.stop();
          setRecording(false);
        }
      }, 4000);
    } catch (err) {
      toast.error("Microphone access denied");
      console.error(err);
    }
  }

  function stopMic() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
      setRecording(false);
    }
  }

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="container px-4 py-6">
        <div className="mb-6">
          <h1 className="font-mono text-2xl font-bold tracking-wider text-foreground sm:text-3xl">
            <span className="text-primary text-glow">/</span> intercept-call
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time spectral, biological & adversarial analysis. Upload a clip, run live mic, or jump to the{" "}
            <Link to="/demo" className="text-primary underline-offset-4 hover:underline">demo</Link>.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[320px_1fr_360px]">
          {/* Left: source */}
          <Card className="cyber-grid relative overflow-hidden border-border bg-card p-5">
            <div className="mb-4 flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              <h3 className="font-mono text-sm uppercase tracking-wider">Source</h3>
            </div>

            <label className="block">
              <input type="file" accept="audio/*" className="hidden" onChange={onUpload} />
              <Button asChild variant="secondary" className="w-full justify-start">
                <span>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload .wav / .mp3 / .m4a
                </span>
              </Button>
            </label>

            <div className="my-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>

            {!recording ? (
              <Button onClick={startMic} className="w-full bg-gradient-primary text-primary-foreground hover:opacity-90">
                <Mic className="mr-2 h-4 w-4" />
                Capture 4s from mic
              </Button>
            ) : (
              <Button onClick={stopMic} variant="destructive" className="w-full">
                <Square className="mr-2 h-4 w-4" />
                Stop & analyze
              </Button>
            )}

            {filename && (
              <div className="mt-4 rounded-md border border-border bg-secondary/40 p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Last input</div>
                <div className="truncate font-mono text-xs text-foreground">{filename}</div>
              </div>
            )}

            <div className="mt-5 rounded-md border border-warning/30 bg-warning/5 p-3 text-[11px] text-warning/90">
              <div className="mb-1 flex items-center gap-1.5 font-mono uppercase tracking-wider">
                <Info className="h-3 w-3" /> Demo notice
              </div>
              <p className="text-warning/80">
                Classifier is an AI-assisted heuristic firewall, not a trained ASVspoof CNN. Results are indicative for demo use.
              </p>
            </div>
          </Card>

          {/* Center: waveform + heatmap */}
          <Card className="relative overflow-hidden border-border bg-card p-5 scanlines">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <h3 className="font-mono text-sm uppercase tracking-wider">Live signal · confidence heatmap</h3>
              </div>
              <div className="font-mono text-xs text-muted-foreground">
                {status === "intercepting" ? (
                  <span className="text-warning">t+{tick}ms</span>
                ) : verdict ? (
                  <span className="text-primary">{verdict.latency_ms}ms</span>
                ) : (
                  <span>—</span>
                )}
              </div>
            </div>
            <Waveform peaks={peaks} decision={verdict?.decision ?? null} layerScores={verdict?.layer_scores ?? null} height={180} />

            {verdict?.features && (
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  ["Pitch (Hz)", verdict.features.pitch_mean_hz],
                  ["Jitter", verdict.features.pitch_jitter],
                  ["Shimmer", verdict.features.amplitude_shimmer],
                  ["Spec. flatness", verdict.features.spectral_flatness_mean],
                  ["Pause ratio", verdict.features.pause_ratio],
                  ["Centroid (Hz)", verdict.features.spectral_centroid_hz],
                ].map(([k, v]) => (
                  <div key={k as string} className="rounded-md border border-border bg-secondary/30 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</div>
                    <div className="font-mono text-sm text-foreground">{typeof v === "number" ? v : "—"}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Right: verdict */}
          <VerdictPanel
            status={status}
            confidence={verdict?.confidence}
            latencyMs={verdict?.latency_ms}
            reasons={verdict?.reasons}
            layerScores={verdict?.layer_scores ?? null}
          />
        </div>
      </main>
    </div>
  );
}
