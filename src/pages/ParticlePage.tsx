import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useAppStore } from '../store/useAppStore';
import { getDataByYear } from '../data/populationData';
import { CENTROIDS, createParticleGeometry, createParticleMaterial, fillParticles, project } from './particles';
import YearSlider from '../components/YearSlider';

export default function ParticlePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const frameRef = useRef<number>(0);
  const { selectedYear } = useAppStore();
  const yearData = useMemo(() => getDataByYear(selectedYear), [selectedYear]);
  const riskCount = yearData.filter(d => d.extinctionIndex < 0.5).length;

  // Scene 초기화
  useEffect(() => {
    if (!mountRef.current) return;
    const el = mountRef.current;
    const W = el.clientWidth, H = el.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080c18');
    scene.fog = new THREE.FogExp2('#080c18', 0.0008);

    const camera = new THREE.PerspectiveCamera(55, W / H, 1, 10000);
    camera.position.set(0, -120, 680 * Math.max(1, (1.15 * H) / W)); // 세로 화면에서는 뒤로 물러나 전국이 보이게 합니다.

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 3배 화면도 2배까지만 그립니다.
    renderer.setSize(W, H);
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 200;
    controls.maxDistance = 2000;
    controls.target.set(0, 0, 0);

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

    // 모든 시도의 입자를 한 번에 그립니다.
    const material = createParticleMaterial();
    const points = new THREE.Points(createParticleGeometry(), material);
    points.frustumCulled = false;
    scene.add(points);
    pointsRef.current = points;

    const clock = new THREE.Timer();
    clock.connect(document); // 다른 탭에 있던 시간은 세지 않습니다.
    const animate = (now: number) => {
      frameRef.current = requestAnimationFrame(animate);
      clock.update(now);
      controls.update();
      // 입자의 흔들림은 셰이더가 계산하므로 시간만 보냅니다.
      material.uniforms.uTime.value = clock.getElapsed() * 0.48;
      renderer.render(scene, camera);
    };
    frameRef.current = requestAnimationFrame(animate);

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
      clock.dispose();
      points.geometry.dispose();
      material.dispose();
      pointsRef.current = null;
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  // 연도 변경 시 파티클 업데이트
  useEffect(() => {
    if (pointsRef.current) fillParticles(pointsRef.current.geometry, yearData);
  }, [yearData]);

  return (
    <div className="flex flex-1 flex-col-reverse md:flex-row overflow-hidden">
      <aside className="w-full max-h-[38vh] md:max-h-none md:w-60 flex-shrink-0 flex flex-col gap-4 p-4 border-t md:border-t-0 md:border-r border-slate-800/60 overflow-y-auto z-10">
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
        <div className="mt-auto border-t border-slate-800/60 pt-4 text-xs text-slate-300 font-medium">
          {selectedYear}년 — 소멸위험 지역 {riskCount}곳 / {yearData.length}곳
        </div>
      </aside>

      <div ref={mountRef} className="flex-1 relative overflow-hidden" />
    </div>
  );
}
