import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Nav from './components/Nav';
import MapPage from './pages/MapPage';

const DeckMapPage  = lazy(() => import('./pages/DeckMapPage'));
const ParticlePage = lazy(() => import('./pages/ParticlePage'));
const GlobePage    = lazy(() => import('./pages/GlobePage'));

function PageLoader() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-slate-500">로딩 중...</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col h-screen bg-[#080c18] text-slate-200 overflow-hidden">
        <Nav />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/"          element={<MapPage />} />
            <Route path="/deck"      element={<DeckMapPage />} />
            <Route path="/particles" element={<ParticlePage />} />
            <Route path="/globe"     element={<GlobePage />} />
          </Routes>
        </Suspense>
      </div>
    </BrowserRouter>
  );
}
