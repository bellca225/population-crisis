import KoreaMap from '../components/KoreaMap';
import Panel from '../components/Panel';
import RankingList from '../components/RankingList';
import RegionDetail from '../components/RegionDetail';
import { getDataByYear } from '../data/populationData';
import { useAppStore } from '../store/useAppStore';
import { RISK_LINE } from '../utils/extinction';

export default function MapPage() {
  const { selectedYear, selectedRegionCode } = useAppStore();
  const data = getDataByYear(selectedYear);
  const risky = data.filter(d => d.extinctionIndex < RISK_LINE).length;

  return (
    <>
      <Panel title={`${selectedYear}년, 시도 ${data.length}곳 중 ${risky}곳이 위험합니다`}>
        <p>20~39세 여성 수를 65세 이상 인구로 나눈 값이 소멸위험지수입니다. 0.5보다 낮으면 위험 단계로 봅니다.</p>
      </Panel>
      <div className="relative h-[54svh] shrink-0 lg:h-auto lg:min-w-0 lg:flex-1">
        <KoreaMap />
      </div>
      <aside className="p-5 lg:w-[23rem] lg:shrink-0 lg:overflow-y-auto lg:p-8">
        {selectedRegionCode ? <RegionDetail code={selectedRegionCode} /> : <RankingList />}
        <p className="pt-4 text-[13px]">인구는 통계청 KOSIS 자료를 연습용으로 정리한 값이라 공식 통계와 다를 수 있습니다.</p>
      </aside>
    </>
  );
}
