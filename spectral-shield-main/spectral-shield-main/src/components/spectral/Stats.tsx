import { Counter } from "./Counter";
import { Zap, Target, FileAudio2, Activity } from "lucide-react";

const stats = [
  { icon: Zap, value: <><span className="font-mono">&lt;</span> <Counter to={1} />s</>, label: "Average detection latency" },
  { icon: Target, value: <><Counter to={95} />%+</>, label: "Classification accuracy" },
  { icon: FileAudio2, value: <Counter to={3} />, label: "Audio formats supported" },
  { icon: Activity, value: "Real-time", label: "Live mic analysis" },
];

export const Stats = () => (
  <section className="relative border-y border-border/60 bg-background-elevated/40 py-14">
    <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none" />
    <div className="container mx-auto px-4 sm:px-6 relative">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="reveal flex flex-col items-center text-center" style={{ transitionDelay: `${i * 0.08}s` }}>
              <div className="w-11 h-11 rounded-lg border border-primary/30 bg-primary/5 flex items-center justify-center mb-3 glow-cyan-sm">
                <Icon size={20} className="text-primary" />
              </div>
              <div className="font-display text-3xl sm:text-4xl font-bold gradient-text">{s.value}</div>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                {s.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  </section>
);
