import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldAlert, ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

type LogRow = {
  id: string;
  created_at: string;
  filename: string | null;
  decision: "ALLOW" | "BLOCK";
  confidence: number;
  latency_ms: number;
  reasons: string[];
  source: string;
};

export default function LogsPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/history?limit=100`);
      if (resp.ok) {
        const data = await resp.json();
        setLogs(data.logs ?? []);
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  const blocks = logs.filter((l) => l.decision === "BLOCK").length;
  const allows = logs.filter((l) => l.decision === "ALLOW").length;
  const avgLatency = logs.length ? Math.round(logs.reduce((s, l) => s + l.latency_ms, 0) / logs.length) : 0;

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="container px-4 py-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-mono text-2xl font-bold tracking-wider sm:text-3xl">
              <span className="text-primary text-glow">/</span> call logs
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Last 100 intercepted calls.</p>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`mr-2 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-3">
          <Stat label="Blocked" value={blocks} accent="text-destructive" />
          <Stat label="Allowed" value={allows} accent="text-success" />
          <Stat label="Avg latency" value={`${avgLatency}ms`} accent="text-primary" />
        </div>

        <Card className="overflow-hidden border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-secondary/40 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Time</th>
                  <th className="px-4 py-2.5">Decision</th>
                  <th className="px-4 py-2.5">Confidence</th>
                  <th className="px-4 py-2.5">Latency</th>
                  <th className="px-4 py-2.5">Source</th>
                  <th className="px-4 py-2.5">Filename</th>
                  <th className="px-4 py-2.5">Top reason</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                      No calls intercepted yet. Run one from the firewall or demo page.
                    </td>
                  </tr>
                )}
                {logs.map((l) => (
                  <tr key={l.id} className="border-b border-border/60 last:border-0 hover:bg-secondary/30">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted-foreground">
                      {new Date(l.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5">
                      {l.decision === "BLOCK" ? (
                        <Badge variant="outline" className="border-destructive/50 bg-destructive/10 text-destructive">
                          <ShieldAlert className="mr-1 h-3 w-3" /> BLOCK
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-success/50 bg-success/10 text-success">
                          <ShieldCheck className="mr-1 h-3 w-3" /> ALLOW
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono">{(l.confidence * 100).toFixed(1)}%</td>
                    <td className="px-4 py-2.5 font-mono">{l.latency_ms}ms</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{l.source}</td>
                    <td className="max-w-[200px] truncate px-4 py-2.5 font-mono text-xs">{l.filename ?? "—"}</td>
                    <td className="max-w-[320px] truncate px-4 py-2.5 text-xs text-foreground/80">
                      {Array.isArray(l.reasons) ? l.reasons[0] ?? "—" : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </main>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent: string }) {
  return (
    <Card className="border-border bg-card p-4">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`font-mono text-2xl font-bold ${accent}`}>{value}</div>
    </Card>
  );
}
