import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { useAppStore } from '../store/useAppStore';
import { getDataByCode } from '../data/populationData';
import { getRiskColor, getRiskLevel, RISK_LABELS } from '../utils/extinction';

export default function RegionDetail() {
  const { selectedRegionCode, setSelectedRegion } = useAppStore();

  if (!selectedRegionCode) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 text-sm gap-2 py-8">
        <div className="text-3xl opacity-30">🗺</div>
        <div>지도에서 지역을 클릭하세요</div>
      </div>
    );
  }

  const data = getDataByCode(selectedRegionCode);
  if (!data.length) return null;

  const latest = data[data.length - 1];
  const riskLevel = getRiskLevel(latest.extinctionIndex);
  const color = getRiskColor(latest.extinctionIndex);

  const chartData = data.map(d => ({
    year: d.year,
    index: d.extinctionIndex,
    female: Math.round(d.female2039 / 1000),
    elderly: Math.round(d.elderly65 / 1000),
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-lg font-bold text-white">{latest.name}</div>
          <div className="text-xs text-slate-400 mt-0.5">
            총 인구 {latest.totalPop.toLocaleString()}명
          </div>
        </div>
        <button
          onClick={() => setSelectedRegion(null)}
          className="text-slate-500 hover:text-slate-300 text-lg leading-none"
        >
          ✕
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-slate-800/60 rounded-lg p-3 border border-slate-700/50">
          <div className="text-xs text-slate-400 mb-1">소멸위험지수</div>
          <div className="text-2xl font-bold" style={{ color }}>
            {latest.extinctionIndex.toFixed(3)}
          </div>
          <div className="text-xs mt-1 font-medium" style={{ color }}>
            {RISK_LABELS[riskLevel]}
          </div>
        </div>
        <div className="bg-slate-800/60 rounded-lg p-3 border border-slate-700/50">
          <div className="text-xs text-slate-400 mb-1">2023년 기준</div>
          <div className="text-xs text-slate-300 space-y-1 mt-1">
            <div>20-39세 여성 <span className="text-green-400 font-medium">{Math.round(latest.female2039/1000)}천명</span></div>
            <div>65세 이상 <span className="text-red-400 font-medium">{Math.round(latest.elderly65/1000)}천명</span></div>
          </div>
        </div>
      </div>

      <div>
        <div className="text-xs text-slate-400 mb-2">소멸위험지수 추이 (2015–2023)</div>
        <ResponsiveContainer width="100%" height={140}>
          <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#94a3b8' }}
              itemStyle={{ color }}
              formatter={(v) => [Number(v).toFixed(3), '소멸위험지수']}
            />
            <ReferenceLine y={0.5} stroke="#ef4444" strokeDasharray="4 4" strokeOpacity={0.5} />
            <Line
              type="monotone"
              dataKey="index"
              stroke={color}
              strokeWidth={2}
              dot={{ fill: color, r: 3 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div>
        <div className="text-xs text-slate-400 mb-2">인구 구성 추이 (천명)</div>
        <ResponsiveContainer width="100%" height={120}>
          <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} />
            <Tooltip
              contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#94a3b8' }}
            />
            <Line type="monotone" dataKey="female" name="20-39세 여성" stroke="#22c55e" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="elderly" name="65세 이상" stroke="#ef4444" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
