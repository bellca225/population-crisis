import { Link, NavLink, useLocation } from 'react-router-dom';

const SOLID = [
  { to: '/deck',      label: '기둥' },
  { to: '/particles', label: '점' },
  { to: '/globe',     label: '지구본' },
];
const TABS = [
  { to: '/',     label: '빛' },
  { to: '/map',  label: '자세히 보기' },
  { to: '/home', label: '내 고향' },
  { to: '/move', label: '옮겨 보기' },
  { to: '/deck', label: '3D' },
];

export default function Nav() {
  const { pathname } = useLocation();
  const in3d = SOLID.some(s => s.to === pathname);

  return (
    <header className="shrink-0 text-ink">
      <div className="flex items-center justify-between gap-4 px-5 lg:px-8">
        <Link to="/" className="hidden min-h-12 items-center font-bold sm:flex">지역 소멸위험 지도</Link>
        <nav aria-label="화면" className="-mx-3 flex">
          {TABS.map(tab => {
            const active = tab.to === '/deck' ? in3d : pathname === tab.to;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-12 items-center px-2.5 text-[15px] whitespace-nowrap sm:px-3 ${active ? 'font-bold' : 'text-ink/75 hover:text-ink'}`}
              >
                <span className={`border-b-3 py-1 ${active ? 'border-ink' : 'border-transparent'}`}>{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
      {in3d && (
        <nav aria-label="3D 종류" className="flex bg-card px-2 lg:px-5">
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
