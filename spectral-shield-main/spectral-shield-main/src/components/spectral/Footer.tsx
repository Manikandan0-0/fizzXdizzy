import { Logo } from "./Logo";
import { Waveform } from "./Waveform";

const cols = [
  { title: "Product", links: ["Features", "Demo", "API"] },
  { title: "Technology", links: ["How it works", "Model", "Stack"] },
  { title: "Legal", links: ["Privacy", "Terms"] },
];

export const Footer = () => (
  <footer className="relative border-t border-border/60 bg-background-elevated/40 pt-16 pb-6 overflow-hidden">
    <div className="container mx-auto px-4 sm:px-6">
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="lg:col-span-1">
          <Logo />
          <p className="mt-5 text-sm text-muted-foreground max-w-xs leading-relaxed">
            Every voice has a signature. We read it. Real-time deepfake voice detection at the edge.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h4 className="font-mono text-[11px] uppercase tracking-[0.3em] text-primary mb-4">
              {c.title}
            </h4>
            <ul className="space-y-2.5">
              {c.links.map((l) => (
                <li key={l}>
                  <a href="#" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-14 pt-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground text-center sm:text-left">
          © 2025 Spectral Integrity. Built to protect the integrity of human voice.
        </p>
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <span className="w-1.5 h-1.5 rounded-full bg-safe animate-blink" />
          All systems operational
        </div>
      </div>
    </div>

    {/* Animated waveform across the bottom */}
    <div className="mt-8 opacity-40">
      <Waveform bars={160} height={36} />
    </div>
  </footer>
);
