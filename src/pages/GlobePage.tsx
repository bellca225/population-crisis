import { useEffect, useRef, useCallback } from 'react';
import Globe, { type GlobeInstance } from 'globe.gl';
import { useAppStore } from '../store/useAppStore';
import { getDataByYear } from '../data/populationData';
import { loadProvinces } from '../data/boundaries';
import { getRiskColor, getRiskLevel, RISK_LABELS, formatIndex } from '../utils/extinction';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { MeshBasicMaterial } from 'three';
import landTopo from 'world-atlas/land-110m.json';
import Panel from '../components/Panel';

const HIGH_RISK_THRESHOLD = 0.5;

const topo = landTopo as unknown as Topology<{ land: GeometryCollection }>;
const LAND = feature(topo, topo.objects.land).features;

export default function GlobePage() {
  const mountRef = useRef<HTMLDivElement>(null);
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
      .backgroundColor('#e4ecf0')
      .globeMaterial(new MeshBasicMaterial({ color: '#b3c8d4' }))
      .showAtmosphere(false)
      .pointOfView({ lat: 36.5, lng: 127.8, altitude: 2.4 }, 0);

    // 지구본 전체를 먼저 보여 준 뒤 한국으로 다가갑니다.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    globe.pointOfView({ altitude: 0.55 }, still ? 0 : 2200);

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
          .polygonsData([...LAND, ...features])
          .polygonCapColor((f) => {
            const idx = (f as Feat).properties?.extinctionIndex as number | undefined;
            return idx === undefined ? '#f6f8f9' : getRiskColor(idx);
          })
          .polygonSideColor((f) => {
            const idx = (f as Feat).properties?.extinctionIndex as number | undefined;
            return idx === undefined ? '#8ba1b1' : '#14263b';
          })
          .polygonStrokeColor(() => '#14263b')
          .polygonAltitude((f) => {
            const idx = (f as Feat).properties?.extinctionIndex as number | undefined;
            return idx === undefined ? 0.002 : Math.max(idx * 0.03, 0.005);
          })
          .polygonLabel((f) => {
            const p = (f as Feat).properties;
            const idx = p?.extinctionIndex as number | undefined;
            if (idx === undefined) return '';
            return `<div style="background:#ffffff;color:#14263b;border:2px solid #14263b;padding:8px 12px;font-size:15px"><b>${p?.name}</b><br/>${formatIndex(idx)}, ${RISK_LABELS[getRiskLevel(idx)]}</div>`;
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
            color: '#14263b',
            label: region.name,
          };
        });

        globe
          .arcsData(arcs)
          .arcColor('color')
          .arcAltitude(0.08)
          .arcStroke(0.12)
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
            size: (HIGH_RISK_THRESHOLD - region.extinctionIndex) * 0.5 + 0.08,
            color: getRiskColor(region.extinctionIndex),
            name: region.name,
          };
        });

        // 서울 포인트 (안전 기준점)
        if (seoulData) {
          riskPoints.push({
            lat: 37.565,
            lng: 126.974,
            size: 0.12,
            color: '#14263b',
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
    <>
      <Panel title="지구본에서 찾아보는 한국">
        <p>검은 선은 위험 단계인 시도와 서울을 잇습니다. 실제로 사람이 옮겨 간 기록은 아닙니다.</p>
        <p>끌어서 돌리고, 두 손가락이나 휠로 확대해 보세요.</p>
      </Panel>
      <div ref={mountRef} className="relative h-[62svh] shrink-0 overflow-hidden lg:h-auto lg:min-w-0 lg:flex-1" />
    </>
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
