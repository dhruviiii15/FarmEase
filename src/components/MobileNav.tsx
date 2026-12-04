import { Home, Tractor, Briefcase, User } from 'lucide-react';
import { Link, useNavigate } from '@/router';
import { useApp } from '@/context/AppContext';

const ITEMS = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'Tools', to: '/browse', icon: Tractor },
  { label: 'Jobs', to: '/tasks', icon: Briefcase },
];

export default function MobileNav() {
  const { route } = useNavigate();
  const { loggedIn, role } = useApp();
  const current = window.location.hash.slice(1) || '/';

  const accountItem = {
    label: loggedIn ? (role === 'owner' ? 'Owner' : 'Farmer') : 'Login',
    to: loggedIn ? (role === 'owner' ? '/owner-dashboard' : '/farmer-dashboard') : '/login',
    icon: User,
  };

  const all = [...ITEMS, accountItem];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-4">
        {all.map(({ label, to, icon: Icon }) => {
          const active = route.name !== 'home' ? current === to : to === '/';
          const isActive = to === '/' ? route.name === 'home' : current.startsWith(to);
          void active;
          return (
            <Link
              key={label}
              to={to}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-primary-700' : 'text-neutral-500'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
