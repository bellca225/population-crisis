import { polygonArea, polygonCentroid } from 'd3';
import { mesh } from 'topojson-client';
import { loadBoundaries, loadTopology } from '../data/boundaries';
import { municipalities } from '../data/populationData';
import { toStage } from './projection';

export type Point = [number, number];

export interface Shape { outlines: Point[][]; center: Point; size: number; area: number }
export interface Lights {
  sparse: 1 | 2;       // 2면 빛 하나가 400명
  place: Float32Array; // x, y, 씨앗
  card: Float32Array;  // 순번, 전국 순번, 시군구, 0 여성 · 1 노인
  line: Point[][];     // [연도][시군구]
  shapes: Shape[];
  borders: { coast: Point[][]; sido: Point[][]; town: Point[][] };
}

const RECORD = 10, SCALE = 16000;

async function get(file: string): Promise<Response> {
  const response = await fetch(`${import.meta.env.BASE_URL}${file}`);
  if (!response.ok) throw new Error(`${file}을 받지 못했습니다 (${response.status})`);
  return response;
}

export async function loadLights(sparse: 1 | 2): Promise<Lights> {
  const files = sparse === 2 ? ['lights-1.bin'] : ['lights-1.bin', 'lights-2.bin'];
  const [line, topo, boundaries, ...parts] = await Promise.all([
    get('lights-line.json').then(r => r.json() as Promise<Point[][]>),
    loadTopology(),
    loadBoundaries(),
    ...files.map(file => get(file).then(r => r.arrayBuffer())),
  ]);

  const total = parts.reduce((sum, part) => sum + part.byteLength / RECORD, 0);
  const place = new Float32Array(total * 3), card = new Float32Array(total * 4);
  let i = 0;
  for (const part of parts) {
    const view = new DataView(part);
    for (let o = 0; o < part.byteLength; o += RECORD, i++) {
      place.set([view.getInt16(o, true) / SCALE, view.getInt16(o + 2, true) / SCALE, Math.random()], i * 3);
      card.set([Math.floor(view.getUint16(o + 4, true) / sparse), view.getUint16(o + 6, true) / sparse, view.getUint8(o + 8), view.getUint8(o + 9)], i * 4);
    }
  }

  const byCode = new Map(boundaries.municipalities.features.map(f => [f.properties.code, f.geometry]));
  const shapes = municipalities.map(({ code }): Shape => {
    const g = byCode.get(code);
    const polygons = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
    const outlines = polygons.map(([outer]) => outer.map(toStage));
    const areas = outlines.map(o => Math.abs(polygonArea(o)));
    const main = outlines[areas.indexOf(Math.max(...areas))];
    const width = (axis: 0 | 1) => { const v = main.map(p => p[axis]); return Math.max(...v) - Math.min(...v); };
    return { outlines, center: polygonCentroid(main), size: Math.max(width(0), width(1)), area: areas.reduce((a, b) => a + b, 0) };
  });

  const { provinces: sido, municipalities: town } = topo.objects;
  const lines = (m: GeoJSON.MultiLineString) => m.coordinates.map(l => l.map(toStage));
  return {
    sparse, place, card, line, shapes,
    borders: { coast: lines(mesh(topo, sido, (a, b) => a === b)), sido: lines(mesh(topo, sido, (a, b) => a !== b)), town: lines(mesh(topo, town, (a, b) => a !== b)) },
  };
}
