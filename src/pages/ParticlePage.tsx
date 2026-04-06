import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useAppStore } from '../store/useAppStore';
import { getDataByYear } from '../data/populationData';
import { getRiskColor } from '../utils/extinction';
import YearSlider from '../components/YearSlider';

// 시도별 centroid (경도, 위도)
const CENTROIDS: Record<string, [number, number]> = {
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

function project(lon: number, lat: number): [number, number] {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN) - 0.5) * 700;
  const y = ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN) - 0.5) * 550;
  return [x, y];
}

function hexToThreeColor(hex: string): THREE.Color {
  return new THREE.Color(hex);
}

const PARTICLE_SCALE = 1 / 30000; // 인구 30000명 = 파티클 1개
const MAX_PARTICLES = 400;

export default function ParticlePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const pointsRef = useRef<Map<string, THREE.Points>>(new Map());
  const frameRef = useRef<number>(0);
  const { selectedYear } = useAppStore();
  const [info, setInfo] = useState<string | null>(null);

  // Scene 초기화
  useEffect(() => {
    if (!mountRef.current) return;
    const el = mountRef.current;
    const W = el.clientWidth, H = el.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080c18');
    scene.fog = new THREE.FogExp2('#080c18', 0.0008);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(55, W / H, 1, 10000);
    camera.position.set(0, -120, 680);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(window.devicePixelRatio);
    el.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 200;
    controls.maxDistance = 1400;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // 그리드 플레인 (지도 바닥)
    const gridHelper = new THREE.GridHelper(700, 28, '#0f1729', '#0f1729');
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.position.z = -2;
    scene.add(gridHelper);

    // 지역 라벨 (평면 원)
    Object.entries(CENTROIDS).forEach(([, [lon, lat]]) => {
      const [x, y] = project(lon, lat);
      const geo = new THREE.CircleGeometry(8, 16);
      const mat = new THREE.MeshBasicMaterial({ color: '#0f1729', transparent: true, opacity: 0.4 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, -1);
      scene.add(mesh);
    });

    // 파티클 초기 생성
    buildParticles(scene, selectedYear);

    // 애니메이션 루프
    let t = 0;
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      t += 0.008;
      controls.update();

      // 파티클 둥둥 떠다니는 효과
      pointsRef.current.forEach((points) => {
        const positions = (points.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;
        const userData = points.userData as { baseZ: Float32Array; phase: Float32Array; driftX: Float32Array; driftY: Float32Array };
        for (let i = 0; i < positions.length / 3; i++) {
          const ph = userData.phase[i];
          const speed = 0.4 + userData.driftX[i] * 0.3;
          positions[i * 3 + 2] = userData.baseZ[i] + Math.sin(t * speed + ph) * 8;
        }
        (points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      });

      renderer.render(scene, camera);
    };
    animate();

    // Resize
    const onResize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 연도 변경 시 파티클 업데이트
  useEffect(() => {
    if (!sceneRef.current) return;
    updateParticles(sceneRef.current, selectedYear);
  }, [selectedYear]);

  function buildParticles(scene: THREE.Scene, year: number) {
    const yearData = getDataByYear(year);
    yearData.forEach(region => {
      const centroid = CENTROIDS[region.code];
      if (!centroid) return;
      const [cx, cy] = project(centroid[0], centroid[1]);
      const count = Math.min(Math.round(region.totalPop * PARTICLE_SCALE), MAX_PARTICLES);
      const color = hexToThreeColor(getRiskColor(region.extinctionIndex));

      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const baseZ = new Float32Array(count);
      const phase = new Float32Array(count);
      const driftX = new Float32Array(count);
      const driftY = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 28 + 2;
        positions[i * 3]     = cx + Math.cos(angle) * radius;
        positions[i * 3 + 1] = cy + Math.sin(angle) * radius;
        const zBase = Math.random() * 20 + 2;
        positions[i * 3 + 2] = zBase;
        baseZ[i] = zBase;
        phase[i] = Math.random() * Math.PI * 2;
        driftX[i] = Math.random();
        driftY[i] = Math.random();

        colors[i * 3]     = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.PointsMaterial({
        size: 3.5,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const points = new THREE.Points(geo, mat);
      points.userData = { baseZ, phase, driftX, driftY, regionCode: region.code };
      scene.add(points);
      pointsRef.current.set(region.code, points);
    });
  }

  function updateParticles(scene: THREE.Scene, year: number) {
    const yearData = getDataByYear(year);
    yearData.forEach(region => {
      const existing = pointsRef.current.get(region.code);
      if (!existing) return;

      const centroid = CENTROIDS[region.code];
      if (!centroid) return;
      const [cx, cy] = project(centroid[0], centroid[1]);

      const newCount = Math.min(Math.round(region.totalPop * PARTICLE_SCALE), MAX_PARTICLES);
      const color = hexToThreeColor(getRiskColor(region.extinctionIndex));

      const positions = new Float32Array(newCount * 3);
      const colors = new Float32Array(newCount * 3);
      const baseZ = new Float32Array(newCount);
      const phase = new Float32Array(newCount);
      const driftX = new Float32Array(newCount);

      for (let i = 0; i < newCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 28 + 2;
        positions[i * 3]     = cx + Math.cos(angle) * radius;
        positions[i * 3 + 1] = cy + Math.sin(angle) * radius;
        const zBase = Math.random() * 20 + 2;
        positions[i * 3 + 2] = zBase;
        baseZ[i] = zBase;
        phase[i] = Math.random() * Math.PI * 2;
        driftX[i] = Math.random();

        colors[i * 3]     = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }

      // 소멸위험 지역은 파티클 크기 줄이기
      const mat = existing.material as THREE.PointsMaterial;
      mat.size = 2.5 + region.extinctionIndex * 1.5;

      scene.remove(existing);
      existing.geometry.dispose();

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const newPoints = new THREE.Points(geo, mat);
      newPoints.userData = { baseZ, phase, driftX, regionCode: region.code };
      scene.add(newPoints);
      pointsRef.current.set(region.code, newPoints);
    });

    const riskCount = yearData.filter(d => d.extinctionIndex < 0.5).length;
    setInfo(`${year}년 — 소멸위험 지역 ${riskCount}곳 / 17곳`);
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      <aside className="w-60 flex-shrink-0 flex flex-col gap-4 p-4 border-r border-slate-800/60 overflow-y-auto z-10">
        <div>
          <div className="text-xs text-purple-400 font-semibold mb-2 uppercase tracking-wider">파티클 시뮬레이션</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            파티클 수 = 인구 비례<br/>
            색상 = 소멸위험 단계<br/>
            <span className="text-red-400">위험 지역</span>일수록 파티클이 작아지고 흩어짐
          </p>
        </div>
        <div className="border-t border-slate-800/60 pt-4">
          <YearSlider />
        </div>
        <div className="border-t border-slate-800/60 pt-4 text-xs text-slate-500 space-y-1">
          <div>🖱 드래그 — 회전</div>
          <div>🔍 스크롤 — 줌</div>
        </div>
        {info && (
          <div className="mt-auto border-t border-slate-800/60 pt-4">
            <div className="text-xs text-slate-300 font-medium">{info}</div>
          </div>
        )}
      </aside>

      <div ref={mountRef} className="flex-1 relative overflow-hidden" />
    </div>
  );
}
