import { useEffect, useRef } from "react";

interface WaveformProps {
  peaks: number[];
  decision?: "ALLOW" | "BLOCK" | null;
  layerScores?: { spectral: number; biological: number; adversarial: number } | null;
  height?: number;
  className?: string;
}

// Renders waveform bars with a confidence-heatmap tint per bucket.
// Heatmap is derived from layerScores (spectral score) — higher = more suspicious = redder.
export function Waveform({ peaks, decision, layerScores, height = 140, className }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    canvas.width = w * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, height);

    if (peaks.length === 0) {
      // idle baseline
      ctx.strokeStyle = "hsl(186 60% 30% / 0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(w, height / 2);
      ctx.stroke();
      return;
    }

    const barW = w / peaks.length;
    const mid = height / 2;
    const suspicion = layerScores
      ? (layerScores.spectral + layerScores.biological + layerScores.adversarial) / 3
      : decision === "BLOCK"
        ? 0.85
        : decision === "ALLOW"
          ? 0.15
          : 0.45;

    peaks.forEach((p, i) => {
      // per-bar variation around the global suspicion to simulate heatmap
      const local = Math.min(1, Math.max(0, suspicion + (Math.sin(i * 0.7) * 0.15) * (1 - Math.abs(suspicion - 0.5))));
      // hue 186 (cyan, safe) -> 0 (red, blocked)
      const hue = 186 - 186 * local;
      const sat = 90;
      const light = 55;
      ctx.fillStyle = `hsl(${hue} ${sat}% ${light}%)`;
      ctx.shadowColor = `hsl(${hue} 100% 60% / 0.6)`;
      ctx.shadowBlur = 6;
      const h = Math.max(2, p * (height - 8));
      ctx.fillRect(i * barW + 0.5, mid - h / 2, Math.max(1, barW - 1.5), h);
    });
    ctx.shadowBlur = 0;
  }, [peaks, decision, layerScores, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: "100%", height }}
      className={className}
      aria-label="Audio waveform with confidence heatmap"
    />
  );
}
