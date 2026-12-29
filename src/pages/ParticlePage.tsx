import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useAppStore } from '../store/useAppStore';
import { getDataByYear } from '../data/populationData';
import { CENTROIDS, createParticleGeometry, createParticleMaterial, fillParticles, project } from './particles';
import Panel from '../components/Panel';

export default function ParticlePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const frameRef = useRef<number>(0);
  const { selectedYear } = useAppStore();
  const yearData = useMemo(() => getDataByYear(selectedYear), [selectedYear]);

  // Scene 초기화
  useEffect(() => {
    if (!mountRef.current) return;
    const el = mountRef.current;
    const W = el.clientWidth, H = el.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f2cf52');

    const camera = new THREE.PerspectiveCamera(55, W / H, 1, 10000);
    camera.position.set(0, -110, 560 * Math.max(1, (1.15 * H) / W)); // 세로 화면에서는 뒤로 물러나 전국이 보이게 합니다.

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
    const gridHelper = new THREE.GridHelper(700, 28, '#dcb83f', '#dcb83f');
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.position.z = -2;
    scene.add(gridHelper);

    // 지역 라벨 (평면 원)
    Object.entries(CENTROIDS).forEach(([, [lon, lat]]) => {
      const [x, y] = project(lon, lat);
      const geo = new THREE.CircleGeometry(8, 16);
      const mat = new THREE.MeshBasicMaterial({ color: '#dcb83f' });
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
    <>
      <Panel title="점 하나에 삼만 명">
        <p>사람이 많은 시도일수록 점이 많습니다. 색은 소멸위험 단계이고, 위험할수록 점이 작아집니다.</p>
        <p>끌어서 돌리고, 두 손가락이나 휠로 확대해 보세요.</p>
      </Panel>
      <div ref={mountRef} className="relative h-[62svh] shrink-0 overflow-hidden lg:h-auto lg:min-w-0 lg:flex-1" />
    </>
  );
}
