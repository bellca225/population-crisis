import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { getRegion, indexOf, YEARS } from '../data/populationData';
import { formatIndex, getRiskColor, getRiskLevel, RISK_LABELS } from '../utils/extinction';
import { formatPeople } from '../utils/format';

const W = 320, H = 190, TOP = 26, BOTTOM = 162, LEFT = 4, RIGHT = 316;
const x = (i: number) => LEFT + (i / (YEARS.length - 1)) * (RIGHT - LEFT);

export default function RegionDetail({ code }: { code: string }) {
  const { selectedYear, setSelectedRegion } = useAppStore();
  const region = getRegion(code);
  if (!region) return null;

  const { women, elderly } = region;
  const now = YEARS.indexOf(selectedYear);
  const end = YEARS.length - 1;
  const index = indexOf(region, selectedYear);
  const max = Math.max(...women, ...elderly);
  const y = (people: number) => BOTTOM - (people / max) * (BOTTOM - TOP);
  const line = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const womenOnTop = women[end] > elderly[end];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl leading-snug font-bold" aria-live="polite">{region.fullName}</h2>
        <button onClick={() => setSelectedRegion(null)} className="-mt-2 -mr-2 min-h-11 shrink-0 px-2 text-[15px] underline underline-offset-4">닫기</button>
      </div>

      <div className="flex items-end gap-3">
        <span className="text-6xl leading-none font-extrabold tracking-tight tabular-nums">{formatIndex(index)}</span>
        <span className="flex items-center gap-2 pb-1 font-bold">
          <span className="size-4" style={{ backgroundColor: getRiskColor(index) }} />
          {RISK_LABELS[getRiskLevel(index)]}
        </span>
      </div>

      <p className="leading-relaxed">
        {selectedYear}년에는 65세 이상이 {formatPeople(elderly[now])} 명, 20~39세 여성이 {formatPeople(women[now])} 명입니다.
      </p>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img"
        aria-label={`${YEARS[0]}년부터 ${YEARS[end]}년까지 65세 이상은 ${formatPeople(elderly[0])} 명에서 ${formatPeople(elderly[end])} 명, 20~39세 여성은 ${formatPeople(women[0])} 명에서 ${formatPeople(women[end])} 명으로 변했습니다.`}>
        <line x1={LEFT} x2={RIGHT} y1={BOTTOM} y2={BOTTOM} stroke="var(--color-ink)" />
        <line x1={x(now)} x2={x(now)} y1={TOP} y2={BOTTOM} stroke="var(--color-line)" strokeWidth="2" />
        <polyline points={line(elderly)} fill="none" stroke="var(--color-old)" strokeWidth="3.5" strokeLinejoin="round" />
        <polyline points={line(women)} fill="none" stroke="var(--color-young)" strokeWidth="3.5" strokeLinejoin="round" />
        <g fontSize="13" fontWeight="700" textAnchor="end">
          <text x={RIGHT} y={y(elderly[end]) + (womenOnTop ? 20 : -9)} fill="var(--color-old)">65세 이상</text>
          <text x={RIGHT} y={y(women[end]) + (womenOnTop ? -9 : elderly[end] / women[end] > 6 ? -9 : 20)} fill="var(--color-young)">20~39세 여성</text>
        </g>
        <g fontSize="13" fill="var(--color-ink)">
          <text x={LEFT} y={H - 9}>{YEARS[0]}</text>
          <text x={RIGHT} y={H - 9} textAnchor="end">{YEARS[end]}</text>
        </g>
      </svg>

      <Link to={`/home?region=${code}`} className="flex min-h-11 items-center justify-center bg-ink px-4 font-bold text-sea hover:bg-white">
        내 나이에 맞춰 보기
      </Link>
    </div>
  );
}
