import * as THREE from 'three';
import { getRiskColor } from '../utils/extinction';
import { getDataByYear } from '../data/populationData';

// 시도별 centroid (경도, 위도)
export const CENTROIDS: Record<string, [number, number]> = {
  '11': [126.974,  37.565],
  '21': [129.048,  35.189],
  '22': [128.556,  35.811],
  '23': [125.702,  37.597],
  '24': [126.834,  35.155],
  '25': [127.403,  36.342],
  '26': [129.218,  35.527],
  '29': [127.269,  36.570],
  '31': [127.183,  37.588],
  '32': [128.230,  37.821],
  '33': [127.964,  36.635],
  '34': [126.876,  36.522],
  '35': [127.170,  35.728],
  '36': [126.596,  34.799],
  '37': [129.834,  36.558],
  '38': [128.398,  35.306],
  '39': [126.554,  33.339],
};

// 경위도 → Three.js 좌표 (-400~400 범위)
const LON_MIN = 124.5, LON_MAX = 132.0;
const LAT_MIN = 33.0,  LAT_MAX = 38.8;

export function project(lon: number, lat: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN) - 0.5) * 700;
  const y = ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN) - 0.5) * 550;
  return [x, y];
}

const PEOPLE_PER_PARTICLE = 30000;
const MAX_PARTICLES = 400; // 시도 하나의 최대 입자 수
const CAPACITY = Object.keys(CENTROIDS).length * MAX_PARTICLES;

/** 가장 많을 때의 크기로 한 번만 만들고, 연도가 바뀌면 내용만 다시 채웁니다. */
export function createParticleGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const add = (name: string, itemSize: number) =>
    geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(CAPACITY * itemSize), itemSize));
  add('position', 3);
  add('color', 3);
  add('aSize', 1);
  add('aPhase', 1);
  add('aSpeed', 1);
  geometry.setDrawRange(0, 0);
  return geometry;
}

export function fillParticles(geometry: THREE.BufferGeometry, yearData: ReturnType<typeof getDataByYear>) {
  const { position, color, aSize, aPhase, aSpeed } = geometry.attributes as Record<string, THREE.BufferAttribute>;
  const tint = new THREE.Color();
  let n = 0;

  for (const region of yearData) {
    const centroid = CENTROIDS[region.code];
    if (!centroid) continue;
    const [cx, cy] = project(centroid[0], centroid[1]);
    const count = Math.min(Math.round(region.totalPop / PEOPLE_PER_PARTICLE), MAX_PARTICLES);
    tint.set(getRiskColor(region.extinctionIndex));

    for (let i = 0; i < count; i++, n++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * 34;
      position.setXYZ(n, cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, Math.random() * 20 + 2);
      color.setXYZ(n, tint.r, tint.g, tint.b);
      aSize.setX(n, 8 + region.extinctionIndex * 4); // 위험한 지역일수록 작게
      aPhase.setX(n, Math.random() * Math.PI * 2);
      aSpeed.setX(n, 0.4 + Math.random() * 0.3);
    }
  }

  for (const attribute of [position, color, aSize, aPhase, aSpeed]) attribute.needsUpdate = true;
  geometry.setDrawRange(0, n);
}

/** three.js의 점 재질에 입자별 크기와 위아래 흔들림만 더합니다. */
export function createParticleMaterial() {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.PointsMaterial({
    size: 1,
    vertexColors: true,
    alphaTest: 0.5,
    sizeAttenuation: true,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = 'uniform float uTime;\nattribute float aSize, aPhase, aSpeed;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(uTime * aSpeed + aPhase) * 8.0;')
      .replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
    // 네모난 점을 둥글게 깎고 가장자리에 먹선을 둡니다.
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float edge = length(gl_PointCoord - 0.5);
      diffuseColor.a = edge < 0.5 ? 1.0 : 0.0;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.007, 0.019, 0.014), step(0.4, edge));`);
  };
  return Object.assign(material, { uniforms });
}
