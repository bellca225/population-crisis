import { useSearchParams } from 'react-router-dom';
import Panel from '../components/Panel';
import RegionPicker from '../components/RegionPicker';
import { getRegion, indexOf, LAST_YEAR, municipalities, nation, YEARS, type Region } from '../data/populationData';

const DEFAULT_REGION = municipalities.find(m => m.name === '의성군')!.code;
const DEFAULT_BIRTH = 1995;
const FUTURE = [LAST_YEAR + 5, LAST_YEAR + 10];

/** 20~39세 여성 한 명당 65세 이상 인구 */
const ratio = (r: Region, year: number) => 1 / indexOf(r, year);

/** 최근 5년의 변화가 그대로 이어진다고 보고 단순히 늘려 본 값 */
function project(r: Region, year: number): number {
  const yearly = (ratio(r, LAST_YEAR) / ratio(r, LAST_YEAR - 5)) ** (1 / 5);
  return ratio(r, LAST_YEAR) * yearly ** (year - LAST_YEAR);
}

const rankFromBottom = (code: string, year: number) =>
  [...municipalities].sort((a, b) => indexOf(a, year) - indexOf(b, year)).findIndex(m => m.code === code) + 1;

/** 8년 사이의 증감을 문장으로. last는 문장을 끝맺을 때 씁니다. */
function change(values: number[], last = false): string {
  const percent = Math.round((values[values.length - 1] / values[0] - 1) * 100);
  if (percent === 0) return last ? '거의 그대로였습니다' : '거의 그대로였고';
  return `${Math.abs(percent)}% ${percent > 0 ? '늘었' : '줄었'}${last ? '습니다' : '고'}`;
}

function Dots({ value, future }: { value: number; future: boolean }) {
  const cells = Math.ceil(value - 0.05);
  return (
    <span className="flex flex-wrap gap-1 lg:gap-1.5" aria-hidden="true">
      <span className="mr-1.5 size-4 rounded-full bg-[#0b4f6c] lg:mr-2.5 lg:size-6" />
      {Array.from({ length: cells }, (_, i) => {
        const fill = Math.min(1, value - i);
        return (
          <span
            key={i}
            className={`size-4 rounded-full lg:size-6 ${future ? 'border-2 border-[#c9364f]' : 'bg-[#c9364f]'}`}
            style={fill < 0.95 ? { clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` } : undefined}
          />
        );
      })}
    </span>
  );
}

export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const asked = getRegion(params.get('region'));
  const region = asked && municipalities.includes(asked) ? asked : getRegion(DEFAULT_REGION)!;
  const birthText = params.get('birth') ?? String(DEFAULT_BIRTH);
  const birth = Number(birthText);
  const validBirth = birth >= 1920 && birth <= LAST_YEAR;

  const update = (next: { region?: string; birth?: string }) =>
    setParams({ region: region.code, birth: birthText, ...next }, { replace: true });

  const age = (year: number) => {
    if (!validBirth) return '';
    return year < birth ? '태어나기 전' : `${year - birth}살`;
  };

  const first = YEARS[0];
  const rows = [
    ...YEARS.map(year => ({ year, value: ratio(region, year), future: false })),
    ...FUTURE.map(year => ({ year, value: project(region, year), future: true })),
  ];
  const before = rankFromBottom(region.code, first);
  const after = rankFromBottom(region.code, LAST_YEAR);

  return (
    <>
      <Panel legend={false} title={`${region.name}, 젊은 여성 1명에 노인 ${ratio(region, LAST_YEAR).toFixed(1)}명`}>
        <p>고향과 태어난 해를 고르면, 내가 자라는 동안 고향이 어떻게 변했는지 볼 수 있습니다.</p>
        <RegionPicker code={region.code} onChange={code => update({ region: code })} />
        <label className="flex items-center gap-3">
          <span>태어난 해</span>
          <input
            type="number"
            inputMode="numeric"
            min={1920}
            max={LAST_YEAR}
            value={birthText}
            onChange={e => update({ birth: e.target.value })}
            className="min-h-11 w-28 border border-ink bg-white px-2 text-[16px] tabular-nums"
          />
        </label>
        {!validBirth && <p className="text-alarm">1920년부터 {LAST_YEAR}년 사이로 적어 주세요.</p>}
      </Panel>

      <section className="flex flex-1 flex-col gap-8 bg-white p-5 lg:overflow-y-auto lg:p-8 xl:px-14">
        <div>
          <p className="flex flex-wrap gap-x-5 gap-y-1 pb-4 text-[15px]">
            <span className="flex items-center gap-2"><span className="size-3 rounded-full bg-[#0b4f6c]" />20~39세 여성 1명</span>
            <span className="flex items-center gap-2"><span className="size-3 rounded-full bg-[#c9364f]" />65세 이상 1명</span>
          </p>
          <ol>
            {rows.map(({ year, value, future }) => (
              <li key={year}>
                {year === FUTURE[0] && (
                  <p className="pt-6 pb-2 text-[15px] leading-relaxed text-mute">
                    최근 5년의 변화가 그대로 이어진다면 이렇게 됩니다. 정식 인구 예측이 아니라 단순 계산입니다.
                  </p>
                )}
                <div className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-3 border-t border-line py-2 lg:grid-cols-[9rem_1fr_4.5rem]">
                  <span className="leading-tight tabular-nums lg:flex lg:gap-3">
                    <b className="block">{year}</b>
                    <span className="text-[14px] text-mute lg:text-base">{age(year)}</span>
                  </span>
                  <Dots value={value} future={future} />
                  <span className="text-right text-lg font-bold tabular-nums">{value.toFixed(1)}명</span>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex max-w-prose flex-col gap-3 text-lg leading-relaxed">
          <p>
            {validBirth && birth <= first ? `내가 ${first - birth}살이던 ${first}년부터 ${LAST_YEAR - birth}살이던 ${LAST_YEAR}년까지, ` : `${first}년부터 ${LAST_YEAR}년까지, `}
            {region.name}의 20~39세 여성은 {change(region.women)}, 65세 이상은 {change(region.elderly, true)}.
          </p>
          <p>
            지수가 낮은 순서로는 전국 {municipalities.length}곳 중 {before}번째에서 {after}번째가 됐습니다. 전국 평균은 젊은 여성 1명에 노인 {ratio(nation, first).toFixed(1)}명에서 {ratio(nation, LAST_YEAR).toFixed(1)}명으로 늘었습니다.
          </p>
        </div>
      </section>
    </>
  );
}
