import { useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3';
import { loadBoundaries, type LayerName } from '../data/boundaries';
import { getRiskColor } from '../utils/extinction';
import Tooltip from './Tooltip';

export interface MapValue { name: string; index: number }

interface Props {
  layer: LayerName;
  values: Map<string, MapValue>;
  selected: string[];
  onSelect: (code: string) => void;
  label: string;
}

type Boundaries = Awaited<ReturnType<typeof loadBoundaries>>;

export default function KoreaMap({ layer, values, selected, onSelect, label }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [boundaries, setBoundaries] = useState<Boundaries | null>(null);
  const [failed, setFailed] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null);

  useEffect(() => {
    loadBoundaries().then(setBoundaries).catch(error => { console.error(error); setFailed(true); });
  }, []);

  useEffect(() => {
    if (!boxRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ width, height });
    });
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  // 모양은 화면 크기가 바뀔 때만 계산합니다. 연도를 바꿀 때는 색만 다시 칠합니다.
  const shapes = useMemo(() => {
    if (!boundaries || !size.width) return null;
    const { width, height } = size;
    const pad = Math.min(24, width * 0.04);
    const path = geoPath(geoMercator().fitExtent([[pad, pad], [width - pad, height - pad]], boundaries.provinces));
    const draw = (name: LayerName) => boundaries[name].features.map(f => ({ code: f.properties.code, d: path(f) ?? '' }));
    return { provinces: draw('provinces'), municipalities: draw('municipalities') };
  }, [boundaries, size]);

  const hovered = hover && values.get(hover.code);

  return (
    <div ref={boxRef} className="absolute inset-0">
      {failed && <p className="p-5">지도를 불러오지 못했습니다. 새로고침해 주세요.</p>}
      {shapes && (
        <svg viewBox={`0 0 ${size.width} ${size.height}`} className="block size-full" role="img" aria-label={label}>
          {shapes[layer].map(({ code, d }) => (
            <path
              key={code}
              className="region-path"
              d={d}
              fill={getRiskColor(values.get(code)?.index ?? 1)}
              stroke="var(--color-sea)"
              strokeWidth={0.5}
              onPointerMove={e => {
                if (e.pointerType !== 'mouse') return;
                const box = boxRef.current!.getBoundingClientRect();
                setHover({ code, x: e.clientX - box.left, y: e.clientY - box.top });
              }}
              onPointerLeave={() => setHover(null)}
              onClick={() => onSelect(code)}
            />
          ))}
          <g fill="none" pointerEvents="none" strokeLinejoin="round">
            {shapes.provinces.map(({ code, d }) => <path key={code} d={d} stroke="var(--color-ink)" strokeWidth={0.5} strokeOpacity={0.6} />)}
            {shapes[layer].filter(s => selected.includes(s.code)).map(({ code, d }) => (
              <path key={code} d={d} stroke="var(--color-ink)" strokeWidth={2} />
            ))}
          </g>
        </svg>
      )}
      {hover && hovered && <Tooltip x={hover.x} y={hover.y} {...hovered} maxX={size.width} />}
    </div>
  );
}
