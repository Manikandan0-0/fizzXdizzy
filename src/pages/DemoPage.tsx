import { useRef, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Phone, PhoneOff, PhoneCall, Upload, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { intercept, type Verdict } from "@/lib/firewall";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Stage = "idle" | "ringing" | "intercepting" | "BLOCK" | "ALLOW";

export default function DemoPage() {
  const [scammerFile, setScammerFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) {
      setScammerFile(f);
      setVerdict(null);
      setStage("idle");
    }
    e.target.value = "";
  }

  async function startCall() {
    if (!scammerFile) {
      toast.error("Upload a scammer voice clip first");
      return;
    }
    setVerdict(null);
    setStage("ringing");
    if (audioRef.current) {
      audioRef.current.src = URL.createObjectURL(scammerFile);
      audioRef.current.play().catch(() => undefined);
    }

    // Simulate ringing for 1.2s before "interception"
    setTimeout(async () => {
      setStage("intercepting");
      try {
        const v = await intercept({ file: scammerFile, filename: scammerFile.name, source: "demo", uploadToStorage: true });
        setVerdict(v);
        // CRITICAL: stage is set SOLELY from v.decision (which comes from the backend)
        console.log("[DemoPage] Setting stage from verdict.decision:", v.decision, "| confidence:", v.confidence);
        setStage(v.decision);
        if (v.decision === "BLOCK" && audioRef.current) audioRef.current.pause();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Interception failed");
        setStage("idle");
      }
    }, 1200);
  }

  function reset() {
    setStage("idle");
    setVerdict(null);
    if (audioRef.current) audioRef.current.pause();
  }

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="container px-4 py-6">
        <div className="mb-6">
          <h1 className="font-mono text-2xl font-bold tracking-wider sm:text-3xl">
            <span className="text-primary text-glow">/</span> demo · scammer ↔ victim
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload an audio clip as the "incoming call". Watch the firewall intercept before the victim picks up.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <label>
            <input type="file" accept="audio/*" className="hidden" onChange={pickFile} />
            <Button asChild variant="secondary">
              <span>
                <Upload className="mr-2 h-4 w-4" />
                {scammerFile ? scammerFile.name : "Choose call audio"}
              </span>
            </Button>
          </label>
          <Button
            onClick={startCall}
            disabled={!scammerFile || stage === "ringing" || stage === "intercepting"}
            className="bg-gradient-primary text-primary-foreground hover:opacity-90"
          >
            <PhoneCall className="mr-2 h-4 w-4" />
            Place incoming call
          </Button>
          {(stage === "BLOCK" || stage === "ALLOW") && (
            <Button onClick={reset} variant="outline">Reset</Button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Scammer */}
          <Card className="relative overflow-hidden border-border bg-card p-6 scanlines">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Source · Scammer</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
                  stage === "ringing" || stage === "intercepting"
                    ? "bg-warning/10 text-warning"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                {stage === "idle" ? "standby" : stage === "BLOCK" ? "terminated" : "outbound"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className={cn(
                "flex h-14 w-14 items-center justify-center rounded-full border",
                stage === "intercepting" || stage === "ringing"
                  ? "border-warning/60 bg-warning/10"
                  : "border-border bg-secondary",
              )}>
                <PhoneCall className="h-6 w-6 text-warning" />
              </div>
              <div>
                <div className="font-mono text-sm">+1 (555) 0xDEEPFAKE</div>
                <div className="text-xs text-muted-foreground">{scammerFile?.name ?? "no clip loaded"}</div>
              </div>
            </div>
            <audio ref={audioRef} className="mt-4 w-full" controls />
          </Card>

          {/* Victim */}
          <Card
            className={cn(
              "relative overflow-hidden border bg-card p-6 scanlines transition-colors",
              stage === "BLOCK" && "border-destructive/60 shadow-block",
              stage === "ALLOW" && "border-success/60 shadow-allow",
              stage === "intercepting" && "border-warning/60",
              (stage === "idle" || stage === "ringing") && "border-border",
            )}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Endpoint · Victim</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                spectral integrity firewall · active
              </span>
            </div>

            <div className="flex min-h-[260px] flex-col items-center justify-center gap-4 text-center">
              {stage === "idle" && (
                <>
                  <Phone className="h-12 w-12 text-muted-foreground" />
                  <p className="font-mono text-sm text-muted-foreground">Phone idle</p>
                </>
              )}
              {stage === "ringing" && (
                <>
                  <Phone className="h-12 w-12 text-warning animate-ring" />
                  <p className="font-mono text-base text-warning">Ringing…</p>
                </>
              )}
              {stage === "intercepting" && (
                <>
                  <Loader2 className="h-12 w-12 text-warning animate-spin" />
                  <p className="font-mono text-base text-warning">Intercepting · analyzing voiceprint</p>
                </>
              )}
              {stage === "BLOCK" && (
                <>
                  <ShieldAlert className="h-14 w-14 text-destructive animate-pulse-neon" />
                  <p className="font-mono text-3xl font-bold text-destructive text-glow-block">🚨 BLOCKED</p>
                  <p className="text-sm text-muted-foreground">
                    Synthetic voice detected · {((verdict?.confidence ?? 0) * 100).toFixed(1)}% · {verdict?.latency_ms}ms
                  </p>
                </>
              )}
              {stage === "ALLOW" && (
                <>
                  <ShieldCheck className="h-14 w-14 text-success animate-pulse-neon" />
                  <p className="font-mono text-3xl font-bold text-success text-glow-allow">✅ CONNECTED</p>
                  <p className="text-sm text-muted-foreground">
                    Real human voice · {((verdict?.confidence ?? 0) * 100).toFixed(1)}% · {verdict?.latency_ms}ms
                  </p>
                </>
              )}
            </div>

            {verdict && (stage === "BLOCK" || stage === "ALLOW") && (
              <ul className="mt-4 space-y-1.5 border-t border-border pt-4">
                {verdict.reasons.map((r, i) => (
                  <li key={i} className="flex gap-2 text-xs text-foreground/80">
                    <span className={cn("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", stage === "BLOCK" ? "bg-destructive" : "bg-success")} />
                    {r}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {stage === "BLOCK" && (
          <Card className="mt-4 border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-start gap-3">
              <PhoneOff className="mt-0.5 h-5 w-5 text-destructive" />
              <div>
                <p className="font-mono text-sm font-bold text-destructive">Call terminated by firewall</p>
                <p className="text-xs text-muted-foreground">
                  The synthetic voiceprint never reached the victim's handset. Logged in <span className="font-mono">/logs</span>.
                </p>
              </div>
            </div>
          </Card>
        )}
      </main>
    </div>
  );
}
