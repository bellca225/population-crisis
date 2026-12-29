import { lazy, Suspense } from 'react';
import { BrowserRouter, Outlet, Routes, Route, useLocation } from 'react-router-dom';
import Nav from './components/Nav';
import Timeline from './components/Timeline';

const StoryPage    = lazy(() => import('./pages/StoryPage'));
const MapPage      = lazy(() => import('./pages/MapPage'));
const HomePage     = lazy(() => import('./pages/HomePage'));
const MovePage     = lazy(() => import('./pages/MovePage'));
const DeckMapPage  = lazy(() => import('./pages/DeckMapPage'));
const ParticlePage = lazy(() => import('./pages/ParticlePage'));
const GlobePage    = lazy(() => import('./pages/GlobePage'));

/** 연도를 고르는 막대. 내 고향은 모든 해를 한꺼번에 보여 주므로 필요 없습니다. */
function Footer() {
  const { pathname } = useLocation();
  if (pathname === '/home') return null;
  return <Timeline unit={pathname === '/map' ? 'municipalities' : 'provinces'} />;
}

const loading = <p className="p-5 lg:p-8">화면을 불러오는 중입니다.</p>;

/** 첫 화면을 뺀 나머지 화면의 틀 */
function Frame() {
  return (
    <div className="flex min-h-svh flex-col bg-sea text-ink lg:h-svh">
      <Nav />
      <main className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        <Suspense fallback={loading}><Outlet /></Suspense>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/" element={<Suspense fallback={loading}><StoryPage /></Suspense>} />
        <Route element={<Frame />}>
          <Route path="/map"       element={<MapPage />} />
          <Route path="/home"      element={<HomePage />} />
          <Route path="/move"      element={<MovePage />} />
          <Route path="/deck"      element={<DeckMapPage />} />
          <Route path="/particles" element={<ParticlePage />} />
          <Route path="/globe"     element={<GlobePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
