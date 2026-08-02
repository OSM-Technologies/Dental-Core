import { useId } from 'react';
import type { ReportCountEntry } from '@/hooks/useReports';

interface BarChartProps {
  data: ReportCountEntry[];
  title?: string;
  color?: string;
  maxBars?: number;
}

export function BarChart({ data, title, color = 'var(--secondary)', maxBars = 12 }: BarChartProps) {
  const gradientId = useId();
  const rows = data.slice(0, maxBars);
  const max = Math.max(...rows.map((r) => r.count), 1);
  const height = 200;

  return (
    <div>
      {title && <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>}
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Sin datos en este período</p>
      ) : (
        <div className="flex items-end gap-2" role="img" aria-label={title || 'Gráfica de barras'}>
          {rows.map((r) => {
            const h = Math.max((r.count / max) * height, 4);
            return (
              <div key={r.label} className="flex flex-1 flex-col items-center gap-1" title={`${r.label}: ${r.count}`}>
                <span className="text-[10px] text-muted-foreground tabular-nums">{r.count}</span>
                <svg width="100%" height={height} className="block" preserveAspectRatio="none" aria-hidden>
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity="0.9" />
                      <stop offset="100%" stopColor={color} stopOpacity="0.4" />
                    </linearGradient>
                  </defs>
                  <rect
                    x="0"
                    y={height - h}
                    width="100%"
                    height={h}
                    rx="4"
                    fill={`url(#${gradientId})`}
                  />
                </svg>
                <span className="max-w-full truncate text-[10px] text-muted-foreground" title={r.label}>
                  {r.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
