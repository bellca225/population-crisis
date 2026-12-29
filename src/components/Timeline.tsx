import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { getRegion, indexOf, LAST_YEAR, municipalities, provinces, YEARS } from '../data/populationData';
import { getRiskColor, getRiskLevel, RISK_COLORS, RISK_LEVELS, RISK_LINE } from '../utils/extinction';

interface Props { unit: 'provinces' | 'municipalities' }

/** 한 해가 한 기둥입니다. 지수가 높은 곳부터 쌓고, 고른 지역의 자리를 검은 줄로 표시합니다. */
export default function Timeline({ unit }: Props) {
  const { selectedYear, selectedRegionCode, setYear } = useAppStore();
  const [playing, setPlaying] = useState(false);
  const regions = unit === 'provinces' ? provinces : municipalities;
  const selected = unit === 'municipalities' ? getRegion(selectedRegionCode) : undefined;

  const columns = useMemo(() => YEARS.map(year => {
    const values = regions.map(r => indexOf(r, year));
    return {
      year,
      risky: values.filter(v => v < RISK_LINE).length,
      stages: RISK_LEVELS.map(level => ({ level, count: values.filter(v => getRiskLevel(v) === level).length })),
    };
  }), [regions]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (selectedYear >= LAST_YEAR) setPlaying(false);
      else setYear(selectedYear + 1);
    }, 900);
    return () => clearTimeout(timer);
  }, [playing, selectedYear, setYear]);

  const togglePlay = () => {
    if (!playing && selectedYear === LAST_YEAR) setYear(YEARS[0]);
    setPlaying(p => !p);
  };

  /** 지수가 더 높은 곳의 비율 = 위에서부터의 자리 */
  const place = (year: number) => {
    if (!selected) return null;
    const mine = indexOf(selected, year);
    return (regions.filter(r => indexOf(r, year) > mine).length / regions.length) * 100;
  };

  return (
    <div className="sticky bottom-0 z-20 flex shrink-0 items-end gap-3 border-t border-line bg-white px-5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:static lg:gap-8 lg:px-8">
      <button onClick={togglePlay} className="mb-1 min-h-11 w-16 shrink-0 bg-ink text-[15px] font-bold text-white hover:bg-[#24405f] lg:w-20">
        {playing ? '멈추기' : '재생'}
      </button>
      <div role="group" aria-label="연도 고르기" className="grid flex-1 grid-cols-9 gap-1 lg:gap-3">
        {columns.map(({ year, risky, stages }) => {
          const current = year === selectedYear;
          const top = place(year);
          return (
            <button
              key={year}
              onClick={() => { setPlaying(false); setYear(year); }}
              aria-pressed={current}
              aria-label={`${year}년, 위험한 곳 ${risky}곳`}
              className="group min-w-0 text-[13px] tabular-nums lg:text-[15px]"
            >
              <span className={`block text-alarm ${current ? 'font-bold' : ''}`}>{risky}</span>
              <span className={`relative flex h-14 flex-col outline-offset-2 lg:h-16 ${current ? 'outline-3 outline-ink' : 'group-hover:outline-2 group-hover:outline-line'}`}>
                {stages.map(({ level, count }) => (
                  <span key={level} style={{ flexGrow: count, backgroundColor: RISK_COLORS[level] }} />
                ))}
                {top !== null && selected && (
                  <span
                    className="absolute -inset-x-0.5 h-2 -translate-y-1/2 border-2 border-ink"
                    style={{ top: `${top}%`, backgroundColor: getRiskColor(indexOf(selected, year)) }}
                  />
                )}
              </span>
              <span className={`block pt-1 ${current ? 'font-bold' : ''}`}>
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
