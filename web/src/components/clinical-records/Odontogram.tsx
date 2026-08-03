// FDI notation: quadrants 1-4, teeth 1-8 each
// Upper right: 11-18, Upper left: 21-28, Lower left: 31-38, Lower right: 41-48
const TEETH = [
  // Upper right (quadrant 1) — displayed on viewer's left
  { num: 18, x: 40,  y: 10, label: '18' }, { num: 17, x: 80,  y: 10, label: '17' },
  { num: 16, x: 120, y: 10, label: '16' }, { num: 15, x: 160, y: 10, label: '15' },
  { num: 14, x: 200, y: 10, label: '14' }, { num: 13, x: 240, y: 10, label: '13' },
  { num: 12, x: 280, y: 10, label: '12' }, { num: 11, x: 320, y: 10, label: '11' },
  // Upper left (quadrant 2) — displayed on viewer's right
  { num: 21, x: 400, y: 10, label: '21' }, { num: 22, x: 440, y: 10, label: '22' },
  { num: 23, x: 480, y: 10, label: '23' }, { num: 24, x: 520, y: 10, label: '24' },
  { num: 25, x: 560, y: 10, label: '25' }, { num: 26, x: 600, y: 10, label: '26' },
  { num: 27, x: 640, y: 10, label: '27' }, { num: 28, x: 680, y: 10, label: '28' },
  // Lower left (quadrant 3) — displayed on viewer's right, bottom
  { num: 38, x: 680, y: 70, label: '38' }, { num: 37, x: 640, y: 70, label: '37' },
  { num: 36, x: 600, y: 70, label: '36' }, { num: 35, x: 560, y: 70, label: '35' },
  { num: 34, x: 520, y: 70, label: '34' }, { num: 33, x: 480, y: 70, label: '33' },
  { num: 32, x: 440, y: 70, label: '32' }, { num: 31, x: 400, y: 70, label: '31' },
  // Lower right (quadrant 4) — displayed on viewer's left, bottom
  { num: 41, x: 320, y: 70, label: '41' }, { num: 42, x: 280, y: 70, label: '42' },
  { num: 43, x: 240, y: 70, label: '43' }, { num: 44, x: 200, y: 70, label: '44' },
  { num: 45, x: 160, y: 70, label: '45' }, { num: 46, x: 120, y: 70, label: '46' },
  { num: 47, x: 80,  y: 70, label: '47' }, { num: 48, x: 40,  y: 70, label: '48' },
];

const CONDITION_COLORS: Record<string, string> = {
  HEALTHY: '#E6F5F3',
  CARIES: '#FEF3C7',
  FILLED: '#DBEAFE',
  CROWN: '#FCE7F3',
  MISSING: '#E5E7EB',
  EXTRACTION_INDICATED: '#FEE2E2',
  IMPLANT: '#D1FAE5',
  ROOT_CANAL: '#EDE9FE',
  FRACTURED: '#FFEDD5',
  OBSERVATION: '#F3F4F6',
  OTHER: '#F3F4F6',
};

const CONDITION_LABELS: Record<string, string> = {
  HEALTHY: 'Sano', CARIES: 'Caries', FILLED: 'Obturado', CROWN: 'Corona',
  MISSING: 'Ausente', EXTRACTION_INDICATED: 'Extracción', IMPLANT: 'Implante',
  ROOT_CANAL: 'Endodoncia', FRACTURED: 'Fracturado', OBSERVATION: 'Observación', OTHER: 'Otro',
};

export interface ToothData { toothNumber: number; condition: string; notes?: string | null; }

interface Props {
  teeth: ToothData[];
  selectedTooth: number | null;
  onSelect: (n: number) => void;
  readOnly?: boolean;
}

export default function Odontogram({ teeth, selectedTooth, onSelect, readOnly = false }: Props) {
  const toothMap: Record<number, ToothData> = {};
  teeth.forEach((t) => { toothMap[t.toothNumber] = t; });

  return (
    <div className="overflow-x-auto -mx-4 px-4">
      <div className="min-w-[760px] max-w-[800px] mx-auto">
        {/* Legend */}
        <div className="flex flex-wrap gap-2 mb-3 justify-center">
          {Object.entries(CONDITION_LABELS).map(([key, label]) => (
            <span key={key} className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1" style={{ backgroundColor: CONDITION_COLORS[key] }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: key === 'HEALTHY' ? '#4DB6AC' : key === 'CARIES' ? '#F59E0B' : '#6B7280' }} />
              {label}
            </span>
          ))}
        </div>

        <svg viewBox="0 0 760 140" className="w-full" role="img" aria-label="Odontograma dental — notación FDI">
          {/* Quadrant labels */}
          <text x="370" y="8" textAnchor="middle" className="text-[10px] fill-[rgba(29,43,46,0.50)] font-semibold">Superior derecho (1)</text>
          <text x="570" y="8" textAnchor="middle" className="text-[10px] fill-[rgba(29,43,46,0.50)] font-semibold">Superior izquierdo (2)</text>
          <text x="570" y="130" textAnchor="middle" className="text-[10px] fill-[rgba(29,43,46,0.50)] font-semibold">Inferior izquierdo (3)</text>
          <text x="370" y="130" textAnchor="middle" className="text-[10px] fill-[rgba(29,43,46,0.50)] font-semibold">Inferior derecho (4)</text>

          {/* Center line */}
          <line x1="380" y1="0" x2="380" y2="140" stroke="rgba(29,43,46,0.12)" strokeWidth="1" strokeDasharray="4,4" />

          {TEETH.map((tooth) => {
            const data = toothMap[tooth.num];
            const condition = data?.condition || 'HEALTHY';
            const fill = CONDITION_COLORS[condition] || CONDITION_COLORS.HEALTHY;
            const isSelected = selectedTooth === tooth.num;
            const isUpper = tooth.num < 30;

            return (
              <g
                key={tooth.num}
                onClick={readOnly ? undefined : () => onSelect(tooth.num)}
                className={readOnly ? undefined : 'cursor-pointer'}
                role={readOnly ? undefined : 'button'}
                aria-label={`Diente ${tooth.num}: ${CONDITION_LABELS[condition]}`}
                tabIndex={readOnly ? undefined : 0}
                onKeyDown={readOnly ? undefined : (e) => { if (e.key === 'Enter' || e.key === ' ') onSelect(tooth.num); }}
              >
                {/* Tooth shape */}
                <rect
                  x={tooth.x} y={tooth.y}
                  width="32" height={isUpper ? 45 : 45}
                  rx="6" ry="6"
                  fill={fill}
                  stroke={isSelected ? '#4FC3F7' : 'rgba(29,43,46,0.2)'}
                  strokeWidth={isSelected ? 2.5 : 1}
                />
                {/* Root area for lower teeth */}
                {!isUpper && (
                  <>
                    <rect x={tooth.x + 6} y={tooth.y + 45} width="8" height="10" rx="3" fill={fill} stroke="rgba(29,43,46,0.2)" strokeWidth="1" />
                    <rect x={tooth.x + 18} y={tooth.y + 45} width="8" height="10" rx="3" fill={fill} stroke="rgba(29,43,46,0.2)" strokeWidth="1" />
                  </>
                )}
                {/* Tooth number */}
                <text x={tooth.x + 16} y={tooth.y + (isUpper ? 30 : 28)} textAnchor="middle" className="text-[10px] font-bold" fill={condition === 'HEALTHY' ? 'rgba(29,43,46,0.40)' : '#1D2B2E'}>{tooth.label}</text>
                {/* Condition indicator dot */}
                {condition !== 'HEALTHY' && (
                  <circle cx={tooth.x + 16} cy={tooth.y + (isUpper ? 40 : 50)} r="3" fill="#1D2B2E" opacity="0.6" />
                )}
              </g>
            );
          })}
        </svg>

        {!readOnly && <p className="text-center text-xs text-[rgba(29,43,46,0.40)] mt-2">Selecciona un diente para consultar y actualizar su condición</p>}
      </div>
    </div>
  );
}

export { CONDITION_LABELS, CONDITION_COLORS };
