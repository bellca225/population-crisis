import { useEffect, useRef, useCallback } from 'react';
import Globe, { type GlobeInstance } from 'globe.gl';
import { useAppStore } from '../store/useAppStore';
import { getDataByYear } from '../data/populationData';
import { loadProvinces } from '../data/provinces';
import { getRiskColor, getRiskLevel, RISK_LABELS } from '../utils/extinction';
import YearSlider from '../components/YearSlider';
import Legend from '../components/Legend';

const HIGH_RISK_THRESHOLD = 0.5;

export default function GlobePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeRef = useRef<GlobeInstance | null>(null);
  const { selectedYear } = useAppStore();

  const buildGlobe = useCallback(() => {
    if (!mountRef.current) return;
    const el = mountRef.current;

    const globe = new Globe(el);
    globeRef.current = globe;

    globe
      .width(el.clientWidth)
      .height(el.clientHeight)
      .backgroundColor('#080c18')
      .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-night.jpg')
      .atmosphereColor('#1e40af')
      .atmosphereAltitude(0.15)
      .pointOfView({ lat: 36.5, lng: 127.8, altitude: 1.4 }, 0);

    // Resize
    const onResize = () => {
      globe.width(el.clientWidth).height(el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      globe._destructor?.();
    };
  }, []);

  useEffect(() => {
    const cleanup = buildGlobe();
    return cleanup;
  }, [buildGlobe]);

  // 연도 변경 시 레이어 업데이트
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const yearData = getDataByYear(selectedYear);

    let stale = false;
    loadProvinces()
      .then(geoData => {
        if (stale) return;
        const dataMap = new Map(yearData.map(d => [d.code, d]));

        const features = geoData.features.map((f: GeoJSON.Feature) => ({
          ...f,
          properties: {
            ...f.properties,
            ...dataMap.get(f.properties?.code as string),
          },
        }));

        // 폴리곤 레이어 (시도 색상)
        type Feat = GeoJSON.Feature;
        globe
          .polygonsData(features)
          .polygonCapColor((f) => {
            const idx = ((f as Feat).properties?.extinctionIndex as number) ?? 0.3;
            return getRiskColor(idx) + 'cc';
          })
          .polygonSideColor((f) => {
            const idx = ((f as Feat).properties?.extinctionIndex as number) ?? 0.3;
            return getRiskColor(idx) + '44';
          })
          .polygonStrokeColor(() => '#00000088')
          .polygonAltitude((f) => {
            const idx = ((f as Feat).properties?.extinctionIndex as number) ?? 0.3;
            return Math.max(idx * 0.04, 0.003);
          })
          .polygonLabel((f) => {
            const p = (f as Feat).properties;
            const idx = p?.extinctionIndex as number;
            const color = getRiskColor(idx);
            return `
              <div style="background:#0f172a;border:1px solid #334155;border-radius:8px;padding:8px 12px;font-size:13px;box-shadow:0 4px 20px #0008">
                <b style="color:#fff">${p?.name}</b><br/>
                <span style="color:#94a3b8;font-size:11px">소멸위험지수 </span>
                <span style="color:${color};font-weight:bold">${idx?.toFixed(3)}</span>
                <span style="background:${color}22;color:${color};font-size:10px;padding:1px 6px;border-radius:4px;margin-left:4px">${RISK_LABELS[getRiskLevel(idx)]}</span><br/>
                <span style="color:#64748b;font-size:10px">총 인구 ${p?.totalPop?.toLocaleString()}명</span>
              </div>
            `;
          });

        // 소멸위험 지역 아크
        const highRisk = yearData.filter(d => d.extinctionIndex < HIGH_RISK_THRESHOLD);
        const seoulData = yearData.find(d => d.code === '11');

        const arcs = highRisk.map(region => {
          const centroid = getCentroid(
            features.find((f: GeoJSON.Feature) => f.properties?.code === region.code)
          );
          return {
            startLat: centroid.lat,
            startLng: centroid.lng,
            endLat: 37.565,
            endLng: 126.974,
            color: getRiskColor(region.extinctionIndex),
            label: region.name,
          };
        });

        globe
          .arcsData(arcs)
          .arcColor('color')
          .arcAltitude(0.25)
          .arcStroke(0.5)
          .arcDashLength(0.4)
          .arcDashGap(0.6)
          .arcDashAnimateTime(2200)
          .arcLabel('label');

        // 소멸위험 지역 포인트 (펄스)
        const riskPoints = highRisk.map(region => {
          const centroid = getCentroid(
            features.find((f: GeoJSON.Feature) => f.properties?.code === region.code)
          );
          return {
            lat: centroid.lat,
            lng: centroid.lng,
            size: (HIGH_RISK_THRESHOLD - region.extinctionIndex) * 1.8 + 0.3,
            color: getRiskColor(region.extinctionIndex),
            name: region.name,
          };
        });

        // 서울 포인트 (안전 기준점)
        if (seoulData) {
          riskPoints.push({
            lat: 37.565,
            lng: 126.974,
            size: 0.25,
            color: '#60a5fa',
            name: '서울특별시 (기준)',
          });
        }

        globe
          .pointsData(riskPoints)
          .pointColor('color')
          .pointAltitude(0.01)
          .pointRadius('size')
          .pointsMerge(false)
          .pointLabel('name');
      })
      .catch(console.error);
    return () => { stale = true; };
  }, [selectedYear]);

  return (
    <div className="flex flex-1 flex-col-reverse md:flex-row overflow-hidden">
      <aside className="w-full max-h-[38vh] md:max-h-none md:w-60 flex-shrink-0 flex flex-col gap-4 p-4 border-t md:border-t-0 md:border-r border-slate-800/60 overflow-y-auto z-10">
        <div>
          <div className="text-xs text-cyan-400 font-semibold mb-2 uppercase tracking-wider">3D 지구본</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            시도 높이 = 소멸위험지수<br/>
            <span className="text-red-400">붉은 아크</span> = 소멸위험 지역 → 서울<br/>
            <span className="text-orange-400">점</span> = 위험 강도
          </p>
        </div>
        <div className="border-t border-slate-800/60 pt-4">
          <YearSlider />
        </div>
        <div className="border-t border-slate-800/60 pt-4">
          <Legend />
        </div>
        <div className="border-t border-slate-800/60 pt-4 text-xs text-slate-500 space-y-1">
          <div>🖱 드래그 — 회전</div>
          <div>🔍 스크롤 — 줌</div>
          <div>👆 호버 — 지역 정보</div>
        </div>
      </aside>

      <div ref={mountRef} className="flex-1 relative overflow-hidden" />
    </div>
  );
}

function getCentroid(feature: GeoJSON.Feature | undefined): { lat: number; lng: number } {
  if (!feature) return { lat: 36.5, lng: 127.5 };
  const geo = feature.geometry;
  let coords: number[][] = [];
  if (geo.type === 'Polygon') {
    coords = (geo as GeoJSON.Polygon).coordinates[0];
  } else if (geo.type === 'MultiPolygon') {
    const rings = (geo as GeoJSON.MultiPolygon).coordinates;
    const biggest = rings.reduce((a, b) => a[0].length > b[0].length ? a : b);
    coords = biggest[0];
  }
  const lng = coords.reduce((s, c) => s + c[0], 0) / coords.length;
  const lat = coords.reduce((s, c) => s + c[1], 0) / coords.length;
  return { lat, lng };
}
