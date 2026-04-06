import KoreaMap from '../components/KoreaMap';
import Legend from '../components/Legend';
import YearSlider from '../components/YearSlider';
import RegionDetail from '../components/RegionDetail';
import RankingList from '../components/RankingList';
import StatsSummary from '../components/StatsSummary';

export default function MapPage() {
  return (
    <div className="flex flex-1 overflow-hidden">
      <aside className="w-64 flex-shrink-0 flex flex-col gap-4 p-4 border-r border-slate-800/60 overflow-y-auto">
        <YearSlider />
        <div className="border-t border-slate-800/60 pt-4">
          <StatsSummary />
        </div>
        <div className="border-t border-slate-800/60 pt-4">
          <Legend />
        </div>
      </aside>

      <main className="flex-1 relative overflow-hidden">
        <KoreaMap />
        <div className="absolute bottom-0 left-0 right-0 px-4 py-2 bg-gradient-to-t from-[#080c18] to-transparent">
          <p className="text-xs text-slate-500 text-center">
            소멸위험지수 = 20~39세 여성 인구 ÷ 65세 이상 인구 · 0.5 미만 소멸위험 단계
          </p>
        </div>
      </main>

      <aside className="w-72 flex-shrink-0 flex flex-col border-l border-slate-800/60 overflow-y-auto">
        <div className="p-4 border-b border-slate-800/60">
          <RegionDetail />
        </div>
        <div className="p-4 flex-1">
          <RankingList />
        </div>
      </aside>
    </div>
  );
}
