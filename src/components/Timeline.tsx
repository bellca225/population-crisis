import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { YEARS, getDataByYear } from '../data/populationData';
import { getRiskColor, RISK_LINE } from '../utils/extinction';

const LAST = YEARS[YEARS.length - 1];

/** 한 해가 한 줄, 시도 하나가 한 칸입니다. 위에서부터 지수가 높은 순서로 쌓습니다. */
export default function Timeline() {
  const { selectedYear, selectedRegionCode, setYear } = useAppStore();
  const [playing, setPlaying] = useState(false);

  const columns = useMemo(
    () => YEARS.map(year => ({
      year,
      regions: getDataByYear(year).sort((a, b) => b.extinctionIndex - a.extinctionIndex),
    })),
    [],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (selectedYear >= LAST) setPlaying(false);
      else setYear(selectedYear + 1);
    }, 900);
    return () => clearTimeout(timer);
  }, [playing, selectedYear, setYear]);

  const togglePlay = () => {
    if (!playing && selectedYear === LAST) setYear(YEARS[0]);
    setPlaying(p => !p);
  };

  return (
    <div className="sticky bottom-0 z-20 flex shrink-0 items-end gap-3 border-t-2 border-ink bg-field px-5 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:static lg:gap-8 lg:px-8">
      <button
        onClick={togglePlay}
        className="mb-1 min-h-11 shrink-0 bg-ink px-3 text-[15px] font-bold text-field hover:bg-[#0d3b2e] lg:px-5"
      >
        {playing ? '멈추기' : '재생'}
      </button>

      <div role="group" aria-label="연도 고르기" className="grid flex-1 grid-cols-9 gap-1 lg:gap-2">
        {columns.map(({ year, regions }) => {
          const current = year === selectedYear;
          const risky = regions.filter(r => r.extinctionIndex < RISK_LINE).length;
          return (
            <button
              key={year}
              onClick={() => { setPlaying(false); setYear(year); }}
              aria-pressed={current}
              aria-label={`${year}년, 위험한 시도 ${risky}곳`}
              className="group min-w-0"
            >
              <span className={`flex flex-col gap-px border-2 p-px ${current ? 'border-ink' : 'border-transparent group-hover:border-furrow'}`}>
                {regions.map(r => (
                  <span
                    key={r.code}
                    className={`h-[3px] lg:h-[5px] ${r.code === selectedRegionCode ? 'relative z-10 outline-2 outline-ink' : ''}`}
                    style={{ backgroundColor: getRiskColor(r.extinctionIndex) }}
                  />
                ))}
              </span>
              <span className={`block pt-1 text-[13px] tabular-nums lg:text-[15px] ${current ? 'font-bold' : ''}`}>
                <span className="hidden sm:inline">{year}</span>
                <span className="sm:hidden">’{String(year).slice(2)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
