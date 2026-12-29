import { useState, useEffect, useCallback } from 'react';
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer, TextLayer } from '@deck.gl/layers';
import { LightingEffect, AmbientLight, DirectionalLight } from '@deck.gl/core';
import type { PickingInfo } from '@deck.gl/core';
import { getDataByYear } from '../data/populationData';
import { loadProvinces } from '../data/boundaries';
import { getRiskColor } from '../utils/extinction';
import { shortName } from '../utils/format';
import Panel from '../components/Panel';
import Tooltip from '../components/Tooltip';
import { useAppStore } from '../store/useAppStore';

const NARROW = window.innerWidth < 1024;

const INITIAL_VIEW = {
  longitude: 127.8,
  latitude: 36.2,
  zoom: NARROW ? 5.3 : 6.1,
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
  ambientLight: new AmbientLight({ color: [255, 255, 255], intensity: 1.1 }),
  dirLight1: new DirectionalLight({ color: [255, 255, 255], intensity: 1.2, direction: [-3, -9, -1] }),
  dirLight2: new DirectionalLight({ color: [255, 244, 214], intensity: 0.6, direction: [5, -3, -1] }),
});

interface TooltipInfo {
  name: string;
  index: number;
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
          highlightColor: [255, 250, 240, 90],
          getElevation: (f: GeoJSON.Feature) => {
            const idx = (f.properties?.extinctionIndex ?? 0.3) as number;
            return Math.max(idx * 90000, 8000);
          },
          getFillColor: (f: GeoJSON.Feature) => {
            const idx = (f.properties?.extinctionIndex ?? 0.3) as number;
            const [r, g, b] = hexToRgb(getRiskColor(idx));
            return [r, g, b, 255];
          },
          getLineColor: [10, 22, 36, 255],
          lineWidthMinPixels: 1,
          material: {
            ambient: 0.65,
            diffuse: 0.5,
            shininess: 8,
            specularColor: [30, 30, 20],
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
              const biggest = rings.reduce((a, b) => a[0].length > b[0].length ? a : b);
              const ring = biggest[0];
              lon = ring.reduce((s, c) => s + c[0], 0) / ring.length;
              lat = ring.reduce((s, c) => s + c[1], 0) / ring.length;
            }
            const idx = (f.properties?.extinctionIndex ?? 0.3) as number;
            const elev = Math.max(idx * 90000, 8000) + 8000;
            return [lon, lat, elev];
          },
          getText: (f: GeoJSON.Feature) => {
            const p = f.properties;
            return shortName(p?.name ?? '');
          },
          getSize: NARROW ? 12 : 15,
          getColor: [238, 244, 248, 255],
          getAngle: 0,
          billboard: true,
          fontFamily: 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif',
          fontWeight: 700,
          // 기둥 뒤에 있어도 이름은 보이게 합니다.
          parameters: { depthCompare: 'always' },
          fontSettings: { sdf: true, fontSize: 64, buffer: 12, radius: 14 },
          outlineWidth: 3,
          outlineColor: [10, 22, 36, 255],
          sizeScale: 1,
          characterSet: 'auto',
        }),
      ]
    : [];

  return (
    <>
      <Panel title="높을수록 버틸 힘이 남은 곳">
        <p>기둥의 높이가 소멸위험지수입니다. 낮고 푸른 곳일수록 위험합니다.</p>
        <p>끌어서 돌리고, 두 손가락이나 휠로 확대해 보세요.</p>
      </Panel>
      <div className="relative h-[62svh] shrink-0 lg:h-auto lg:min-w-0 lg:flex-1">
        {mergedData && (
          <DeckGL initialViewState={INITIAL_VIEW} controller={true} layers={layers} effects={[lighting]} />
        )}
        {tooltip && <Tooltip {...tooltip} maxX={window.innerWidth} />}
      </div>
    </>
  );
}
