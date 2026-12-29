import { useState, useEffect, useCallback } from 'react';
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer, TextLayer } from '@deck.gl/layers';
import { LightingEffect, AmbientLight, DirectionalLight } from '@deck.gl/core';
import type { PickingInfo } from '@deck.gl/core';
import { getDataByYear } from '../data/populationData';
import { loadProvinces } from '../data/provinces';
import { getRiskColor, getRiskLevel, RISK_LABELS } from '../utils/extinction';
import YearSlider from '../components/YearSlider';
import Legend from '../components/Legend';
import { useAppStore } from '../store/useAppStore';

const INITIAL_VIEW = {
  longitude: 127.8,
  latitude: 36.2,
  zoom: 6.2,
  pitch: 52,
  bearing: -10,
};

function hexToRgb(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

const lighting = new LightingEffect({
  ambientLight: new AmbientLight({ color: [255, 255, 255], intensity: 0.6 }),
  dirLight1: new DirectionalLight({ color: [255, 255, 255], intensity: 1.2, direction: [-3, -9, -1] }),
  dirLight2: new DirectionalLight({ color: [100, 180, 255], intensity: 0.5, direction: [5, -3, -1] }),
});

interface TooltipInfo {
  name: string;
  index: number;
  totalPop: number;
  x: number;
  y: number;
}

export default function DeckMapPage() {
  const { selectedYear } = useAppStore();
  const [geoData, setGeoData] = useState<GeoJSON.FeatureCollection | null>(null);
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null);

  useEffect(() => {
    loadProvinces().then(setGeoData).catch(console.error);
  }, []);

  const getMergedData = useCallback(() => {
    if (!geoData) return null;
    const yearData = getDataByYear(selectedYear);
    const dataMap = new Map(yearData.map(d => [d.code, d]));

    return {
      ...geoData,
      features: geoData.features.map(f => ({
        ...f,
        properties: {
          ...f.properties,
          ...dataMap.get(f.properties?.code),
        },
      })),
    };
  }, [geoData, selectedYear]);

  const mergedData = getMergedData();

  const layers = mergedData
    ? [
        new GeoJsonLayer({
          id: 'provinces-3d',
          data: mergedData,
          extruded: true,
          wireframe: false,
          pickable: true,
          autoHighlight: true,
          highlightColor: [255, 255, 255, 60],
          getElevation: (f: GeoJSON.Feature) => {
            const idx = (f.properties?.extinctionIndex ?? 0.3) as number;
            return Math.max(idx * 180000, 15000);
          },
          getFillColor: (f: GeoJSON.Feature) => {
            const idx = (f.properties?.extinctionIndex ?? 0.3) as number;
            const [r, g, b] = hexToRgb(getRiskColor(idx));
            return [r, g, b, 220];
          },
          getLineColor: [20, 20, 30, 255],
          lineWidthMinPixels: 1,
          material: {
            ambient: 0.35,
            diffuse: 0.7,
            shininess: 40,
            specularColor: [60, 80, 120],
          },
          transitions: {
            getElevation: { duration: 800, easing: (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t },
            getFillColor: { duration: 600 },
          },
          onHover: (info: PickingInfo) => {
            if (info.object) {
              const p = info.object.properties;
              setTooltip({
                name: p?.name ?? '',
                index: p?.extinctionIndex ?? 0,
                totalPop: p?.totalPop ?? 0,
                x: info.x,
                y: info.y,
              });
            } else {
              setTooltip(null);
            }
          },
        }),
        new TextLayer({
          id: 'labels',
          data: mergedData.features,
          getPosition: (f: GeoJSON.Feature) => {
            const geo = f as GeoJSON.Feature<GeoJSON.Geometry>;
            let lon = 127, lat = 36;
            if (geo.geometry.type === 'Polygon') {
              const ring = (geo.geometry as GeoJSON.Polygon).coordinates[0];
              lon = ring.reduce((s, c) => s + c[0], 0) / ring.length;
              lat = ring.reduce((s, c) => s + c[1], 0) / ring.length;
            } else if (geo.geometry.type === 'MultiPolygon') {
              const rings = (geo.geometry as GeoJSON.MultiPolygon).coordinates;
              const biggest = rings.reduce((a, b) => a.length > b.length ? a : b);
              const ring = biggest[0];
              lon = ring.reduce((s, c) => s + c[0], 0) / ring.length;
              lat = ring.reduce((s, c) => s + c[1], 0) / ring.length;
            }
            const idx = (f.properties?.extinctionIndex ?? 0.3) as number;
            const elev = Math.max(idx * 180000, 15000) + 8000;
            return [lon, lat, elev];
          },
          getText: (f: GeoJSON.Feature) => {
            const p = f.properties;
            return `${p?.name?.replace(/(특별|광역|자치)시?|도$/g, '')}\n${(p?.extinctionIndex as number)?.toFixed(2) ?? ''}`;
          },
          getSize: 13,
          getColor: [255, 255, 255, 200],
          getAngle: 0,
          billboard: true,
          fontSettings: { sdf: true },
          outlineWidth: 3,
          outlineColor: [0, 0, 0, 200],
          sizeScale: 1,
          characterSet: 'auto',
        }),
      ]
    : [];

  return (
    <div className="flex flex-1 flex-col-reverse md:flex-row overflow-hidden">
      {/* Left panel */}
      <aside className="w-full max-h-[38vh] md:max-h-none md:w-60 flex-shrink-0 flex flex-col gap-4 p-4 border-t md:border-t-0 md:border-r border-slate-800/60 overflow-y-auto z-10">
        <div>
          <div className="text-xs text-blue-400 font-semibold mb-2 uppercase tracking-wider">3D 압출 지도</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            블록 높이 = 소멸위험지수<br/>
            <span className="text-green-400">높을수록 안전</span>,{' '}
            <span className="text-red-400">낮을수록 위험</span>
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
          <div>👆 우클릭 드래그 — 이동</div>
        </div>
      </aside>

      {/* 3D Map */}
      <div className="flex-1 relative">
        {mergedData && (
          <DeckGL
            initialViewState={INITIAL_VIEW}
            controller={true}
            layers={layers}
            effects={[lighting]}
            style={{ background: '#080c18' }}
          />
        )}

        {/* Tooltip */}
        {tooltip && (
          <div
            className="absolute z-20 pointer-events-none bg-slate-900/95 border border-slate-700 rounded-lg px-3 py-2 text-sm shadow-xl"
            style={{ left: tooltip.x + 14, top: tooltip.y - 50 }}
          >
            <div className="font-semibold text-white">{tooltip.name}</div>
            <div className="text-xs text-slate-400 mt-1 space-y-0.5">
              <div>
                소멸위험지수{' '}
                <span style={{ color: getRiskColor(tooltip.index) }} className="font-bold">
                  {tooltip.index.toFixed(3)}
                </span>
                <span
                  className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-medium"
                  style={{ backgroundColor: `${getRiskColor(tooltip.index)}25`, color: getRiskColor(tooltip.index) }}
                >
                  {RISK_LABELS[getRiskLevel(tooltip.index)]}
                </span>
              </div>
              <div>총 인구 {tooltip.totalPop.toLocaleString()}명</div>
            </div>
          </div>
        )}

        {/* Year badge */}
        <div className="absolute top-4 right-4 text-6xl font-black text-white/10 select-none pointer-events-none">
          {selectedYear}
        </div>
      </div>
    </div>
  );
}
