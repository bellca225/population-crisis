import { useMemo } from 'react';
import KoreaMap from '../components/KoreaMap';
import Panel from '../components/Panel';
import RankingList from '../components/RankingList';
import RegionDetail from '../components/RegionDetail';
import RegionPicker from '../components/RegionPicker';
import { indexOf, municipalities } from '../data/populationData';
import { useAppStore } from '../store/useAppStore';
import { RISK_LINE } from '../utils/extinction';

export default function MapPage() {
  const { selectedYear, selectedRegionCode, setSelectedRegion } = useAppStore();
  const values = useMemo(
    () => new Map(municipalities.map(m => [m.code, { name: m.fullName, index: indexOf(m, selectedYear) }])),
    [selectedYear],
  );
  const risky = [...values.values()].filter(v => v.index < RISK_LINE).length;

  return (
    <>
      <Panel title={`${selectedYear}년, 시군구 ${values.size}곳 중 ${risky}곳이 위험합니다`}>
        <p>20~39세 여성 수를 65세 이상 인구로 나눈 값이 소멸위험지수입니다. 0.5보다 낮으면 위험 단계로 봅니다.</p>
      </Panel>
      <div className="relative h-[56svh] shrink-0 lg:h-auto lg:min-w-0 lg:flex-1">
        <KoreaMap
          layer="municipalities"
          values={values}
          selected={selectedRegionCode ? [selectedRegionCode] : []}
          onSelect={code => setSelectedRegion(code === selectedRegionCode ? null : code)}
          label={`${selectedYear}년 시군구별 소멸위험지수 지도`}
        />
      </div>
      <aside className="flex flex-col gap-5 p-5 lg:w-[23rem] lg:shrink-0 lg:overflow-y-auto lg:p-8">
        <RegionPicker code={selectedRegionCode} onChange={setSelectedRegion} />
        {selectedRegionCode ? <RegionDetail code={selectedRegionCode} /> : <RankingList />}
        <p className="text-[13px] leading-relaxed text-mute">
          인구: 행정안전부·통계청 KOSIS 주민등록인구, 매년 12월 말. 경계: 통계청 통계지리정보서비스 2018년.
        </p>
      </aside>
    </>
  );
}
