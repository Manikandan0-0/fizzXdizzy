import { Mic, Upload, Waves, Brain, ShieldAlert, History } from "lucide-react";

const features = [
  {
    icon: Mic,
    title: "Live Mic Detection",
    desc: "Captures 3–4 second audio chunks from your browser microphone and analyzes them in real time with rolling verdict history.",
  },
  {
    icon: Upload,
    title: "File Upload Analysis",
    desc: "Upload .wav, .mp3, or .m4a files for instant deepfake classification with confidence scoring.",
  },
  {
    icon: Waves,
    title: "Spectral Heatmap",
    desc: "Live frequency visualization using Web Audio API showing the exact spectral signature being analyzed.",
  },
  {
    icon: Brain,
    title: "MFCC + SVM Engine",
    desc: "Mel-frequency cepstral coefficients fed into a Support Vector Machine classifier trained on real vs synthetic voice datasets.",
  },
  {
    icon: ShieldAlert,
    title: "Threat Verdict Panel",
    desc: "Instant BLOCKED / ALLOWED verdict with confidence percentage, latency, and human-readable detection rationale.",
  },
  {
    icon: History,
    title: "Detection History",
    desc: "Full SQLite-backed log of every analysis with timestamps, verdicts, confidence scores, and audio source metadata.",
  },
];

export const Features = () => (
  <section id="features" className="py-24 sm:py-32 relative">
    <div className="container mx-auto px-4 sm:px-6">
      <SectionHeader
        eyebrow="◆ CAPABILITIES"
        title="What Voice Firewall Does"
        subtitle="A complete defense layer against synthetic speech — built for analysts, ops teams, and developers."
      />

      <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {features.map((f, i) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              className="reveal scan-line group relative card-surface rounded-xl p-6 hover:border-primary/40 transition-all duration-300"
              style={{ transitionDelay: `${(i % 3) * 0.08}s` }}
            >
              <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ boxShadow: "0 0 40px hsl(189 100% 50% / 0.15) inset" }} />
              <div className="relative">
                <div className="w-11 h-11 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center mb-5 group-hover:glow-cyan-sm transition-all">
                  <Icon size={20} className="text-primary" />
                </div>
                <h3 className="font-display text-xl font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                <div className="mt-5 pt-4 border-t border-border/50 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    MOD_{String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[10px] text-primary">ACTIVE ▸</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </section>
);

export const SectionHeader = ({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) => (
  <div className="max-w-2xl mx-auto text-center">
    <div className="reveal inline-block font-mono text-[11px] uppercase tracking-[0.3em] text-primary mb-4">
      {eyebrow}
    </div>
    <h2 className="reveal font-display text-4xl sm:text-5xl font-bold tracking-tight">
      {title}
    </h2>
    {subtitle && (
      <p className="reveal mt-5 text-base sm:text-lg text-muted-foreground">{subtitle}</p>
    )}
  </div>
);
