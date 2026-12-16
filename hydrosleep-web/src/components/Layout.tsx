import { BarChart3, Droplets, Home, LogOut, Moon, Sun, UserRound } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition ${
    isActive ? 'text-sky-400' : 'text-muted hover:text-fg'
  }`;

export default function Layout() {
  const { logout } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/80 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <div className="flex items-center gap-2 font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-b from-sky-400 to-indigo-500 text-white">
              <Droplets size={18} aria-hidden />
            </span>
            HydroSleep
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
              className="rounded-xl p-2.5 text-muted transition hover:bg-surface2 hover:text-fg"
            >
              {theme === 'dark' ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
            </button>
            <NavLink
              to="/profile"
              aria-label="Perfil e metas"
              className={({ isActive }) =>
                `rounded-xl p-2.5 transition hover:bg-surface2 hover:text-fg ${
                  isActive ? 'text-sky-400' : 'text-muted'
                }`
              }
            >
              <UserRound size={20} aria-hidden />
            </NavLink>
            <button
              type="button"
              onClick={logout}
              aria-label="Sair"
              className="rounded-xl p-2.5 text-muted transition hover:bg-surface2 hover:text-fg"
            >
              <LogOut size={20} aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5">
        <Outlet />
      </main>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-2">
          <NavLink to="/" end className={navClass}>
            <Home size={22} aria-hidden />
            Início
          </NavLink>
          <NavLink to="/reports" className={navClass}>
            <BarChart3 size={22} aria-hidden />
            Relatórios
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
