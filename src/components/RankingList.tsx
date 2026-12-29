import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { indexOf, municipalities } from '../data/populationData';
import { formatIndex, getRiskColor } from '../utils/extinction';

const SHOWN = 12;

export default function RankingList() {
  const { selectedYear, setSelectedRegion } = useAppStore();
  const lowest = useMemo(
    () => municipalities
      .map(m => ({ ...m, index: indexOf(m, selectedYear) }))
      .sort((a, b) => a.index - b.index)
      .slice(0, SHOWN),
    [selectedYear],
  );

  return (
    <div>
      <h2 className="pb-1 text-lg font-bold">지수가 가장 낮은 {SHOWN}곳</h2>
      <ol>
        {lowest.map(region => (
          <li key={region.code}>
            <button
              onClick={() => setSelectedRegion(region.code)}
              className="flex min-h-11 w-full items-center gap-3 border-b border-line text-left hover:bg-white lg:min-h-9"
            >
              <span className="size-3 shrink-0" style={{ backgroundColor: getRiskColor(region.index) }} />
              <span className="flex-1 truncate">{region.fullName}</span>
              <span className="font-bold tabular-nums">{formatIndex(region.index)}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
