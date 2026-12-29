import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/',          label: '지도' },
  { to: '/deck',      label: '입체' },
  { to: '/particles', label: '점' },
  { to: '/globe',     label: '지구본' },
];

export default function Nav() {
  return (
    <header className="flex shrink-0 items-center justify-between gap-4 border-b-2 border-ink px-5 lg:px-8">
      <p className="font-sign text-lg">지역 소멸위험 지도</p>
      <nav aria-label="보는 방법" className="-mr-3 flex">
        {TABS.map(tab => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              `flex min-h-12 items-center px-3 text-[15px] ${
                isActive ? 'font-bold underline decoration-4 underline-offset-8' : 'hover:underline hover:underline-offset-8'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
