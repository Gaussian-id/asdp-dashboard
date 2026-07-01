interface ProgressBarProps {
  value: number;
  max: number;
  className?: string;
  barColor?: string;
  trackColor?: string;
  height?: number;
}

export function ProgressBar({
  value,
  max,
  className = "",
  barColor = "#4A90E2",
  trackColor = "rgba(255,255,255,0.2)",
  height = 6,
}: ProgressBarProps) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;

  return (
    <div
      className={`w-full rounded-full overflow-hidden ${className}`}
      style={{ backgroundColor: trackColor, height }}
    >
      <div
        className="rounded-full transition-all duration-300"
        style={{ width: `${pct}%`, backgroundColor: barColor, height }}
      />
    </div>
  );
}
