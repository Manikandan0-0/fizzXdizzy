import { Button } from "@/components/ui/button";
import { Waveform } from "./Waveform";
import { SectionHeader } from "./Features";
import { Mic, Upload, ShieldAlert, ArrowRight, Activity } from "lucide-react";

export const LiveDemo = () => (
  <section id="demo" className="py-24 sm:py-32 relative overflow-hidden">
    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
    <div className="container mx-auto px-4 sm:px-6 relative">
      <SectionHeader
        eyebrow="◆ INTERFACE"
        title="See the Firewall in Action"
        subtitle="The dashboard you'll deploy on day one. Three panels. One verdict. Zero ambiguity."
      />

      <div className="mt-16 max-w-6xl mx-auto reveal">
        <div className="relative">
          
          <div className="relative card-surface rounded-2xl overflow-hidden border-primary/30">
            <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-background/80">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-threat" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-safe" />
                <span className="ml-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                  spectral-integrity / dashboard
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-safe flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-safe animate-blink" /> CONNECTED
              </span>
            </div>

            <div className="grid lg:grid-cols-12 gap-px bg-border/60">
              {/* SOURCE */}
              <div className="lg:col-span-3 p-6 bg-background-elevated">
                <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  ◆ SOURCE
                </p>
                <div className="space-y-3">
                  <button className="w-full flex items-center gap-3 px-4 py-3 rounded-md border border-primary/40 bg-primary/5 text-primary font-mono text-xs hover:bg-primary/10 transition">
                    <Mic size={16} /> Capture Live Mic
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-3 rounded-md border border-border bg-background/60 text-muted-foreground font-mono text-xs hover:border-primary/30 transition">
                    <Upload size={16} /> Upload Audio File
                  </button>
                </div>
                <div className="mt-6 pt-5 border-t border-border/50 space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-3">Recent</p>
                  {["call_421.wav", "interview_07.mp3", "voicemail_19.m4a"].map((f, i) => (
                    <div key={f} className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                      <span className="truncate">{f}</span>
                      <span className={i === 0 ? "text-threat" : i === 1 ? "text-safe" : "text-safe"}>
                        {i === 0 ? "BLOCK" : "ALLOW"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* LIVE SIGNAL */}
              <div className="lg:col-span-6 p-6 bg-background-elevated">
                <div className="flex items-center justify-between mb-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                    ◆ LIVE SIGNAL · MFCC HEATMAP
                  </p>
                  <span className="font-mono text-[10px] text-primary flex items-center gap-1">
                    <Activity size={11} /> 44.1 kHz
                  </span>
                </div>
                <div className="rounded-md border border-border/60 bg-background/60 p-4">
                  <Waveform bars={80} height={90} />
                </div>
                <div className="mt-3 grid grid-cols-13 gap-[2px]" style={{ gridTemplateColumns: "repeat(26, 1fr)" }}>
                  {Array.from({ length: 26 * 8 }).map((_, i) => {
                    const intensity = Math.random();
                    return (
                      <div
                        key={i}
                        className="h-2 rounded-[2px]"
                        style={{
                          background: `hsl(${189 + intensity * 30} 100% ${20 + intensity * 60}%)`,
                          opacity: 0.3 + intensity * 0.7,
                        }}
                      />
                    );
                  })}
                </div>
                <div className="mt-3 flex justify-between font-mono text-[10px] text-muted-foreground">
                  <span>0 Hz</span>
                  <span>MFCC[0..12] · 8 frames</span>
                  <span>8 kHz</span>
                </div>
              </div>

              {/* VERDICT */}
              <div className="lg:col-span-3 p-6 bg-background-elevated">
                <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  ◆ VERDICT
                </p>
                <div className="rounded-md border border-threat/40 bg-threat/5 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <ShieldAlert className="text-threat" size={22} />
                    <span className="font-mono text-2xl font-bold text-threat text-glow-threat">BLOCKED</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between font-mono text-[10px]">
                      <span className="text-muted-foreground">CONFIDENCE</span>
                      <span className="text-threat">95.3%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-border overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-threat to-threat/60 w-[95%]" />
                    </div>
                    <div className="flex justify-between font-mono text-[10px] pt-1">
                      <span className="text-muted-foreground">LATENCY</span>
                      <span className="text-foreground">953 ms</span>
                    </div>
                    <div className="flex justify-between font-mono text-[10px]">
                      <span className="text-muted-foreground">LABEL</span>
                      <span className="text-foreground">synthetic</span>
                    </div>
                  </div>
                  <p className="mt-3 pt-3 border-t border-threat/20 font-mono text-[10px] text-muted-foreground leading-relaxed">
                    Rationale: spectral envelope exhibits artifacts consistent with neural vocoder synthesis.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex justify-center">
          <Button variant="hero" size="lg">Try it live <ArrowRight /></Button>
        </div>
      </div>
    </div>
  </section>
);
