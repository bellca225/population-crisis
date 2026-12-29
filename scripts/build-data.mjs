// data-source의 원자료로 화면에서 쓰는 두 파일을 만듭니다. 실행: npm run data
//  - src/data/population.json  시도와 시군구의 연도별 인구
//  - public/korea.topo.json    시도와 시군구 경계
import fs from 'node:fs';
import { feature, mergeArcs, quantize } from 'topojson-client';
import { filter, filterWeight, presimplify, simplify } from 'topojson-simplify';

const MIN_AREA = 2e-5; // 제곱도. 이보다 작은 삼각형을 만드는 꼭짓점은 지웁니다.
const SIDO = {
  11: '서울특별시', 21: '부산광역시', 22: '대구광역시', 23: '인천광역시', 24: '광주광역시', 25: '대전광역시',
  26: '울산광역시', 29: '세종특별자치시', 31: '경기도', 32: '강원특별자치도', 33: '충청북도', 34: '충청남도',
  35: '전북특별자치도', 36: '전라남도', 37: '경상북도', 38: '경상남도', 39: '제주특별자치도',
};
// 2018년 경계 이후 바뀐 곳
const RENAMED = { '인천광역시 남구': '미추홀구', '세종특별자치시 세종시': '세종특별자치시' };
const MOVED = { '경상북도 군위군': '대구광역시' };

// 1) 경계: 수원시장안구처럼 시 안의 구는 시 하나로 합칩니다.
const topo = JSON.parse(fs.readFileSync('data-source/municipalities-2018.topo.json', 'utf8'));
const groups = new Map();
for (const g of Object.values(topo.objects)[0].geometries) {
  const raw = SIDO[g.properties.code.slice(0, 2)];
  const plain = g.properties.name.replace(/^(.+시)(.+구)$/, '$1');
  const sido = MOVED[`${raw} ${plain}`] ?? raw;
  const name = RENAMED[`${raw} ${plain}`] ?? plain;
  const key = `${sido} ${name}`;
  if (!groups.has(key)) groups.set(key, { code: g.properties.code, sido, name, parts: [] });
  groups.get(key).parts.push(g);
}
const sidoCode = Object.fromEntries(Object.entries(SIDO).map(([code, name]) => [name, code]));
const merge = (parts, properties) => ({ ...mergeArcs(topo, parts), properties });
const municipalities = [...groups.values()].map(g => merge(g.parts, { code: g.code }));
const provinces = Object.values(SIDO).map(name =>
  merge([...groups.values()].filter(g => g.sido === name).flatMap(g => g.parts), { code: sidoCode[name], name }));
topo.objects = {
  provinces: { type: 'GeometryCollection', geometries: provinces },
  municipalities: { type: 'GeometryCollection', geometries: municipalities },
};
let small = simplify(presimplify(topo), MIN_AREA);
small = filter(small, filterWeight(small, MIN_AREA * 2));
small = quantize(small, 1e4);
const boundary = JSON.stringify(small);
fs.writeFileSync('public/korea.topo.json', boundary);

// 2) 인구
const [, ...lines] = fs.readFileSync('data-source/population-2015-2023.csv', 'utf8').trim().split(/\r?\n/);
const rows = new Map();
const years = new Set();
for (const line of lines) {
  const [sido, name, year, total, women, elderly] = line.split(',');
  const key = `${sido} ${name}`;
  if (!rows.has(key)) rows.set(key, { sido, name, total: [], women: [], elderly: [] });
  const row = rows.get(key);
  years.add(Number(year));
  if (total) row.total.push(Number(total));
  row.women.push(Number(women));
  row.elderly.push(Number(elderly));
}
const pick = ({ women, elderly }) => ({ women, elderly });
const nation = rows.get('전국 ');
const data = {
  years: [...years],
  nation: { total: nation.total, ...pick(nation) },
  provinces: Object.entries(SIDO).map(([code, name]) => {
    const row = rows.get(`${name} `);
    return { code, name, total: row.total, ...pick(row) };
  }),
  municipalities: [...groups].map(([key, g]) => {
    const row = rows.get(key);
    if (!row) throw new Error(`인구가 없는 지역: ${key}`);
    return { code: g.code, sido: sidoCode[g.sido], name: g.name, ...pick(row) };
  }),
};
const unused = [...rows.keys()].filter(k => !k.endsWith(' ') && !groups.has(k));
if (unused.length) throw new Error(`경계가 없는 지역: ${unused}`);
const drawn = new Set(feature(small, small.objects.municipalities).features.filter(f => f.geometry?.coordinates.length).map(f => f.properties.code));
const lost = data.municipalities.filter(m => !drawn.has(m.code));
if (lost.length) throw new Error(`줄이다가 사라진 지역: ${lost.map(m => m.name)}`);
fs.writeFileSync('src/data/population.json', JSON.stringify(data));
console.log(`시군구 ${data.municipalities.length}곳, 경계 ${(boundary.length / 1024).toFixed(0)}KB`);
