export const Logo = ({ className = "" }: { className?: string }) => (
  <div className={`flex items-center gap-2.5 ${className}`}>
    <div className="relative w-9 h-9 flex items-center justify-center">
      <div className="absolute inset-0 rounded-full border border-primary/30" />
      <div className="absolute inset-1 rounded-full border border-primary/20" />
      <div className="absolute inset-0 rounded-full overflow-hidden">
        <div
          className="absolute inset-0 animate-radar"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, hsl(var(--primary) / 0.6) 60deg, transparent 90deg)",
          }}
        />
      </div>
      <div className="relative w-1.5 h-1.5 rounded-full bg-primary glow-cyan-sm" />
    </div>
    <div className="flex flex-col leading-none">
      <span className="font-mono text-[13px] font-bold tracking-[0.18em] text-foreground">
        SPECTRAL INTEGRITY
      </span>
      <span className="font-mono text-[9px] tracking-[0.3em] text-primary mt-0.5">
        ▲ VOICE FIREWALL
      </span>
    </div>
  </div>
);
