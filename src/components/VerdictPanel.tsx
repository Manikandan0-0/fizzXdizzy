import { ShieldCheck, ShieldAlert, Loader2, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

type Status = "idle" | "intercepting" | "ALLOW" | "BLOCK";

interface VerdictPanelProps {
  status: Status;
  confidence?: number;
  latencyMs?: number;
  reasons?: string[];
  layerScores?: { spectral: number; biological: number; adversarial: number } | null;
  className?: string;
}

export function VerdictPanel({
  status,
  confidence,
  latencyMs,
  reasons = [],
  layerScores,
  className,
}: VerdictPanelProps) {
  const isBlock = status === "BLOCK";
  const isAllow = status === "ALLOW";
  const isInter = status === "intercepting";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border bg-card p-6 scanlines",
        isBlock && "border-destructive/60 shadow-block",
        isAllow && "border-success/60 shadow-allow",
        isInter && "border-warning/60",
        !isBlock && !isAllow && !isInter && "border-border",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        {isBlock && <ShieldAlert className="h-7 w-7 text-destructive animate-pulse-neon" />}
        {isAllow && <ShieldCheck className="h-7 w-7 text-success animate-pulse-neon" />}
        {isInter && <Loader2 className="h-7 w-7 text-warning animate-spin" />}
        {status === "idle" && <Shield className="h-7 w-7 text-muted-foreground" />}
        <h2
          className={cn(
            "font-mono text-2xl font-bold tracking-wider",
            isBlock && "text-destructive text-glow-block",
            isAllow && "text-success text-glow-allow",
            isInter && "text-warning",
            status === "idle" && "text-muted-foreground",
          )}
        >
          {status === "idle" && "AWAITING SIGNAL"}
          {isInter && "INTERCEPTING…"}
          {isBlock && "🚨 BLOCKED"}
          {isAllow && "✅ CONNECTED"}
        </h2>
      </div>

      {(isAllow || isBlock) && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-md border border-border bg-secondary/40 p-3">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Confidence</div>
              <div className={cn("font-mono text-2xl font-bold", isBlock ? "text-destructive" : "text-success")}>
                {((confidence ?? 0) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="rounded-md border border-border bg-secondary/40 p-3">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Latency</div>
              <div className="font-mono text-2xl font-bold text-primary">{latencyMs ?? 0}ms</div>
            </div>
          </div>

          {layerScores && (
            <div className="mt-4 space-y-2">
              {(["spectral", "biological", "adversarial"] as const).map((k) => (
                <LayerBar key={k} label={k} value={layerScores[k]} />
              ))}
            </div>
          )}

          {reasons.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Detection rationale</div>
              <ul className="space-y-1.5">
                {reasons.map((r, i) => (
                  <li key={i} className="flex gap-2 text-sm text-foreground/90">
                    <span className={cn("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", isBlock ? "bg-destructive" : "bg-success")} />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {isInter && (
        <p className="mt-4 font-mono text-sm text-muted-foreground">
          Extracting spectral, biological & adversarial signals…
        </p>
      )}
      {status === "idle" && (
        <p className="mt-4 text-sm text-muted-foreground">
          Upload audio, run a demo sample, or start live mic to intercept a call.
        </p>
      )}
    </div>
  );
}

function LayerBar({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  // value here is "suspicion" 0..1 — high = bad
  const danger = value > 0.55;
  return (
    <div>
      <div className="mb-1 flex justify-between font-mono text-[11px] uppercase tracking-wider">
        <span className="text-muted-foreground">{label} layer</span>
        <span className={danger ? "text-destructive" : "text-success"}>{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className={cn("h-full rounded-full transition-all", danger ? "bg-destructive" : "bg-success")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
