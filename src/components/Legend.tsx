import { RISK_COLORS, RISK_LABELS, RISK_LEVELS } from '../utils/extinction';

const FLOOR = { safe: '1.5 이상', normal: '1.0 이상', caution: '0.5 이상', risk: '0.2 이상', 'high-risk': '0.2 미만' };

export default function Legend() {
  return (
    <ul aria-label="색과 단계" className="grid max-w-md grid-cols-5">
      {RISK_LEVELS.map(level => (
        <li key={level} className="text-[13px] leading-snug">
          <span className="mb-1.5 block h-4 border border-ink" style={{ backgroundColor: RISK_COLORS[level] }} />
          <span className="block font-bold">{RISK_LABELS[level]}</span>
          {FLOOR[level]}
        </li>
      ))}
    </ul>
  );
}
