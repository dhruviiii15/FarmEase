import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'browse' }
  | { name: 'tasks' }
  | { name: 'about' }
  | { name: 'login' }
  | { name: 'register' }
  | { name: 'forgot-password' }
  | { name: 'farmer-dashboard' }
  | { name: 'owner-dashboard' }
  | { name: 'equipment-detail'; id: string };

interface RouterState {
  route: Route;
  navigate: (path: string) => void;
}

const RouterContext = createContext<RouterState | null>(null);

function parse(path: string): Route {
  if (path.startsWith('/equipment/')) return { name: 'equipment-detail', id: path.slice('/equipment/'.length) };
  switch (path) {
    case '/browse':
      return { name: 'browse' };
    case '/tasks':
      return { name: 'tasks' };
    case '/about':
      return { name: 'about' };
    case '/login':
      return { name: 'login' };
    case '/register':
      return { name: 'register' };
    case '/forgot-password':
      return { name: 'forgot-password' };
    case '/farmer-dashboard':
      return { name: 'farmer-dashboard' };
    case '/owner-dashboard':
      return { name: 'owner-dashboard' };
    default:
      return { name: 'home' };
  }
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash.slice(1) || '/'));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parse(window.location.hash.slice(1) || '/'));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const value = useMemo<RouterState>(
    () => ({
      route,
      navigate: (path: string) => {
        if (window.location.hash.slice(1) === path) return;
        window.location.hash = path;
      },
    }),
    [route]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useNavigate() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useNavigate must be used within RouterProvider');
  return ctx;
}

export function Link({ to, className, children, onClick }: { to: string; className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
        window.location.hash = to;
      }}
    >
      {children}
    </a>
  );
}
