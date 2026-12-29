// 원본 시도 경계(GeoJSON)를 화면에 필요한 만큼만 줄여 TopoJSON으로 저장합니다.
// 이웃한 시도가 경계선을 함께 쓰기 때문에 줄여도 사이가 벌어지지 않습니다.
// 실행: npm run map
import fs from 'node:fs';
import { topology } from 'topojson-server';
import { presimplify, simplify, filter, filterWeight } from 'topojson-simplify';

const MIN_AREA = 4e-6; // 제곱도. 이보다 작은 삼각형을 만드는 꼭짓점과 섬은 지웁니다.

const source = JSON.parse(fs.readFileSync('data-source/korea-provinces.json', 'utf8'));
source.features.forEach(f => { f.properties = { code: f.properties.code, name: f.properties.name }; });

let topo = presimplify(topology({ provinces: source }));
topo = simplify(topo, MIN_AREA);
topo = filter(topo, filterWeight(topo, MIN_AREA * 4));
// 좌표를 정수 격자로 바꿔 파일을 줄입니다.
topo = topology({ provinces: (await import('topojson-client')).feature(topo, topo.objects.provinces) }, 1e4);

const out = JSON.stringify(topo);
fs.writeFileSync('public/korea-provinces.topo.json', out);
const points = topo.arcs.reduce((n, a) => n + a.length, 0);
console.log(`꼭짓점 ${points.toLocaleString()}개, ${(out.length / 1024).toFixed(0)}KB, 시도 ${topo.objects.provinces.geometries.length}곳`);
