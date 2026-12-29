import { getRiskLevel, RISK_LABELS } from '../utils/extinction';

interface Props { x: number; y: number; name: string; index: number; maxX: number }

export default function Tooltip({ x, y, name, index, maxX }: Props) {
  return (
    <div
      className="pointer-events-none absolute z-10 w-44 border-2 border-ink bg-blank px-3 py-2 text-[15px] leading-snug"
      style={{ left: Math.max(4, Math.min(x + 14, maxX - 180)), top: Math.max(y - 64, 4) }}
    >
      <b className="block">{name}</b>
      {index.toFixed(2)}, {RISK_LABELS[getRiskLevel(index)]}
    </div>
  );
}
