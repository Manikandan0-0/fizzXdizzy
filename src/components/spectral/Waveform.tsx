import { useMemo } from "react";

interface WaveformProps {
  bars?: number;
  className?: string;
  variant?: "cyan" | "threat" | "safe";
  height?: number;
}

export const Waveform = ({ bars = 48, className = "", variant = "cyan", height = 60 }: WaveformProps) => {
  const items = useMemo(
    () =>
      Array.from({ length: bars }).map((_, i) => ({
        delay: (i * 0.05) % 1.2,
        scale: 0.3 + Math.random() * 0.7,
      })),
    [bars],
  );

  const gradient =
    variant === "threat"
      ? "linear-gradient(180deg, hsl(var(--threat)), hsl(350 100% 45%))"
      : variant === "safe"
        ? "linear-gradient(180deg, hsl(var(--safe)), hsl(152 100% 35%))"
        : "linear-gradient(180deg, hsl(var(--primary)), hsl(var(--accent-teal)))";

  return (
    <div className={`flex items-center justify-center gap-[3px] ${className}`} style={{ height }}>
      {items.map((b, i) => (
        <span
          key={i}
          className="wave-bar"
          style={{
            height: `${b.scale * 100}%`,
            animationDelay: `${b.delay}s`,
            background: gradient,
          }}
        />
      ))}
    </div>
  );
};
