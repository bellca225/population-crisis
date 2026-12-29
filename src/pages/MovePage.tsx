import { useMemo, useState } from 'react';
import KoreaMap from '../components/KoreaMap';
import Panel from '../components/Panel';
import { getRegion, provinces, YEARS } from '../data/populationData';
import { useAppStore } from '../store/useAppStore';
import { formatIndex, RISK_LINE } from '../utils/extinction';
import { formatExact, shortName } from '../utils/format';

interface Move { from: string; to: string; people: number }

export default function MovePage() {
  const { selectedYear } = useAppStore();
  // 해를 바꾸면 그 해의 인구로 처음부터 시작합니다.
  return <Game key={selectedYear} year={selectedYear} />;
}

function Game({ year }: { year: number }) {
  const [moves, setMoves] = useState<Move[]>([]);
  const [from, setFrom] = useState('31');
  const [to, setTo] = useState('36');
  const [people, setPeople] = useState(0);
  const [picking, setPicking] = useState<'from' | 'to'>('from');

  const i = YEARS.indexOf(year);
  const women = useMemo(() => {
    const result = new Map(provinces.map(p => [p.code, p.women[i]]));
    for (const m of moves) {
      result.set(m.from, result.get(m.from)! - m.people);
      result.set(m.to, result.get(m.to)! + m.people);
    }
    return result;
  }, [moves, i]);

  const same = from === to;
  const pending = same ? 0 : people;
  const after = new Map(women);
  after.set(from, after.get(from)! - pending);
  after.set(to, after.get(to)! + pending);

  const elderly = (code: string) => getRegion(code)!.elderly[i];
  const isRisky = (code: string, source: Map<string, number>) => source.get(code)! / elderly(code) < RISK_LINE;
  const values = new Map(provinces.map(p => [p.code, { name: p.name, index: after.get(p.code)! / p.elderly[i] }]));
  const risky = provinces.filter(p => isRisky(p.code, women));
  const moved = moves.reduce((sum, m) => sum + m.people, 0);
  const solved = risky.length === 0;

  const limit = Math.floor(women.get(from)! / 2);
  const needed = Math.max(0, Math.ceil(elderly(to) * RISK_LINE - women.get(to)!));

  // 이대로 두고 한 해가 지나면: 시도마다 지난 한 해의 증감이 한 번 더 이어진다고 봅니다.
  const a = Math.max(i - 1, 0);
  const b = a + 1;
  const nextYearRisky = provinces.filter(p =>
    (women.get(p.code)! * p.women[b] / p.women[a]) / (p.elderly[i] * p.elderly[b] / p.elderly[a]) < RISK_LINE);

  const pick = (which: 'from' | 'to', code: string) => {
    if (which === 'from') setFrom(code); else setTo(code);
    setPeople(0);
    setPicking(which === 'from' ? 'to' : 'from');
  };

  const send = () => {
    if (!pending) return;
    setMoves([...moves, { from, to, people: pending }]);
    setPeople(0);
  };

  const name = (code: string) => shortName(getRegion(code)!.name);
  const side = (which: 'from' | 'to', code: string, label: string) => {
    const now = women.get(code)! / elderly(code);
    const next = after.get(code)! / elderly(code);
    return (
      <div className={`flex-1 border-2 bg-white p-3 ${picking === which ? 'border-ink' : 'border-transparent'}`} onFocus={() => setPicking(which)}>
        <label className="text-[15px] text-mute" htmlFor={which}>{label}</label>
        <select
          id={which}
          value={code}
          onClick={() => setPicking(which)}
          onChange={e => pick(which, e.target.value)}
          className="-ml-1 block min-h-11 w-full bg-white text-xl font-bold"
        >
          {provinces.map(p => <option key={p.code} value={p.code}>{shortName(p.name)}</option>)}
        </select>
        <p className="tabular-nums">
          {formatIndex(now)}
          {pending > 0 && <b className={next < RISK_LINE ? 'text-alarm' : ''}> → {formatIndex(next)}</b>}
        </p>
      </div>
    );
  };

  return (
    <>
      <Panel title={solved ? (moved ? `${year}년, 모두 위험에서 벗어났습니다` : `${year}년에는 위험한 시도가 없습니다`) : `위험한 시도 ${risky.length}곳을 구해 보세요`}>
        <p>
          {year}년 인구에서 20~39세 여성을 옮겨, 시도 17곳의 지수를 모두 0.5 이상으로 만들면 됩니다. 한 곳이 살아나면 다른 곳은 그만큼 비어요.
        </p>
        <p className="text-lg">지금까지 옮긴 사람 <b className="tabular-nums">{formatExact(moved)}</b></p>
      </Panel>

      <div className="relative h-[48svh] shrink-0 lg:h-auto lg:min-w-0 lg:flex-1">
        <KoreaMap layer="provinces" values={values} selected={[from, to]} onSelect={code => pick(picking, code)} label="옮긴 뒤의 시도별 소멸위험지수 지도" />
      </div>

      <aside className="flex flex-col gap-5 p-5 lg:w-[23rem] lg:shrink-0 lg:overflow-y-auto lg:p-8">
        {solved ? (
          <div className="flex flex-col gap-3 bg-white p-4 leading-relaxed" role="status">
            <h2 className="text-xl font-bold">{moved ? `${formatExact(moved)}이 이사해야 했습니다` : '1년 뒤는 어떨까요?'}</h2>
            <p>
              {nextYearRisky.length
                ? <>지난 한 해의 변화가 한 번 더 이어지면, 1년 뒤에는 <b className="text-alarm">{nextYearRisky.map(p => shortName(p.name)).join(', ')}</b> {nextYearRisky.length}곳이 위험 단계에 들어갑니다. 65세 이상이 계속 늘기 때문에, 사람을 옮겨 0.5를 맞춰도 오래가지 않습니다.</>
                : '지난 한 해의 변화가 한 번 더 이어져도 1년 뒤까지는 모두 0.5를 넘습니다.'}
            </p>
            <p className="text-[13px] text-mute">시도 평균으로 본 결과입니다. 그 안의 시군구는 여전히 위험할 수 있습니다.</p>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              {side('from', from, '보내는 곳')}
              {side('to', to, '받는 곳')}
            </div>
            <p className="text-[15px] text-mute">지도를 누르면 {picking === 'from' ? '보내는 곳' : '받는 곳'}이 바뀝니다.</p>
            {same ? <p>서로 다른 두 곳을 골라 주세요.</p> : (
              <>
                <label className="block">
                  <span className="flex items-baseline justify-between">옮길 사람 <b className="text-2xl tabular-nums">{formatExact(people)}</b></span>
                  <input type="range" min={0} max={limit} step={100} value={people} onChange={e => setPeople(Number(e.target.value))} className="h-11 w-full accent-ink" />
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPeople(Math.min(needed, limit))}
                    disabled={!needed}
                    className="min-h-12 flex-1 border-2 border-ink bg-white px-2 font-bold disabled:border-line disabled:text-mute"
                  >
                    {needed ? `${name(to)} 0.5까지` : `${name(to)}은 이미 0.5 이상`}
                  </button>
                  <button onClick={send} disabled={!pending} className="min-h-12 flex-1 bg-ink px-2 font-bold text-white disabled:bg-line disabled:text-mute">
                    옮기기
                  </button>
                </div>
              </>
            )}
            <div>
              <h2 className="pb-2 font-bold">아직 위험한 곳과 모자란 사람</h2>
              <ul className="flex flex-wrap gap-2">
                {risky.map(p => (
                  <li key={p.code}>
                    <button onClick={() => pick('to', p.code)} className={`min-h-11 bg-white px-3 text-[15px] tabular-nums ${p.code === to ? 'outline-2 outline-ink' : ''}`}>
                      {shortName(p.name)} <b className="text-alarm">{formatExact(Math.ceil(p.elderly[i] * RISK_LINE - women.get(p.code)!))}</b>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
        {moves.length > 0 && (
          <div className="flex gap-4 text-[15px]">
            <button className="min-h-11 underline underline-offset-4" onClick={() => { setMoves(moves.slice(0, -1)); setPeople(0); }}>하나 되돌리기</button>
            <button className="min-h-11 underline underline-offset-4" onClick={() => { setMoves([]); setPeople(0); }}>처음부터</button>
          </div>
        )}
      </aside>
    </>
  );
}
