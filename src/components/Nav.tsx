import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/',          label: '2D 지도',     icon: '🗺' },
  { to: '/deck',      label: '3D 압출',     icon: '📊' },
  { to: '/particles', label: '파티클',      icon: '✨' },
  { to: '/globe',     label: '지구본',      icon: '🌏' },
];

export default function Nav() {
  return (
    <header className="flex-shrink-0 px-5 py-0 border-b border-slate-800/80 flex items-center justify-between bg-[#080c18]/95 backdrop-blur-sm z-50">
      <div className="flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-sm font-bold text-white tracking-tight hidden sm:block">
          한국 인구 소멸위기
        </span>
      </div>

      <nav className="flex">
        {TABS.map(tab => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-4 py-3 text-xs font-medium border-b-2 transition-colors ${
                isActive
                  ? 'border-blue-400 text-blue-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <span>{tab.icon}</span>
            <span className="hidden sm:block">{tab.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="text-xs text-slate-600 hidden md:block">출처: 통계청 KOSIS</div>
    </header>
  );
}
