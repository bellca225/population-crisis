import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { getDataByCode, YEARS } from '../data/populationData';
import { getRiskColor, getRiskLevel, RISK_LABELS } from '../utils/extinction';
import { formatPeople } from '../utils/format';

const W = 320, H = 190, TOP = 26, BOTTOM = 162, LEFT = 4, RIGHT = 316;
const x = (year: number) => LEFT + ((year - YEARS[0]) / (YEARS.length - 1)) * (RIGHT - LEFT);

export default function RegionDetail({ code }: { code: string }) {
  const { selectedYear, setSelectedRegion } = useAppStore();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const data = getDataByCode(code);
  const now = data.find(d => d.year === selectedYear);

  useEffect(() => { headingRef.current?.focus({ preventScroll: true }); }, [code]);
  if (!now) return null;

  const max = Math.max(...data.flatMap(d => [d.female2039, d.elderly65]));
  const y = (people: number) => BOTTOM - (people / max) * (BOTTOM - TOP);
  const line = (key: 'female2039' | 'elderly65') => data.map(d => `${x(d.year)},${y(d[key])}`).join(' ');
  const first = data[0], last = data[data.length - 1];
  const crossed = data.find(d => d.elderly65 > d.female2039);
  const womenOnTop = last.female2039 > last.elderly65;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="font-sign text-2xl leading-tight outline-none">{now.name}</h2>
        <button onClick={() => setSelectedRegion(null)} className="-mt-2 -mr-2 min-h-11 shrink-0 px-2 text-[15px] underline underline-offset-4">
          전체 순서 보기
        </button>
      </div>

      <div className="flex items-end gap-3">
        <span className="font-sign text-6xl leading-none tabular-nums">{now.extinctionIndex.toFixed(2)}</span>
        <span className="flex items-center gap-2 pb-1 font-bold">
          <span className="size-4 border border-ink" style={{ backgroundColor: getRiskColor(now.extinctionIndex) }} />
          {RISK_LABELS[getRiskLevel(now.extinctionIndex)]}
        </span>
      </div>

      <p className="leading-relaxed">
        {selectedYear}년에는 65세 이상이 {formatPeople(now.elderly65)} 명, 20~39세 여성이 {formatPeople(now.female2039)} 명입니다.{' '}
        {crossed && (crossed === first
          ? `${first.year}년에도 이미 65세 이상이 더 많았습니다.`
          : `${crossed.year}년부터 65세 이상이 더 많아졌습니다.`)}
      </p>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img"
        aria-label={`${first.year}년부터 ${last.year}년까지 65세 이상은 ${formatPeople(first.elderly65)} 명에서 ${formatPeople(last.elderly65)} 명, 20~39세 여성은 ${formatPeople(first.female2039)} 명에서 ${formatPeople(last.female2039)} 명으로 변했습니다.`}>
        <line x1={LEFT} x2={RIGHT} y1={BOTTOM} y2={BOTTOM} stroke="var(--color-ink)" />
        <line x1={x(selectedYear)} x2={x(selectedYear)} y1={TOP} y2={BOTTOM} stroke="var(--color-furrow)" strokeWidth="2" />
        <polyline points={line('elderly65')} fill="none" stroke="#8a4b0c" strokeWidth="4" strokeLinejoin="round" />
        <polyline points={line('female2039')} fill="none" stroke="#2c6b47" strokeWidth="4" strokeLinejoin="round" />
        <g fontSize="13" fontWeight="700" textAnchor="end">
          <text x={RIGHT} y={y(last.elderly65) + (womenOnTop ? 20 : -9)} fill="#6e3a07">65세 이상</text>
          <text x={RIGHT} y={y(last.female2039) + (womenOnTop ? -9 : 20)} fill="#1d5235">20~39세 여성</text>
        </g>
        <g fontSize="13" fill="var(--color-ink)">
          <text x={LEFT} y={H - 9}>{first.year}</text>
          <text x={RIGHT} y={H - 9} textAnchor="end">{last.year}</text>
        </g>
      </svg>
    </div>
  );
}
