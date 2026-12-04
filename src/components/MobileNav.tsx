import { Home, Tractor, Briefcase, User } from 'lucide-react';
import { Link, useNavigate } from '@/router';
import { useApp } from '@/context/AppContext';

export default function MobileNav() {
  const { route } = useNavigate();
  const { loggedIn, role } = useApp();

  const items = [
    {
      label: 'Home',
      to: '/',
      icon: Home,
      isActive: route.name === 'home',
    },
    {
      label: 'Tools',
      to: '/browse',
      icon: Tractor,
      isActive: route.name === 'browse' || route.name === 'equipment-detail',
    },
    {
      label: 'Jobs',
      to: '/tasks',
      icon: Briefcase,
      isActive: route.name === 'tasks',
    },
    {
      label: loggedIn ? (role === 'owner' ? 'Owner' : 'Farmer') : 'Login',
      to: loggedIn ? (role === 'owner' ? '/owner-dashboard' : '/farmer-dashboard') : '/login',
      icon: User,
      isActive:
        route.name === 'farmer-dashboard' ||
        route.name === 'owner-dashboard' ||
        route.name === 'profile' ||
        route.name === 'login' ||
        route.name === 'register' ||
        route.name === 'forgot-password',
    },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-4">
        {items.map(({ label, to, icon: Icon, isActive }) => (
          <Link
            key={label}
            to={to}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
              isActive ? 'text-primary-700 font-semibold' : 'text-neutral-500'
            }`}
          >
            <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
