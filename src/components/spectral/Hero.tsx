import { Button } from "@/components/ui/button";
import { Waveform } from "./Waveform";
import { Mic, Upload, ShieldAlert, ArrowRight, FileAudio } from "lucide-react";
import { Link } from "react-router-dom";

const tickerItems = [
  "953ms average latency",
  "SVM-MFCC classification",
  "Real-time mic detection",
  "Upload .wav .mp3 .m4a",
  "95%+ accuracy on benchmark datasets",
];

export const Hero = () => {
  return (
    <section id="top" className="relative pt-32 pb-20 overflow-hidden">
      {/* Background grid + ambient waveform */}
      <div className="absolute inset-0 bg-grid pointer-events-none" />
      <div className="absolute inset-x-0 top-1/3 -z-0 opacity-30 pointer-events-none">
        <Waveform bars={120} height={220} />
      </div>

      <div className="container mx-auto px-4 sm:px-6 relative">
        {/* Eyebrow */}
        <div className="flex justify-center reveal">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/5 backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 rounded-full bg-safe animate-ping opacity-60" />
              <span className="relative rounded-full h-2 w-2 bg-safe" />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">
              Firewall · Online · v1.0
            </span>
          </div>
        </div>

        {/* Headline with stagger */}
        <h1 className="mt-8 text-center font-display font-bold text-5xl sm:text-7xl lg:text-8xl leading-[0.95] tracking-tight">
          <span className="inline-block reveal" style={{ transitionDelay: "0.05s" }}>Intercept.</span>{" "}
          <span className="inline-block reveal gradient-text" style={{ transitionDelay: "0.2s" }}>
            Analyze.
          </span>{" "}
          <span className="inline-block reveal" style={{ transitionDelay: "0.35s" }}>Block.</span>
        </h1>

        <p
          className="mt-7 max-w-2xl mx-auto text-center text-lg sm:text-xl text-muted-foreground reveal"
          style={{ transitionDelay: "0.45s" }}
        >
          The world's voice is being cloned. <span className="text-foreground">Voice Firewall</span>{" "}
          detects AI-generated speech in real time — before it reaches you.
        </p>

        <p
          className="mt-3 text-center font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground/70 reveal"
          style={{ transitionDelay: "0.55s" }}
        >
          "Every voice has a signature. We read it."
        </p>

        <div
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 reveal"
          style={{ transitionDelay: "0.65s" }}
        >
          <Button variant="hero" size="lg" asChild>
            <Link to="/app">⚡ Launch Firewall</Link>
          </Button>
          <Button variant="ghostNeon" size="lg" asChild>
            <Link to="/api-guide">View API Docs <ArrowRight className="ml-1" /></Link>
          </Button>
        </div>

        {/* Live demo preview card */}
        <div
          className="mt-20 max-w-4xl mx-auto reveal"
          style={{ transitionDelay: "0.8s" }}
        >
          <DemoPreviewCard />
        </div>
      </div>

      {/* Scrolling ticker */}
      <div className="mt-20 border-y border-border/60 bg-background-elevated/50 py-3 overflow-hidden">
        <div className="ticker-track">
          {[...tickerItems, ...tickerItems, ...tickerItems, ...tickerItems].map((t, i) => (
            <span
              key={i}
              className="font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground px-8 flex items-center gap-8 shrink-0"
            >
              {t}
              <span className="text-primary">◆</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

const DemoPreviewCard = () => (
  <div className="relative">
    {/* Threat glow removed for flat black background */}
    <div className="relative card-surface rounded-2xl overflow-hidden border-threat/40">
      {/* Title bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-background/50">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-threat" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-safe" />
          <span className="ml-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            voice-firewall · live capture
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-threat animate-blink" /> REC 00:03
        </span>
      </div>

      <div className="grid md:grid-cols-3 gap-px bg-border/60">
        {/* Source */}
        <div className="p-5 bg-background-elevated">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-3">
            ◆ SOURCE
          </p>
          <div className="space-y-2">
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-md border border-primary/40 bg-primary/5 text-primary font-mono text-xs">
              <Mic size={14} /> Live Mic
            </button>
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-md border border-border bg-background/60 text-muted-foreground font-mono text-xs">
              <Upload size={14} /> Upload .wav
            </button>
            <div className="mt-3 flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
              <FileAudio size={12} /> sample_call_023.wav
            </div>
          </div>
        </div>

        {/* Live signal */}
        <div className="p-5 bg-background-elevated">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-3">
            ◆ LIVE SIGNAL
          </p>
          <Waveform bars={42} height={70} />
          <div className="mt-3 grid grid-cols-3 gap-1">
            {Array.from({ length: 24 }).map((_, i) => (
              <div
                key={i}
                className="h-2 rounded-sm"
                style={{
                  background: `hsl(${189 + (i * 4)} 100% ${30 + Math.random() * 40}%)`,
                  opacity: 0.4 + Math.random() * 0.6,
                }}
              />
            ))}
          </div>
          <p className="mt-3 font-mono text-[10px] text-muted-foreground">
            MFCC[13] → SVM eval...
          </p>
        </div>

        {/* Verdict */}
        <div className="p-5 bg-background-elevated relative overflow-hidden">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-3">
            ◆ VERDICT
          </p>
          <div className="flex items-center gap-2 mb-2">
            <ShieldAlert className="text-threat" size={20} />
            <span className="font-mono text-2xl font-bold text-threat text-glow-threat">BLOCKED</span>
          </div>
          <div className="space-y-1.5 mt-4">
            <div className="flex justify-between font-mono text-[10px]">
              <span className="text-muted-foreground">CONFIDENCE</span>
              <span className="text-threat">95.3%</span>
            </div>
            <div className="h-1.5 rounded-full bg-border overflow-hidden">
              <div className="h-full bg-gradient-to-r from-threat to-threat/70 w-[95%] glow-threat" />
            </div>
            <div className="flex justify-between font-mono text-[10px] pt-2">
              <span className="text-muted-foreground">LATENCY</span>
              <span className="text-foreground">953 ms</span>
            </div>
            <div className="flex justify-between font-mono text-[10px]">
              <span className="text-muted-foreground">LABEL</span>
              <span className="text-foreground">synthetic / fake</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
