import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Nav from '../components/Nav';
import { indexOf, municipalities, nation, provinces, YEARS } from '../data/populationData';
import { loadLights } from '../story/lights';
import { createStage, SCENES, type SceneName, type Stage } from '../story/stage';
import { getRiskLevel, RISK_LABELS, RISK_LINE } from '../utils/extinction';
import '../story/story.css';

const LAST = YEARS.length - 1;
const riskyIn = (year: number) => municipalities.filter(m => indexOf(m, year) < RISK_LINE).length;
const RISKY = YEARS.map(riskyIn);
const isSmall = () => innerWidth < 760;

export default function StoryPage() {
  const box = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const sections = useRef<Partial<Record<SceneName, HTMLElement>>>({});
  const stage = useRef<Stage | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [y, setY] = useState(0);
  const [town, setTown] = useState(-1);
  const [slide, setSlide] = useState(LAST);
  const [playing, setPlaying] = useState(false);
  const [small] = useState(isSmall);

  useEffect(() => {
    let gone = false;
    scrollTo(0, 0);
    loadLights(small ? 2 : 1)
      .then(lights => {
        if (gone) return;
        stage.current = createStage({
          box: box.current!, labels: labels.current!, lights, onYear: setY, onPick: setTown,
          sections: sections.current as Record<SceneName, HTMLElement>,
        });
        setState('ready');
      })
      .catch(error => { console.error(error); if (!gone) setState('failed'); });
    return () => { gone = true; stage.current?.dispose(); stage.current = null; };
  }, [small]);

  useEffect(() => { stage.current?.pick(town); }, [town]);
  useEffect(() => { stage.current?.setYear(slide); }, [slide]);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => (slide >= LAST ? setPlaying(false) : setSlide(s => Math.min(LAST, Math.floor(s) + 1))), 900);
    return () => clearTimeout(timer);
  }, [playing, slide]);

  const groups = useMemo(() => provinces.map(p => ({
    name: p.name,
    towns: municipalities.map((m, i) => ({ i, name: m.name, sido: m.sido })).filter(m => m.sido === p.code).sort((a, b) => a.name.localeCompare(b.name, 'ko')),
  })), []);

  const year = YEARS[y];
  const women = nation.women[y], elders = nation.elderly[y];
  const place = municipalities[town];
  const scene = (name: SceneName) => ({ 'data-scene': name, ref: (el: HTMLElement | null) => { if (el) sections.current[name] = el; } });

  return (
    <div className="story">
      <div ref={box} className="story-sky" />
      <div ref={labels} className="story-labels" aria-hidden="true" />
      <div className="story-nav"><Nav /></div>
      <main>
        <section {...scene(SCENES[0])}>
          <div className="say">
            <h1>사람이 빛이라면</h1>
            <p>빛 하나가 {small ? 400 : 200}명입니다. <b className="young">붉은 빛</b>은 20~39세 여성, <b className="old">푸른 빛</b>은 65세 이상입니다.</p>
            {state === 'loading' && <p role="status">빛을 모으는 중입니다.</p>}
            {state === 'failed' && <p role="alert">이 기기에서는 빛을 그리지 못했습니다. <Link to="/map">색으로 칠한 지도로 보기</Link></p>}
          </div>
        </section>
        <section {...scene('years')}>
          <div className="say">
            <p className="year">{year}</p>
            <h2 className="count"><strong>{RISKY[y]}</strong>곳이 위험합니다</h2>
            <p>시군구 {municipalities.length}곳 가운데, 20~39세 여성이 65세 이상의 절반에도 못 미치는 곳입니다.</p>
          </div>
        </section>
        <section {...scene('line')}>
          <div className="say">
            <p className="year">{year}</p>
            <h2>해마다 더 많은 동네가 위험해집니다</h2>
            <p>빛 뭉치 하나가 시군구 한 곳이고, {small ? '위쪽' : '오른쪽'}일수록 20~39세 여성의 비율이 높습니다. {YEARS[0]}년 {RISKY[0]}곳, {YEARS[LAST]}년에는 {RISKY[LAST]}곳이 위험 쪽에 있습니다.</p>
          </div>
        </section>
        <section {...scene('two')}>
          <div className="say">
            <p className="year">{year}</p>
            <h2>{y === 0 ? `${year}년에는 거의 같았습니다` : `이제 65세 이상이 ${(elders / women).toFixed(1)}배입니다`}</h2>
            <p>{y === 0
              ? '20~39세 여성이 65세 이상보다 조금 더 많았습니다.'
              : `${YEARS[0]}년보다 20~39세 여성은 ${Math.round((1 - women / nation.women[0]) * 100)}% 줄고, 65세 이상은 ${Math.round((elders / nation.elderly[0] - 1) * 100)}% 늘었습니다.`}</p>
          </div>
        </section>
        <section {...scene('explore')}>
          <div className="say">
            <h2 aria-live="polite">{place ? place.name : '동네를 골라 보세요'}</h2>
            {place ? (
              <p>
                20~39세 여성 <b className="young">{place.women[y].toLocaleString()}명</b>, 65세 이상 <b className="old">{place.elderly[y].toLocaleString()}명</b>. 여성 한 명에 65세 이상이 <b>{(place.elderly[y] / place.women[y]).toFixed(1)}명</b>꼴로, {RISK_LABELS[getRiskLevel(indexOf(place, year))]} 단계입니다.
              </p>
            ) : <p>지도에서 누르거나 아래에서 고르면 그 동네로 가까이 갑니다.</p>}
            <div className="tools">
              <select aria-label="시군구" value={town} onChange={e => setTown(Number(e.target.value))}>
                <option value={-1}>전국</option>
                {groups.map(g => <optgroup key={g.name} label={g.name}>{g.towns.map(t => <option key={t.i} value={t.i}>{t.name}</option>)}</optgroup>)}
              </select>
              <div className="time">
                <button onClick={() => { if (!playing && slide >= LAST) setSlide(0); setPlaying(p => !p); }}>{playing ? '멈추기' : '재생'}</button>
                <input type="range" min={0} max={LAST} step={0.01} value={slide} aria-label="연도" aria-valuetext={`${year}년`}
                  onChange={e => { setPlaying(false); setSlide(Number(e.target.value)); }} onPointerUp={() => setSlide(Math.round)}
                  onKeyDown={e => {
                    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
                    if (!step) return;
                    e.preventDefault(); setPlaying(false); setSlide(s => Math.min(LAST, Math.max(0, Math.round(s) + step)));
                  }} />
                <output>{year}</output>
              </div>
              <div className="more">
                <Link to="/map">색 지도로 자세히 보기</Link>
                <Link to={place ? `/home?region=${place.code}` : '/home'}>내 나이에 맞춰 보기</Link>
              </div>
            </div>
            <p className="source">인구: 행정안전부·통계청 KOSIS 주민등록인구, 매년 12월 말. 경계: 통계청 통계지리정보서비스 2018년. 빛은 시군구 안에 고르게 흩뿌린 것으로, 실제 사는 자리가 아닙니다. 줄 세운 화면의 뭉치는 겹치지 않게 조금씩 밀어 놓았습니다.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
