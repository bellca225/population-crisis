import { useAppStore } from '../store/useAppStore';
import { getDataByYear } from '../data/populationData';
import { getRiskColor, RISK_LINE } from '../utils/extinction';

const FULL = 2; // 막대가 꽉 차는 지수

export default function RankingList() {
  const { selectedYear, setSelectedRegion } = useAppStore();
  const data = getDataByYear(selectedYear).sort((a, b) => a.extinctionIndex - b.extinctionIndex);

  return (
    <div className="flex flex-col">
      <h2 className="pb-2 font-bold">지수가 낮은 순서</h2>
      <ol className="flex flex-1 flex-col">
        {data.map(region => (
          <li key={region.code} className="flex flex-1">
            <button
              onClick={() => setSelectedRegion(region.code)}
              className="grid min-h-10 w-full grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-left hover:underline lg:min-h-0 lg:py-0.5 lg:leading-tight"
            >
              <span className="truncate text-[15px]">{region.name}</span>
              <span aria-hidden="true" className="relative h-3.5">
                <span
                  className="absolute inset-y-0 left-0 border border-ink transition-[width] duration-300 ease-out motion-reduce:transition-none"
                  style={{ width: `${Math.min(region.extinctionIndex / FULL, 1) * 100}%`, backgroundColor: getRiskColor(region.extinctionIndex) }}
                />
                <span className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${(RISK_LINE / FULL) * 100}%` }} />
              </span>
              <span className="text-right font-bold tabular-nums">{region.extinctionIndex.toFixed(2)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="pt-2 text-[13px]">세로줄은 위험 단계가 시작되는 0.5입니다.</p>
    </div>
  );
}
