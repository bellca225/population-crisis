import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Nav from './components/Nav';
import Timeline from './components/Timeline';
import MapPage from './pages/MapPage';

const DeckMapPage  = lazy(() => import('./pages/DeckMapPage'));
const ParticlePage = lazy(() => import('./pages/ParticlePage'));
const GlobePage    = lazy(() => import('./pages/GlobePage'));

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-svh flex-col bg-field text-ink lg:h-svh">
        <Nav />
        <main className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
          <Suspense fallback={<p className="p-5 lg:p-8">화면을 불러오는 중입니다.</p>}>
            <Routes>
              <Route path="/"          element={<MapPage />} />
              <Route path="/deck"      element={<DeckMapPage />} />
              <Route path="/particles" element={<ParticlePage />} />
              <Route path="/globe"     element={<GlobePage />} />
            </Routes>
          </Suspense>
        </main>
        <Timeline />
      </div>
    </BrowserRouter>
  );
}
