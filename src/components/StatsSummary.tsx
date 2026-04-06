import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { getDataByYear } from '../data/populationData';
import { getRiskLevel } from '../utils/extinction';

export default function StatsSummary() {
  const { selectedYear } = useAppStore();
  const data = getDataByYear(selectedYear);

  const stats = useMemo(() => {
    const riskCount = data.filter(d => getRiskLevel(d.extinctionIndex) === 'risk' || getRiskLevel(d.extinctionIndex) === 'high-risk').length;
    const totalPop = data.reduce((s, d) => s + d.totalPop, 0);
    const avgIndex = data.reduce((s, d) => s + d.extinctionIndex, 0) / data.length;
    const mostRisk = [...data].sort((a, b) => a.extinctionIndex - b.extinctionIndex)[0];
    return { riskCount, totalPop, avgIndex, mostRisk };
  }, [data]);

  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
        <div className="text-xs text-red-400 mb-1">소멸위험 지역</div>
        <div className="text-2xl font-bold text-red-300">{stats.riskCount}<span className="text-sm font-normal text-red-400/70 ml-1">곳</span></div>
      </div>
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
        <div className="text-xs text-blue-400 mb-1">전국 평균 지수</div>
        <div className="text-2xl font-bold text-blue-300">{stats.avgIndex.toFixed(2)}</div>
      </div>
      <div className="bg-slate-700/30 border border-slate-700/50 rounded-lg p-3">
        <div className="text-xs text-slate-400 mb-1">총 인구</div>
        <div className="text-lg font-bold text-slate-200">{(stats.totalPop / 10000).toFixed(0)}<span className="text-xs font-normal text-slate-400 ml-1">만명</span></div>
      </div>
      <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3">
        <div className="text-xs text-orange-400 mb-1">최고위험 지역</div>
        <div className="text-sm font-bold text-orange-300 truncate">{stats.mostRisk?.name}</div>
        <div className="text-xs text-orange-400/70">{stats.mostRisk?.extinctionIndex.toFixed(3)}</div>
      </div>
    </div>
  );
}
