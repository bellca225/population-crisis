import { useAppStore } from '../store/useAppStore';
import { getDataByYear } from '../data/populationData';
import { getRiskColor, getRiskLevel, RISK_LABELS } from '../utils/extinction';

export default function RankingList() {
  const { selectedYear, selectedRegionCode, setSelectedRegion } = useAppStore();
  const data = getDataByYear(selectedYear)
    .sort((a, b) => a.extinctionIndex - b.extinctionIndex);

  return (
    <div className="flex flex-col gap-1">
      <div className="text-xs text-slate-400 font-medium mb-2">
        지역별 순위 <span className="text-slate-500">(낮을수록 위험)</span>
      </div>
      {data.map((region, i) => {
        const color = getRiskColor(region.extinctionIndex);
        const riskLevel = getRiskLevel(region.extinctionIndex);
        const isSelected = selectedRegionCode === region.code;

        return (
          <button
            key={region.code}
            onClick={() => setSelectedRegion(isSelected ? null : region.code)}
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all ${
              isSelected
                ? 'bg-slate-700/60 ring-1 ring-slate-500'
                : 'hover:bg-slate-800/60'
            }`}
          >
            <span className="text-xs text-slate-500 w-4 text-right flex-shrink-0">{i + 1}</span>
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: color }}
            />
            <span className="text-xs text-slate-200 flex-1 truncate">{region.name}</span>
            <span className="text-xs font-mono font-semibold" style={{ color }}>
              {region.extinctionIndex.toFixed(2)}
            </span>
            <span
              className="text-[10px] px-1.5 py-0.5 rounded font-medium"
              style={{ backgroundColor: `${color}20`, color }}
            >
              {RISK_LABELS[riskLevel]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
