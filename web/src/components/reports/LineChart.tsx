import type { ReportCountEntry } from '@/hooks/useReports';

interface LineChartProps {
  data: ReportCountEntry[];
  title?: string;
}

export function LineChart({ data, title }: LineChartProps) {
  const width = 600;
  const height = 200;
  const padX = 40;
  const padY = 20;

  const rows = data.slice(-60);
  const max = Math.max(...rows.map((r) => r.count), 1);

  if (rows.length === 0) {
    return (
      <div>
        {title && <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>}
        <p className="text-sm text-muted-foreground py-8 text-center">Sin datos en este período</p>
      </div>
    );
  }

  const points = rows.map((r, i) => {
    const x = padX + (i / Math.max(rows.length - 1, 1)) * (width - padX * 2);
    const y = height - padY - (r.count / max) * (height - padY * 2);
    return { ...r, x, y };
  });

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${path} L${points[points.length - 1].x.toFixed(1)},${height - padY} L${points[0].x.toFixed(1)},${height - padY} Z`;

  const labelEvery = Math.ceil(points.length / 8);

  return (
    <div>
      {title && <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label={title || 'Gráfica de línea'}>
        <defs>
          <linearGradient id="line-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--secondary)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--secondary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line
            key={f}
            x1={padX}
            x2={width - padX}
            y1={height - padY - f * (height - padY * 2)}
            y2={height - padY - f * (height - padY * 2)}
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        ))}
        <path d={area} fill="url(#line-area)" />
        <path d={path} fill="none" stroke="var(--secondary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) =>
          i % labelEvery === 0 ? (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y} r="3.5" fill="var(--secondary)" />
              <text x={p.x} y={height - 6} textAnchor="middle" className="fill-muted-foreground" fontSize="10">
                {p.label}
              </text>
            </g>
          ) : null,
        )}
      </svg>
    </div>
  );
}
