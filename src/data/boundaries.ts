import { polygonArea } from 'd3';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';

const MIN_ISLAND = 0.004; // 제곱도, 약 40㎢

type Areas = GeoJSON.FeatureCollection<GeoJSON.Geometry, { code: string; name?: string }>;
type Layer = GeometryCollection<{ code: string; name?: string }>;
export type LayerName = 'provinces' | 'municipalities';

type Boundaries = Topology<Record<LayerName, Layer>>;

let cache: Promise<Boundaries> | null = null;

/** 시도와 시군구 경계를 한 번만 받아 모든 화면이 함께 씁니다. */
export function loadTopology(): Promise<Boundaries> {
  cache ??= fetch(`${import.meta.env.BASE_URL}korea.topo.json`)
    .then(r => {
      if (!r.ok) throw new Error(`경계를 받지 못했습니다 (${r.status})`);
      return r.json() as Promise<Boundaries>;
    })
    .catch(error => {
      cache = null; // 실패하면 다음에 다시 받을 수 있게 비웁니다.
      throw error;
    });
  return cache;
}

let areas: Promise<Record<LayerName, Areas>> | null = null;

export function loadBoundaries(): Promise<Record<LayerName, Areas>> {
  areas ??= loadTopology()
    .then(topo => ({
      provinces: feature(topo, topo.objects.provinces),
      municipalities: feature(topo, topo.objects.municipalities),
    }))
    .catch(error => {
      areas = null;
      throw error;
    });
  return areas;
}

/** 3D 화면용 시도 경계. 작은 섬은 바늘처럼 솟아 보여서 뺍니다. */
export const loadProvinces = () => loadBoundaries().then(({ provinces }) => ({
  ...provinces,
  features: provinces.features.map(f => {
    if (f.geometry.type !== 'MultiPolygon') return f;
    const big = f.geometry.coordinates.filter(([ring]) => Math.abs(polygonArea(ring as [number, number][])) > MIN_ISLAND);
    return { ...f, geometry: { ...f.geometry, coordinates: big } };
  }),
}));
