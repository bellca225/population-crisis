import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as d3 from 'd3';
import type { GeoPermissibleObjects } from 'd3';
import { useAppStore } from '../store/useAppStore';
import { getRiskColor, getRiskLevel, RISK_LABELS } from '../utils/extinction';
import { getDataByYear } from '../data/populationData';
import { loadProvinces } from '../data/provinces';

interface TooltipState {
  x: number;
  y: number;
  name: string;
  index: number;
}

interface Size {
  width: number;
  height: number;
}

export default function KoreaMap() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [geoData, setGeoData] = useState<GeoJSON.FeatureCollection | null>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  const { selectedYear, selectedRegionCode, setSelectedRegion } = useAppStore();

  // GeoJSON 로드
  useEffect(() => {
    loadProvinces().then(setGeoData).catch(console.error);
  }, []);

  // 컨테이너 크기 추적
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) {
        setSize({ width, height });
      }
    });
    observer.observe(container);

    // 초기값 세팅
    const { clientWidth, clientHeight } = container;
    if (clientWidth > 0 && clientHeight > 0) {
      setSize({ width: clientWidth, height: clientHeight });
    }

    return () => observer.disconnect();
  }, []);

  // 모양은 지도 데이터나 화면 크기가 바뀔 때만 계산합니다. 연도를 바꿀 때는 색만 다시 칠합니다.
  const shapes = useMemo(() => {
    if (!geoData || size.width === 0 || size.height === 0) return null;

    const { width, height } = size;
    const padding = Math.min(32, width * 0.05);

    const projection = d3.geoMercator().fitExtent(
      [[padding, padding], [width - padding, height - padding]],
      geoData as GeoPermissibleObjects
    );

    const pathGen = d3.geoPath().projection(projection);
    return new Map(geoData.features.map(f => [f.properties?.code, pathGen(f as GeoPermissibleObjects) ?? '']));
  }, [geoData, size]);

  // 지도 렌더링
  const drawMap = useCallback(() => {
    if (!geoData || !shapes || !svgRef.current) return;

    const { width, height } = size;
    const yearData = getDataByYear(selectedYear);
    const dataMap = new Map(yearData.map(d => [d.code, d]));

    const svg = d3.select(svgRef.current);
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const paths = svg
      .selectAll<SVGPathElement, GeoJSON.Feature>('path')
      .data(geoData.features, d => d.properties?.code ?? '');

    paths.join(
      enter => enter.append('path').attr('class', 'region-path'),
      update => update,
      exit => exit.remove()
    )
      .attr('d', d => shapes.get(d.properties?.code) ?? '')
      .attr('fill', d => {
        const region = dataMap.get(d.properties?.code);
        return region ? getRiskColor(region.extinctionIndex) : '#1e293b';
      })
      .attr('stroke', d =>
        selectedRegionCode === d.properties?.code ? '#ffffff' : '#080c18'
      )
      .attr('stroke-width', d =>
        selectedRegionCode === d.properties?.code ? 2 : 0.6
      )
      .attr('opacity', d => {
        if (!selectedRegionCode) return 1;
        return selectedRegionCode === d.properties?.code ? 1 : 0.45;
      })
      .on('mousemove', (event: MouseEvent, d) => {
        const region = dataMap.get(d.properties?.code);
        if (!region) return;
        const rect = containerRef.current!.getBoundingClientRect();
        setTooltip({
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          name: region.name,
          index: region.extinctionIndex,
        });
      })
      .on('mouseleave', () => setTooltip(null))
      .on('click', (_: MouseEvent, d) => {
        const code = d.properties?.code;
        setSelectedRegion(selectedRegionCode === code ? null : code);
      });

  }, [geoData, shapes, size, selectedYear, selectedRegionCode, setSelectedRegion]);

  useEffect(() => { drawMap(); }, [drawMap]);

  return (
    <div ref={containerRef} className="relative w-full h-full">
      <svg
        ref={svgRef}
        className="w-full h-full"
        style={{ display: 'block' }}
      />

      {tooltip && (
        <div
          className="absolute z-10 pointer-events-none bg-slate-900/95 border border-slate-700 rounded-lg px-3 py-2 text-sm shadow-xl"
          style={{
            left: Math.min(tooltip.x + 14, size.width - 180),
            top: Math.max(tooltip.y - 50, 8),
          }}
        >
          <div className="font-semibold text-white">{tooltip.name}</div>
          <div className="text-slate-400 text-xs mt-0.5">
            소멸위험지수{' '}
            <span style={{ color: getRiskColor(tooltip.index) }} className="font-bold">
              {tooltip.index.toFixed(3)}
            </span>
            {' · '}
            <span style={{ color: getRiskColor(tooltip.index) }}>
              {RISK_LABELS[getRiskLevel(tooltip.index)]}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
