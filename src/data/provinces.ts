import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';

type Provinces = GeoJSON.FeatureCollection<GeoJSON.Geometry, { code: string; name: string }>;

let cache: Promise<Provinces> | null = null;

/** 시도 경계를 한 번만 받아 2D 지도, 3D 지도, 지구본이 함께 씁니다. */
export function loadProvinces(): Promise<Provinces> {
  cache ??= fetch('/korea-provinces.topo.json')
    .then(r => {
      if (!r.ok) throw new Error(`시도 경계를 받지 못했습니다 (${r.status})`);
      return r.json() as Promise<Topology<{ provinces: GeometryCollection<{ code: string; name: string }> }>>;
    })
    .then(topo => feature(topo, topo.objects.provinces))
    .catch(error => {
      cache = null; // 실패하면 다음에 다시 받을 수 있게 비웁니다.
      throw error;
    });
  return cache;
}
