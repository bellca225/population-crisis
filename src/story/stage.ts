import * as THREE from 'three';
import { municipalities, nation, YEARS } from '../data/populationData';
import type { Lights, Point } from './lights';
import { fragmentShader, vertexShader } from './shaders';

const PEOPLE = 200, SPOT = 0.0033, LAST = YEARS.length - 1;
const NIGHT = [10, 22, 36] as const;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const paint = (r: number, g: number, b: number) => new THREE.Color().setRGB(r / 255, g / 255, b / 255);

/** 두 해 사이의 값도 이어서 읽습니다. */
export function between(values: number[], year: number): number {
  const i = Math.min(LAST - 1, Math.floor(year));
  return lerp(values[i], values[i + 1], year - i);
}

export const SCENES = ['open', 'years', 'line', 'two', 'explore'] as const;
export type SceneName = (typeof SCENES)[number];

interface Options {
  box: HTMLElement;
  labels: HTMLElement;
  sections: Record<SceneName, HTMLElement>;
  lights: Lights;
  onYear: (index: number) => void;
  onPick: (town: number) => void;
}

export interface Stage {
  pick: (town: number) => void;
  setYear: (year: number) => void;
  dispose: () => void;
}

export function createStage({ box, labels, sections, lights, onYear, onPick }: Options): Stage {
  const { sparse, shapes, line } = lights;
  const towns = municipalities.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // 시군구 × 연도: 여성 빛 수, 노인 빛 수, 줄 세웠을 때의 자리
  const table = new Float32Array(towns * YEARS.length * 4);
  const towers = new Float32Array(towns * 4);
  municipalities.forEach(({ women, elderly }, t) => {
    YEARS.forEach((_, y) => table.set([women[y] / PEOPLE / sparse, elderly[y] / PEOPLE / sparse, ...line[y][t]], (y * towns + t) * 4));
    towers[t * 4] = Math.min(0.62, Math.sqrt((women[0] + elderly[0]) / PEOPLE / shapes[t].area) * 0.00115); // 빽빽한 곳일수록 높이
  });
  const texture = (data: Float32Array<ArrayBuffer>, rows: number) => {
    const t = new THREE.DataTexture(data, towns, rows, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };

  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '한국 지도 모양으로 모인 빛. 붉은 빛은 20~39세 여성, 푸른 빛은 65세 이상입니다.');
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  box.append(canvas);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // 적은 색 그대로 보이게
  renderer.setClearColor(paint(...NIGHT));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 40);

  const u = {
    uYear: { value: 0 }, uLine: { value: 0 }, uTwo: { value: 0 }, uRise: { value: 1 }, uTime: { value: 0 }, uIn: { value: 0 }, uTall: { value: 0 },
    uSpot: { value: SPOT * Math.sqrt(sparse) }, uSize: { value: 1 }, uMin: { value: 1 }, uFocus: { value: -1 }, uDim: { value: 0 },
    uPointer: { value: new THREE.Vector3(9, 9, 0) }, uTable: { value: texture(table, YEARS.length) }, uHeight: { value: texture(towers, 1) },
  };
  const dots = new THREE.Points(
    new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(lights.place, 3))
      .setAttribute('card', new THREE.BufferAttribute(lights.card, 4)),
    new THREE.ShaderMaterial({
      uniforms: u, vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );
  dots.frustumCulled = false;
  dots.renderOrder = 3;

  const flat = (color: THREE.Color) => ({ color, transparent: true, depthTest: false, depthWrite: false });
  const strokes = (lines: Point[][], color: THREE.Color) => new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
      lines.flatMap(l => l.slice(1).flatMap((p, i) => [...l[i], 0, ...p, 0])), 3)),
    new THREE.LineBasicMaterial(flat(color)),
  );
  const outlines = shapes.flatMap(s => s.outlines).map(o => new THREE.Shape(o.map(p => new THREE.Vector2(...p))));
  const ground = [
    { mesh: new THREE.Mesh(new THREE.ShapeGeometry(outlines), new THREE.MeshBasicMaterial(flat(paint(17, 36, 55)))), opacity: 1 },
    { mesh: strokes(lights.borders.town, paint(42, 70, 96)), opacity: 0.55 },
    { mesh: strokes(lights.borders.sido, paint(74, 107, 137)), opacity: 0.8 },
    { mesh: strokes(lights.borders.coast, paint(95, 134, 168)), opacity: 0.9 },
  ];
  ground.forEach(({ mesh }, i) => { mesh.renderOrder = i * 0.5; scene.add(mesh); });
  const limit = strokes([[[0, -1.6], [0, 1.6]]], paint(238, 244, 248));
  limit.renderOrder = 4;
  scene.add(dots, limit);

  // ── 화면 크기 ──
  let W = 0, H = 0, tall = false;
  const span = (w: number, h: number) => Math.max(w / (W / H), h); // 이만큼이 화면에 들어오게
  function fit() {
    W = box.clientWidth; H = box.clientHeight; tall = W < 760 || W / H < 0.85;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    u.uTall.value = Number(tall);
    u.uMin.value = 0.62 * ratio;
    limit.rotation.z = tall ? Math.PI / 2 : 0;
    limit.scale.y = tall ? 0.8 : 0.6;
  }

  // ── 스크롤 자리에 맞는 장면 ──
  const now = { year: 0, line: 0, two: 0, tilt: 1, spin: 0, rise: 1, x: 0, y: 0, size: 3, right: 0, up: 0, dim: 0, land: 1, limit: 0 };
  const goal = { ...now };
  let picked = -1, chosenYear = LAST, exploring = 0;

  const through = (s: HTMLElement) => { const r = s.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - H)); };
  const entering = (s: HTMLElement) => clamp(1 - s.getBoundingClientRect().top / H);

  function plan() {
    const line = entering(sections.line), two = entering(sections.two), explore = entering(sections.explore);
    const yearIn = (s: HTMLElement) => smooth(0.12, 0.86, through(s)) * LAST;
    const back = smooth(0.1, 0.8, explore);
    goal.year = explore > 0.3 ? chosenYear : yearIn(two > 0.6 ? sections.two : line > 0.6 ? sections.line : sections.years);
    goal.line = smooth(0.35, 1, line) * (1 - back);
    goal.two = smooth(0.35, 1, two) * (1 - back);

    const map = 1 - Math.max(goal.line, goal.two), open = 1 - smooth(0.2, 1, entering(sections.years));
    const close = picked >= 0 && back > 0.5;
    goal.tilt = map * lerp(0.42, 1.02, open) * (close ? 1.5 : 1);
    goal.spin = map * lerp(-0.12, -0.42, open);
    goal.rise = map * lerp(0.35, 1, open);
    goal.x = 0;
    goal.y = -0.12 * map - (tall ? 0 : 0.03);
    goal.right = tall ? 0 : lerp(0.19, lerp(0.1, 0, goal.two), 1 - map);
    goal.up = tall ? lerp(-0.1, 0.17, map) : -(1 - map) * goal.two * 0.09;
    const mapSize = tall ? span(2.15, 5.6) : span(3, lerp(3.4, 2.75, open));
    const twoSize = tall ? span(1.7, 4.95) : span(3.9, 2.35), lineSize = tall ? span(2.8, 5.5) : span(4.9, 3);
    goal.size = lerp(mapSize, goal.two > 0.5 ? twoSize : lineSize, 1 - map);
    goal.dim = Number(close);
    if (close) {
      const { center, size } = shapes[picked];
      [goal.x, goal.y] = center;
      goal.size = clamp(size * (tall ? 3.6 : 2.3), 0.13, 1.3);
    }
    goal.land = map;
    goal.limit = goal.line * (1 - goal.two);
    exploring = back;
  }

  function aim() {
    const half = Math.tan((camera.fov * Math.PI) / 360), far = now.size / 2 / half;
    camera.position.set(
      now.x + Math.sin(now.tilt) * Math.sin(now.spin) * far,
      now.y - Math.sin(now.tilt) * Math.cos(now.spin) * far,
      Math.cos(now.tilt) * far,
    );
    camera.up.set(-Math.sin(now.spin), Math.cos(now.spin), 0);
    camera.lookAt(now.x, now.y, 0);
    camera.setViewOffset(W, H, -now.right * W, now.up * H, W, H);
    camera.updateMatrixWorld();
    u.uSize.value = (renderer.getPixelRatio() * H / (2 * half)) * 0.0046 * Math.sqrt(sparse) * clamp(now.size / 3.3, 0.02, 1) ** 0.38;
  }

  // ── 화면의 점이 가리키는 땅 ──
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  const cast = (x: number, y: number) => {
    ray.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), camera);
    return ray.ray.intersectPlane(floor, hit);
  };
  const inside = (p: THREE.Vector3, ring: Point[]) => {
    let odd = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi) odd = !odd;
    }
    return odd;
  };
  const townAt = (p: THREE.Vector3 | null) => (p ? shapes.findIndex(s => s.outlines.some(o => inside(p, o))) : -1);

  // ── 지도 위 글자 ──
  const tag = (text: string, className = '') => {
    const el = document.createElement('span');
    el.className = className;
    el.textContent = text;
    labels.append(el);
    return el;
  };
  const pile = (text: string) => {
    const el = tag('', 'pile'), count = document.createElement('b');
    el.append(count, text);
    return { el, count };
  };
  const marks = { limit: tag('위험 기준 0.5', 'mark'), risky: tag('위험', 'mark'), fine: tag('위험 아님', 'mark') };
  const women = pile('20~39세 여성'), elders = pile('65세 이상'), hover = tag('');
  const order = municipalities.map((m, t) => ({ t, name: m.name, index: m.women[LAST] / m.elderly[LAST], people: m.women[LAST] + m.elderly[LAST] }));
  const lowest = order.reduce((a, b) => (b.index < a.index ? b : a)), highest = order.reduce((a, b) => (b.index > a.index ? b : a)), biggest = order.reduce((a, b) => (b.people > a.people ? b : a));
  const named = [lowest, highest, biggest, ...order.filter(o => o.name === '강화군' || o.name === '해운대구')].map(o => ({ t: o.t, el: tag(o.name) }));
  const man = (people: number) => `${Math.round(people / 1e4).toLocaleString()}만 명`;

  const spot = new THREE.Vector3();
  function pin(el: HTMLElement, x: number, y: number, show: number, dy = 0, anchor = 0.5) {
    el.style.opacity = show.toFixed(2);
    if (show < 0.01) return;
    spot.set(x, y, 0).project(camera);
    const w = el.offsetWidth, left = clamp(((spot.x + 1) / 2) * W - w * anchor, 8, Math.max(8, W - w - 8));
    el.style.transform = `translate(${left.toFixed(1)}px, ${(((1 - spot.y) / 2) * H + dy).toFixed(1)}px)`;
  }

  function write() {
    const inLine = now.limit, inTwo = smooth(0.7, 1, now.two);
    if (tall) {
      pin(marks.limit, -1.3, 0, inLine, -13, 0);
      pin(marks.risky, 1.3, 0, inLine, 8, 1);
      pin(marks.fine, 1.3, 0, inLine, -34, 1);
      pin(women.el, 0, 0.27, inTwo);
      pin(elders.el, 0, -1.68, inTwo);
    } else {
      pin(marks.limit, 0, -0.98, inLine, 30);
      pin(marks.risky, -0.05, -0.98, inLine, 2, 1);
      pin(marks.fine, 0.05, -0.98, inLine, 2, 0);
      pin(women.el, -0.82, -0.78, inTwo);
      pin(elders.el, 0.82, -0.78, inTwo);
    }
    women.count.textContent = man(between(nation.women, now.year));
    elders.count.textContent = man(between(nation.elderly, now.year));

    const i = Math.min(LAST - 1, Math.floor(now.year)), f = now.year - i;
    for (const { t, el } of named) {
      const x = lerp(line[i][t][0], line[i + 1][t][0], f), y = lerp(line[i][t][1], line[i + 1][t][1], f);
      const m = municipalities[t], r = Math.sqrt((between(m.women, now.year) + between(m.elderly, now.year)) / PEOPLE) * SPOT;
      if (tall) pin(el, y, x - r, inLine, 4);
      else pin(el, x, y - r, inLine, 4);
    }
  }

  // ── 움직임 ──
  let mouse: Point | null = null, push = 0, shownYear = -1, last = performance.now();
  function draw(dt: number) {
    plan();
    const still = calm.matches;
    for (const key of Object.keys(goal) as (keyof typeof goal)[]) {
      now[key] = still ? goal[key] : lerp(now[key], goal[key], 1 - Math.exp(-dt * (key === 'year' ? 7 : 4.2)));
    }
    u.uIn.value = still ? 1 : Math.min(1, u.uIn.value + dt / 2.6);
    if (!still) {
      u.uTime.value += dt;
      now.spin += Math.sin(u.uTime.value * 0.13) * 0.0009 * now.land;
    }
    aim();

    const p = mouse && now.land > 0.5 ? cast(...mouse) : null;
    push = lerp(push, p && !still ? 1 : 0, 1 - Math.exp(-dt * 6));
    u.uPointer.value.set(p?.x ?? u.uPointer.value.x, p?.y ?? u.uPointer.value.y, push * Math.min(1, now.size / 3));
    u.uYear.value = now.year; u.uLine.value = now.line; u.uTwo.value = now.two; u.uRise.value = now.rise; u.uDim.value = now.dim;
    for (const { mesh, opacity } of ground) {
      mesh.material.opacity = opacity * now.land;
      mesh.visible = now.land > 0.01;
    }
    limit.material.opacity = now.limit * 0.8;

    const over = exploring > 0.6 ? townAt(p) : -1;
    hover.textContent = over < 0 ? '' : municipalities[over].name;
    if (p) pin(hover, p.x, p.y, Number(over >= 0), -34);
    else hover.style.opacity = '0';
    canvas.style.cursor = over >= 0 ? 'pointer' : '';

    const year = Math.round(now.year);
    if (year !== shownYear) { shownYear = year; onYear(year); }
    write();
    renderer.render(scene, camera);
  }

  const off = new AbortController();
  canvas.addEventListener('click', e => {
    if (exploring < 0.6) return;
    const town = townAt(cast(e.clientX, e.clientY));
    onPick(town === picked ? -1 : town);
  }, { signal: off.signal });
  addEventListener('pointermove', e => { mouse = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; }, { passive: true, signal: off.signal });
  document.documentElement.addEventListener('pointerleave', () => { mouse = null; }, { signal: off.signal });
  const resize = new ResizeObserver(fit);
  resize.observe(box);

  fit();
  plan();
  Object.assign(now, goal);
  renderer.setAnimationLoop(t => {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    draw(dt);
  });

  return {
    pick(town) { if (town >= 0) u.uFocus.value = town; picked = town; },
    setYear(year) { chosenYear = year; },
    dispose() {
      off.abort();
      resize.disconnect();
      renderer.setAnimationLoop(null);
      for (const { mesh } of ground) { mesh.geometry.dispose(); mesh.material.dispose(); }
      dots.geometry.dispose(); dots.material.dispose(); limit.geometry.dispose(); limit.material.dispose();
      u.uTable.value.dispose(); u.uHeight.value.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels.replaceChildren();
    },
  };
}
