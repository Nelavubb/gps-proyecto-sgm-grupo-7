import { Link } from 'react-router-dom';
import Icon from '../Icon';

interface TopbarProps {
  /** Abre el menú lateral en móvil. */
  onMenuClick: () => void;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-stone-200 bg-white px-4 md:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded p-2 text-stone-600 hover:bg-stone-100 md:hidden"
          aria-label="Abrir menú"
        >
          <Icon name="menu" className="h-6 w-6" />
        </button>
        <span className="font-bold tracking-tight text-emerald-800 md:hidden">
          SGM Ops
        </span>
      </div>

      <div className="flex items-center gap-1 text-stone-600">
        <button
          className="rounded p-2 transition-colors hover:bg-stone-100"
          aria-label="Notificaciones"
        >
          <Icon name="bell" className="h-5 w-5" />
        </button>
        <Link
          to="/configuracion"
          className="rounded p-2 transition-colors hover:bg-stone-100"
          aria-label="Cuenta"
        >
          <Icon name="user" className="h-5 w-5" />
        </Link>
      </div>
    </header>
  );
}
