import { useState } from 'react';
import { Menu, X, Leaf, LayoutDashboard, LogIn, UserPlus, Bell } from 'lucide-react';
import { Link, useNavigate } from '@/router';
import { useApp } from '@/context/AppContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Browse Tools', to: '/browse' },
  { label: 'Find Work', to: '/tasks' },
  { label: 'About Us', to: '/about' },
];

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2" aria-label="FarmEase home">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          light ? 'bg-white/15 text-white' : 'bg-primary-700 text-white'
        }`}
      >
        <Leaf size={20} strokeWidth={2.2} />
      </span>
      <span className={`font-display text-xl font-semibold ${light ? 'text-white' : 'text-primary-900'}`}>
        Farm<span className={light ? 'text-secondary-200' : 'text-secondary-500'}>Ease</span>
      </span>
    </Link>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { loggedIn, role } = useApp();
  const { navigate, route } = useNavigate();

  const dashboard = role === 'owner' ? '/owner-dashboard' : '/farmer-dashboard';

  const isActive = (to: string) =>
    to === '/' ? route.name === 'home' : window.location.hash.slice(1) === to;

  const linkClasses = (to: string) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
      isActive(to) ? 'bg-primary-50 text-primary-800' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <nav className="container-page flex h-16 items-center justify-between gap-4" aria-label="Main navigation">
        <Logo />

        <div className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={linkClasses(l.to)}>
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          {loggedIn ? (
            <>
              <button
                className="relative rounded-full p-2.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                aria-label="View notifications"
              >
                <Bell size={20} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
              </button>
              <button
                onClick={() => navigate(dashboard)}
                className="inline-flex items-center gap-2 rounded-lg bg-primary-700 px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800"
              >
                <LayoutDashboard size={16} />
                Dashboard
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-50"
              >
                <LogIn size={16} />
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-primary-700 px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800"
              >
                <UserPlus size={16} />
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          className="rounded-lg p-2 text-neutral-700 hover:bg-neutral-100 lg:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {open && (
        <div className="animate-fade-in border-t border-neutral-200 bg-white lg:hidden">
          <div className="container-page flex flex-col gap-1 py-4">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-4 py-3 text-sm font-medium ${linkClasses(l.to)}`}
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-neutral-200 pt-4">
              {loggedIn ? (
                <button
                  onClick={() => {
                    setOpen(false);
                    navigate(dashboard);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 py-3 text-sm font-semibold text-white"
                >
                  <LayoutDashboard size={16} />
                  Go to Dashboard
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-700 px-4 py-3 text-sm font-semibold text-primary-800"
                  >
                    <LogIn size={16} />
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 py-3 text-sm font-semibold text-white"
                  >
                    <UserPlus size={16} />
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
