import type { IconName } from '../components/Icon';
import type { UserRole } from '../types/auth';

export interface NavItem {
  /** Texto visible en el menú. */
  label: string;
  /** Ruta destino (react-router). */
  path: string;
  /** Ícono del menú (ver Icon.tsx). */
  icon: IconName;
  /** Roles que pueden ver este ítem. */
  roles: UserRole[];
}

const ALL_ROLES: UserRole[] = ['SUPERADMIN', 'ADMIN', 'TECNICO', 'USUARIO'];
const ADMINS: UserRole[] = ['SUPERADMIN', 'ADMIN'];

/**
 * Ítems principales del menú lateral.
 * Para agregar una sección nueva: añade un objeto aquí y su <Route> en App.tsx.
 */
export const MAIN_NAV: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: 'dashboard', roles: ALL_ROLES },
  { label: 'Tickets', path: '/tickets', icon: 'ticket', roles: ALL_ROLES },
  { label: 'Usuarios', path: '/usuarios', icon: 'users', roles: ADMINS },
  { label: 'Técnicos', path: '/technicians', icon: 'wrench', roles: ADMINS },
  { label: 'Reportes', path: '/reports', icon: 'chart', roles: ADMINS },
  { label: 'Administración', path: '/admin/config', icon: 'settings', roles: ADMINS },
];

/** Ítems fijados al pie del menú. */
export const FOOTER_NAV: NavItem[] = [
  { label: 'Configuración', path: '/configuracion', icon: 'settings', roles: ALL_ROLES },
];

/** Filtra una lista de ítems según el rol del usuario. */
export function navItemsForRole(
  items: NavItem[],
  role: UserRole | undefined,
): NavItem[] {
  if (!role) return [];
  return items.filter((item) => item.roles.includes(role));
}
