// 첫 화면의 빛을 만듭니다. 실행: npm run data (build-data.mjs 다음에 돕니다)
//  - public/lights-1.bin, lights-2.bin  빛 하나에 10바이트: x, y, 순번, 전국 순번, 시군구, 0 여성 · 1 노인
//    휴대폰은 lights-1.bin만 받아 빛 하나를 400명으로 봅니다.
//  - public/lights-line.json            줄 세웠을 때 시군구의 자리 [연도][시군구][x, y]
import fs from 'node:fs';
import * as d3 from 'd3';
import { feature } from 'topojson-client';

const PEOPLE = 200, SCALE = 16000, SPOT = 0.0033;
const { years, municipalities: towns } = JSON.parse(fs.readFileSync('src/data/population.json', 'utf8'));
const topo = JSON.parse(fs.readFileSync('public/korea.topo.json', 'utf8'));
const random = d3.randomLcg(7);

// src/story/projection.ts와 같은 식
const mercator = d3.geoMercator().center([127.75, 36.05]).scale(1).translate([0, 0]);
const unit = 0.47 / (mercator([127, 37])[0] - mercator([126, 37])[0]);
const toStage = p => { const [x, y] = mercator(p); return [x * unit, -y * unit]; };

const shapes = new Map(feature(topo, topo.objects.municipalities).features.map(({ geometry: g, properties }) =>
  [properties.code, (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(rings => rings.map(ring => ring.map(toStage)))]));

/** 시군구 안의 아무 자리. 실제 사는 곳이 아니라 고르게 흩뿌립니다. */
function scatter(polygons) {
  const sum = d3.cumsum(polygons, ([outer]) => Math.abs(d3.polygonArea(outer)));
  return () => {
    const at = random() * sum[sum.length - 1];
    const [outer, ...holes] = polygons[Math.max(0, sum.findIndex(s => s >= at))];
    const [x0, x1] = d3.extent(outer, p => p[0]), [y0, y1] = d3.extent(outer, p => p[1]);
    for (let i = 0; i < 400; i++) {
      const p = [x0 + random() * (x1 - x0), y0 + random() * (y1 - y0)];
      if (d3.polygonContains(outer, p) && !holes.some(h => d3.polygonContains(h, p))) return p;
    }
    return outer[0];
  };
}

const lights = towns.flatMap((town, t) => {
  const spot = scatter(shapes.get(town.code));
  return [town.women, town.elderly].flatMap((people, elder) =>
    Array.from({ length: Math.max(1, Math.round(d3.max(people) / PEOPLE)) }, (_, order) => ({ t, elder, order, at: spot(), people })));
});

/** 여성은 늦게 꺼질수록, 노인은 일찍 켜질수록 작은 값 */
function turn({ people, order, elder }) {
  const need = (order + 0.5) * PEOPLE, end = people.length - 1;
  if (elder) {
    const y = people.findIndex(p => p >= need);
    return y < 0 ? end + 1 : y === 0 ? -random() : y - (people[y] - need) / (people[y] - people[y - 1]);
  }
  const y = people.findLastIndex(p => p >= need);
  return y < 0 ? 1 : y === end ? -end - 1 - random() : -(y + (people[y] - need) / (people[y] - people[y + 1]));
}
for (const kind of [0, 1]) {
  d3.sort(lights.filter(l => l.elder === kind).map(l => ({ l, turn: turn(l) })), a => a.turn).forEach(({ l }, rank) => { l.rank = rank; });
}

d3.shuffler(random)(lights);
[0, 1].forEach(half => {
  const mine = lights.filter(l => l.order % 2 === half);
  const view = new DataView(new ArrayBuffer(mine.length * 10));
  mine.forEach((l, i) => {
    const o = i * 10;
    view.setInt16(o, Math.round(l.at[0] * SCALE), true);
    view.setInt16(o + 2, Math.round(l.at[1] * SCALE), true);
    view.setUint16(o + 4, l.order, true);
    view.setUint16(o + 6, l.rank, true);
    view.setUint8(o + 8, l.t);
    view.setUint8(o + 9, l.elder);
  });
  fs.writeFileSync(`public/lights-${half + 1}.bin`, Buffer.from(view.buffer));
});

// 지수(로그)의 자리에 놓고, 겹치지 않을 만큼만 밀어냅니다. 0.5가 0입니다.
const nodes = towns.map(() => ({ x: 0, y: (random() - 0.5) * 0.5 }));
const line = years.map((_, y) => {
  nodes.forEach((n, t) => {
    const { women, elderly } = towns[t];
    n.goal = (Math.log(women[y] / elderly[y] / 0.5) / Math.log(5)) * 1.8;
    n.x = y ? n.x + (n.goal - n.x) * 0.8 : n.goal;
    n.r = Math.sqrt((women[y] + elderly[y]) / PEOPLE) * SPOT + 0.0065;
    n.vx = n.vy = 0;
  });
  const force = d3.forceSimulation(nodes).stop()
    .force('x', d3.forceX(n => n.goal).strength(0.95))
    .force('y', d3.forceY(0).strength(0.045))
    .force('apart', d3.forceCollide(n => n.r).iterations(4))
    .alphaDecay(0.012).velocityDecay(0.5);
  force.tick(y ? 220 : 500);
  return nodes.map(n => [+n.x.toFixed(4), +n.y.toFixed(4)]);
});
fs.writeFileSync('public/lights-line.json', JSON.stringify(line));
console.log(`빛 ${lights.length.toLocaleString()}개`);
