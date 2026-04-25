import { SectionHeader } from "./Features";

const stack = [
  { name: "React 18 + Vite", role: "Frontend", glyph: "⚛" },
  { name: "Tailwind + Shadcn UI", role: "Styling", glyph: "🎨" },
  { name: "FastAPI + Uvicorn", role: "Backend", glyph: "⚡" },
  { name: "Python + scikit-learn", role: "ML Runtime", glyph: "🐍" },
  { name: "MFCC via librosa", role: "Feature Extraction", glyph: "🌊" },
  { name: "SVM Classifier", role: "Detection Model", glyph: "🧠" },
  { name: "SQLite", role: "History Storage", glyph: "💾" },
  { name: "Web Audio API", role: "Mic Capture", glyph: "🎙" },
];

export const TechStack = () => (
  <section id="tech" className="py-24 sm:py-32 relative">
    <div className="container mx-auto px-4 sm:px-6">
      <SectionHeader
        eyebrow="◆ STACK"
        title="Built on Precision"
        subtitle="A purpose-built stack — every layer chosen for latency, determinism, and auditability."
      />

      <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4">
        {stack.map((s, i) => (
          <div
            key={s.name}
            className="reveal scan-line card-surface rounded-xl p-5 hover:border-primary/40 transition-all"
            style={{ transitionDelay: `${(i % 4) * 0.06}s` }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{s.glyph}</span>
              <span className="font-mono text-[9px] uppercase tracking-widest text-primary">
                T{String(i + 1).padStart(2, "0")}
              </span>
            </div>
            <p className="font-mono text-sm font-semibold text-foreground leading-tight">{s.name}</p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {s.role}
            </p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
