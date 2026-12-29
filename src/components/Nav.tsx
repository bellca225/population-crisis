import { NavLink, useLocation } from 'react-router-dom';

const SOLID = [
  { to: '/deck',      label: '기둥' },
  { to: '/particles', label: '점' },
  { to: '/globe',     label: '지구본' },
];
const TABS = [
  { to: '/',     label: '지도' },
  { to: '/home', label: '내 고향' },
  { to: '/move', label: '옮겨 보기' },
  { to: '/deck', label: '3D' },
];

export default function Nav() {
  const { pathname } = useLocation();
  const in3d = SOLID.some(s => s.to === pathname);

  return (
    <header className="shrink-0 bg-ink text-white">
      <div className="flex items-center justify-between gap-4 px-5 lg:px-8">
        <p className="hidden font-bold sm:block">지역 소멸위험 지도</p>
        <nav aria-label="화면" className="-mx-3 flex">
          {TABS.map(tab => {
            const active = tab.to === '/deck' ? in3d : pathname === tab.to;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-12 items-center px-3 text-[15px] ${active ? 'font-bold' : 'text-white/75 hover:text-white'}`}
              >
                <span className={`border-b-3 py-1 ${active ? 'border-white' : 'border-transparent'}`}>{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
      {in3d && (
        <nav aria-label="3D 종류" className="flex bg-line px-2 text-ink lg:px-5">
          {SOLID.map(s => (
            <NavLink key={s.to} to={s.to} className={({ isActive }) => `flex min-h-11 items-center px-3 text-[15px] ${isActive ? 'font-bold' : 'hover:underline'}`}>
              {s.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
