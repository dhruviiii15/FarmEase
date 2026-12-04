import { useEffect, useRef, useState } from 'react';
import {
  Menu,
  X,
  Leaf,
  LayoutDashboard,
  LogIn,
  UserPlus,
  Bell,
  Tractor,
  ClipboardList,
  CheckCheck,
  User,
  ArrowLeftRight,
} from 'lucide-react';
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const {
    authLoading,
    loggedIn,
    role,
    user,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    switchPrimaryRole,
  } = useApp();
  const { navigate, route } = useNavigate();

  const dashboard = role === 'owner' ? '/owner-dashboard' : '/farmer-dashboard';
  const hasOwnerRole = user.roles.includes('owner');

  const handleSwitchRole = async () => {
    if (!loggedIn || !hasOwnerRole || switchingRole) return;
    const nextRole = role === 'owner' ? 'farmer' : 'owner';
    setSwitchingRole(true);
    try {
      await switchPrimaryRole(nextRole);
      navigate(nextRole === 'owner' ? '/owner-dashboard' : '/farmer-dashboard');
    } catch {
      // Fall back to direct route navigation even if profile switch fails transiently
      navigate(nextRole === 'owner' ? '/owner-dashboard' : '/farmer-dashboard');
    } finally {
      setSwitchingRole(false);
    }
  };

  useEffect(() => {
    if (!notifOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen]);

  const isActive = (to: string) => {
    switch (to) {
      case '/':
        return route.name === 'home';
      case '/browse':
        return route.name === 'browse' || route.name === 'equipment-detail';
      case '/tasks':
        return route.name === 'tasks';
      case '/about':
        return route.name === 'about';
      default:
        return false;
    }
  };

  const linkClasses = (to: string) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors lg:px-4 ${
      isActive(to)
        ? 'bg-primary-50 text-primary-800 font-semibold'
        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <nav className="container-page flex h-16 items-center justify-between gap-2 lg:gap-4" aria-label="Main navigation">
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={linkClasses(l.to)}>
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex lg:gap-3">
          {authLoading ? (
            <div className="h-9 w-40 animate-pulse rounded-lg bg-neutral-100" aria-hidden="true" />
          ) : loggedIn ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative rounded-full p-2.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                  aria-label={`Notifications${unreadNotificationsCount ? ` (${unreadNotificationsCount} unread)` : ''}`}
                  aria-expanded={notifOpen}
                >
                  <Bell size={20} />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="animate-fade-up absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-lifted sm:w-96">
                    <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
                      <p className="font-semibold text-neutral-900">Notifications</p>
                      {unreadNotificationsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void markAllNotificationsRead()}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                        >
                          <CheckCheck size={14} />
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="px-5 py-8 text-center text-sm text-neutral-500">
                        You are all caught up.
                      </p>
                    ) : (
                      <ul className="max-h-80 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => void markNotificationRead(n.id)}
                              className={`flex w-full gap-3 border-b border-neutral-50 px-5 py-3.5 text-left transition-colors hover:bg-neutral-50 ${
                                !n.read ? 'bg-primary-50/50' : ''
                              }`}
                            >
                              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
                                {n.type === 'rental' ? (
                                  <Tractor size={15} />
                                ) : n.type === 'task' ? (
                                  <ClipboardList size={15} />
                                ) : (
                                  <Bell size={15} />
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm font-semibold text-neutral-900">{n.title}</p>
                                  {!n.read && (
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-primary-600" aria-label="Unread" />
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{n.body}</p>
                                <p className="mt-1 text-[11px] text-neutral-400">{n.time}</p>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              {hasOwnerRole && (
                <button
                  type="button"
                  disabled={switchingRole}
                  onClick={() => void handleSwitchRole()}
                  title={role === 'owner' ? 'Switch to Farmer Dashboard' : 'Switch to Owner Dashboard'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
                >
                  <ArrowLeftRight size={14} className="text-primary-700" />
                  {role === 'owner' ? 'Farmer View' : 'Owner View'}
                </button>
              )}
              <Link
                to="/profile"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  route.name === 'profile'
                    ? 'bg-primary-50 text-primary-800 font-semibold'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <User size={16} />
                Profile
              </Link>
              <button
                onClick={() => {
                  setNotifOpen(false);
                  navigate(dashboard);
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 ${
                  route.name === 'farmer-dashboard' || route.name === 'owner-dashboard'
                    ? 'bg-primary-800 ring-2 ring-primary-300'
                    : 'bg-primary-700 hover:bg-primary-800'
                }`}
              >
                <LayoutDashboard size={16} />
                Dashboard
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors lg:px-4 ${
                  route.name === 'login'
                    ? 'bg-primary-50 text-primary-900'
                    : 'text-primary-800 hover:bg-primary-50'
                }`}
              >
                <LogIn size={16} />
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-primary-700 px-3.5 py-2.5 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800 lg:px-4"
              >
                <UserPlus size={16} />
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          className="rounded-lg p-2 text-neutral-700 hover:bg-neutral-100 md:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {open && (
        <div className="animate-fade-in border-t border-neutral-200 bg-white md:hidden">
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
                <>
                  {hasOwnerRole && (
                    <button
                      type="button"
                      disabled={switchingRole}
                      onClick={() => {
                        setOpen(false);
                        void handleSwitchRole();
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 py-3 text-sm font-semibold text-neutral-700"
                    >
                      <ArrowLeftRight size={16} />
                      Switch to {role === 'owner' ? 'Farmer View' : 'Owner View'}
                    </button>
                  )}
                  <Link
                    to="/profile"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-700 px-4 py-3 text-sm font-semibold text-primary-800"
                  >
                    <User size={16} />
                    My Profile
                  </Link>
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
                </>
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
