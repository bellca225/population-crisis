import { RISK_COLORS, RISK_LABELS } from '../utils/extinction';
import type { RiskLevel } from '../types';

const LEVELS: RiskLevel[] = ['safe', 'normal', 'caution', 'risk', 'high-risk'];

export default function Legend() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-xs text-slate-400 font-medium mb-1">소멸위험지수 범례</div>
      {LEVELS.map(level => (
        <div key={level} className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-sm flex-shrink-0"
            style={{ backgroundColor: RISK_COLORS[level] }}
          />
          <span className="text-xs text-slate-300">{RISK_LABELS[level]}</span>
          <span className="text-xs text-slate-500 ml-auto">
            {level === 'safe' && '≥ 1.5'}
            {level === 'normal' && '1.0 ~ 1.5'}
            {level === 'caution' && '0.5 ~ 1.0'}
            {level === 'risk' && '0.2 ~ 0.5'}
            {level === 'high-risk' && '< 0.2'}
          </span>
        </div>
      ))}
    </div>
  );
}
