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
import { cn } from "@/lib/utils";

type Status = "idle" | "intercepting" | "ALLOW" | "BLOCK";
type MicStatus = "idle" | "listening" | "analyzing";

export default function FirewallPage() {
  const [status, setStatus] = useState<Status>("idle");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [filename, setFilename] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [tick, setTick] = useState(0);

  const [micStatus, setMicStatus] = useState<MicStatus>("idle");
  const [errorState, setErrorState] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isStoppingRef = useRef(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const tickStartRef = useRef<number>(0);
  const tickIntervalRef = useRef<number | null>(null);

  // Counter while intercepting
  useEffect(() => {
    if (status === "intercepting" || micStatus === "analyzing") {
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
  }, [status, micStatus]);

  // Clean up Web Audio on unmount
  useEffect(() => {
    return () => {
      stopMic();
    };
  }, []);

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
      setErrorState(null);
      isStoppingRef.current = false;
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          noiseSuppression: false, 
          autoGainControl: false, 
          echoCancellation: false 
        } 
      });
      streamRef.current = stream;

      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      // Setup Web Audio API for live visualization
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AC();
      audioCtxRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      analyserRef.current = analyser;
      sourceRef.current = source;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updatePeaks = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        
        // Take a subset of bins to map to UI waveform bars
        const numBars = 60;
        const step = Math.floor(dataArray.length / numBars) || 1;
        const livePeaks = [];
        for (let i = 0; i < numBars; i++) {
          livePeaks.push(dataArray[i * step] / 255.0);
        }
        
        setPeaks(livePeaks);
        rafRef.current = requestAnimationFrame(updatePeaks);
      };
      updatePeaks();

      setRecording(true);
      setMicStatus("listening");
      setFilename("Live Microphone");
      setStatus("intercepting");

      const startNextChunk = () => {
        if (isStoppingRef.current || !stream.active) return;
        
        const rec = new MediaRecorder(stream, { mimeType: mime });
        const chunks: Blob[] = [];
        
        rec.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        
        rec.onstop = async () => {
          if (chunks.length === 0) return;
          const blob = new Blob(chunks, { type: mime });
          setMicStatus("analyzing");
          setStatus("intercepting");
          try {
            const v = await intercept({ file: blob, filename: "mic_recording.webm", source: "mic" });
            if (!isStoppingRef.current) {
              setVerdict(v);
              setStatus(v.decision);
              setMicStatus("listening");
              startNextChunk();
            }
          } catch (err) {
            console.error("Mic chunk error:", err);
            const msg = err instanceof Error ? err.message : String(err);
            if (msg.includes("Failed to fetch") || msg.includes("Network")) {
               setErrorState("Backend unreachable. Connection failed.");
            } else {
               setErrorState(`Prediction failed: ${msg}`);
            }
            stopMic();
          }
        };
        
        rec.start();
        recorderRef.current = rec;
        
        // Loop every 4s
        setTimeout(() => {
          if (rec.state === "recording") rec.stop();
        }, 4000);
      };

      startNextChunk();

    } catch (err) {
      toast.error("Microphone access denied. Please allow mic access.");
      console.error(err);
    }
  }

  function stopMic() {
    isStoppingRef.current = true;
    setRecording(false);
    setMicStatus("idle");
    
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      void audioCtxRef.current.close();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
  }

  const currentStatus = status;
  const avgConfidence = verdict?.confidence;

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
          <Card className="cyber-grid relative overflow-hidden border-border bg-card p-5 flex flex-col">
            <div className="mb-4 flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              <h3 className="font-mono text-sm uppercase tracking-wider">Source</h3>
            </div>

            <label className="block">
              <input type="file" accept="audio/*" className="hidden" onChange={onUpload} disabled={recording} />
              <Button asChild variant="secondary" className={cn("w-full justify-start", recording && "opacity-50 pointer-events-none")}>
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
              <Button onClick={startMic} className="w-full bg-gradient-primary text-primary-foreground hover:opacity-90 transition-all duration-300">
                <Mic className="mr-2 h-4 w-4" />
                Capture Live Audio
              </Button>
            ) : (
              <Button onClick={stopMic} variant="destructive" className="w-full animate-pulse-neon transition-all duration-300">
                <Square className="mr-2 h-4 w-4" />
                Stop Listening
              </Button>
            )}

            {recording && (
              <div className="mt-4 flex items-center justify-between rounded-md border border-border bg-secondary/40 p-3 font-mono text-xs text-muted-foreground transition-all">
                <span className="uppercase tracking-wider">Mic Status</span>
                <span className={cn("font-bold animate-pulse", micStatus === "analyzing" ? "text-warning" : "text-success")}>
                  {micStatus === "idle" ? "IDLE" : micStatus === "listening" ? "LISTENING..." : "ANALYZING..."}
                </span>
              </div>
            )}

            {errorState && (
              <div className="mt-4 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                <div className="font-bold mb-1">Connection Error</div>
                {errorState}
                <Button variant="outline" size="sm" className="mt-2 w-full border-destructive/30 text-destructive hover:bg-destructive/20" onClick={() => { setErrorState(null); startMic(); }}>
                  Retry Mic Capture
                </Button>
              </div>
            )}

            {filename && !recording && (
              <div className="mt-4 rounded-md border border-border bg-secondary/40 p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Last input</div>
                <div className="truncate font-mono text-xs text-foreground">{filename}</div>
              </div>
            )}

            <div className="mt-auto pt-5">
              <div className="rounded-md border border-warning/30 bg-warning/5 p-3 text-[11px] text-warning/90">
                <div className="mb-1 flex items-center gap-1.5 font-mono uppercase tracking-wider">
                  <Info className="h-3 w-3" /> Demo notice
                </div>
                <p className="text-warning/80">
                  Classifier is an AI-assisted heuristic firewall, not a trained ASVspoof CNN. Results are indicative for demo use.
                </p>
              </div>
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
                {status === "intercepting" || micStatus === "analyzing" ? (
                  <span className="text-warning">t+{tick}ms</span>
                ) : verdict ? (
                  <span className="text-primary">{verdict.latency_ms}ms</span>
                ) : (
                  <span>—</span>
                )}
              </div>
            </div>
            <Waveform peaks={peaks} decision={currentStatus === "ALLOW" || currentStatus === "BLOCK" ? currentStatus : null} layerScores={verdict?.layer_scores ?? null} height={180} />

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
          <div className="flex flex-col gap-4">
            <div className={cn("transition-all duration-300", currentStatus === "BLOCK" && "ring-4 ring-destructive animate-pulse-neon rounded-lg shadow-block")}>
              <VerdictPanel
                status={currentStatus}
                confidence={avgConfidence}
                latencyMs={verdict?.latency_ms}
                reasons={verdict?.reasons}
                layerScores={verdict?.layer_scores ?? null}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
