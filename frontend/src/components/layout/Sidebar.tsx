import { Link, NavLink } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useLogout } from '../../hooks/useLogout';
import {
  MAIN_NAV,
  FOOTER_NAV,
  navItemsForRole,
  type NavItem,
} from '../../config/navigation';
import Icon from '../Icon';

interface SidebarProps {
  /** Controla la visibilidad del drawer en móvil. */
  mobileOpen: boolean;
  /** Cierra el drawer (móvil). */
  onClose: () => void;
}

const linkBase =
  'flex items-center gap-3 rounded px-3 py-2 text-sm font-medium transition-colors';

function navLinkClass({ isActive }: { isActive: boolean }) {
  return isActive
    ? `${linkBase} border-l-2 border-emerald-300 bg-emerald-800/60 pl-2.5 font-semibold text-white`
    : `${linkBase} border-l-2 border-transparent text-emerald-100/60 hover:bg-emerald-900 hover:text-white`;
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();

  const mainItems = navItemsForRole(MAIN_NAV, user?.role);
  const footerItems = navItemsForRole(FOOTER_NAV, user?.role);

  const renderLink = (item: NavItem) => (
    <NavLink
      key={item.path}
      to={item.path}
      onClick={onClose}
      className={navLinkClass}
    >
      <Icon name={item.icon} className="h-5 w-5 shrink-0" />
      {item.label}
    </NavLink>
  );

  return (
    <>
      {/* Backdrop (solo móvil) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-emerald-950 text-white transition-transform duration-200 md:static md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Marca */}
        <div className="flex items-center justify-between border-b border-emerald-800/50 px-5 py-4">
          <Link
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-2 rounded text-emerald-300 outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <Icon name="factory" className="h-7 w-7" />
            <div>
              <p className="text-lg font-bold leading-none tracking-tight">SGM</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-emerald-100/50">
                Sistema de Gestion de Mantenimiento Integral
              </p>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="rounded p-1 text-emerald-100/70 hover:bg-emerald-900 hover:text-white md:hidden"
            aria-label="Cerrar menú"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        {/* Navegación principal */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {mainItems.map(renderLink)}
        </nav>

        {/* Footer: navegación secundaria + usuario */}
        <div className="border-t border-emerald-800/50 px-3 py-4">
          {footerItems.length > 0 && (
            <div className="mb-3 space-y-1">{footerItems.map(renderLink)}</div>
          )}

          {user && (
            <div className="min-w-0 rounded px-3 py-2">
              <p className="truncate text-sm font-semibold text-white">
                {user.nombre} {user.apellido}
              </p>
              <p className="truncate font-mono text-[10px] uppercase tracking-wider text-emerald-100/50">
                {user.role}
              </p>
            </div>
          )}

          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="mt-1 flex w-full items-center gap-3 rounded px-3 py-2 text-sm font-medium text-emerald-100/60 transition-colors hover:bg-emerald-900 hover:text-white disabled:opacity-60"
          >
            <Icon name="logout" className="h-5 w-5 shrink-0" />
            {logout.isPending ? 'Cerrando...' : 'Cerrar sesión'}
          </button>
        </div>
      </aside>
    </>
  );
}
