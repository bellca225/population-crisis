import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Nav from './components/Nav';
import Timeline from './components/Timeline';
import MapPage from './pages/MapPage';

const HomePage     = lazy(() => import('./pages/HomePage'));
const MovePage     = lazy(() => import('./pages/MovePage'));
const DeckMapPage  = lazy(() => import('./pages/DeckMapPage'));
const ParticlePage = lazy(() => import('./pages/ParticlePage'));
const GlobePage    = lazy(() => import('./pages/GlobePage'));

/** 연도를 고르는 막대. 내 고향은 모든 해를 한꺼번에 보여 주므로 필요 없습니다. */
function Footer() {
  const { pathname } = useLocation();
  if (pathname === '/home') return null;
  return <Timeline unit={pathname === '/' ? 'municipalities' : 'provinces'} />;
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <div className="flex min-h-svh flex-col bg-sea text-ink lg:h-svh">
        <Nav />
        <main className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
          <Suspense fallback={<p className="p-5 lg:p-8">화면을 불러오는 중입니다.</p>}>
            <Routes>
              <Route path="/"          element={<MapPage />} />
              <Route path="/home"      element={<HomePage />} />
              <Route path="/move"      element={<MovePage />} />
              <Route path="/deck"      element={<DeckMapPage />} />
              <Route path="/particles" element={<ParticlePage />} />
              <Route path="/globe"     element={<GlobePage />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
