import { SectionHeader } from "./Features";
import { Mic2, Cpu, Binary, ShieldCheck } from "lucide-react";

const steps = [
  {
    n: "01",
    icon: Mic2,
    title: "Capture",
    desc: "Audio enters via mic stream or file upload. Browser converts to WAV format client-side.",
  },
  {
    n: "02",
    icon: Cpu,
    title: "Extract",
    desc: "FastAPI backend extracts MFCC features: 13 mel-frequency cepstral coefficients representing the spectral envelope of the voice.",
  },
  {
    n: "03",
    icon: Binary,
    title: "Classify",
    desc: "SVM classifier evaluates the feature vector against its decision boundary. Decision function value converted via sigmoid to a confidence score.",
  },
  {
    n: "04",
    icon: ShieldCheck,
    title: "Verdict",
    desc: "ALLOW or BLOCK decision returned in under 1 second with confidence, rationale, and full history logging.",
  },
];

export const HowItWorks = () => (
  <section id="how" className="py-24 sm:py-32 relative bg-background-elevated/30 border-y border-border/60">
    <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />
    <div className="container mx-auto px-4 sm:px-6 relative">
      <SectionHeader
        eyebrow="◆ PIPELINE"
        title="The Detection Pipeline"
        subtitle="Four deterministic stages. Sub-second decisions. Zero room for ambiguity."
      />

      <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-2 relative">
        {steps.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.n} className="reveal relative" style={{ transitionDelay: `${i * 0.1}s` }}>
              <div className="relative card-surface rounded-xl p-6 h-full hover:border-primary/40 transition-colors">
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center glow-cyan-sm">
                    <Icon size={22} className="text-primary" />
                  </div>
                  <span className="font-mono text-3xl font-bold text-border">{s.n}</span>
                </div>
                <h3 className="font-display text-xl font-semibold mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
              {/* Arrow connector */}
              {i < steps.length - 1 && (
                <div className="hidden lg:flex absolute top-1/2 -right-3 -translate-y-1/2 z-10 items-center">
                  <div className="w-6 h-px bg-gradient-to-r from-primary/60 to-transparent" />
                  <span className="text-primary font-mono text-xs">▸</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  </section>
);
