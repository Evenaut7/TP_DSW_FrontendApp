import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Map,
  Settings,
  CircleUserRound,
  House,
  CalendarDays,
  ChevronUp,
  LogOut,
} from 'lucide-react';
import { useUser } from '@/features/user';
import { useAuthAdmin } from '@/features/auth';
import { ADMIN_LINKS } from './adminLinks';
import { userLinks } from './userLinks';
import UserAvatar from './UserAvatar';
import '@/styles/homepage.css';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAuth?: () => void;
}

export default function Sidebar({ isOpen, onClose, onOpenAuth }: SidebarProps) {
  const { user, logout } = useUser();
  const { isAdmin } = useAuthAdmin();
  const [accountOpen, setAccountOpen] = useState(false);

  const handleLinkClick = () => {
    onClose(); // Auto-close on link click
  };

  return (
    <>
      {/* Overlay */}
      <div
        className={`overlay ${isOpen ? 'overlay-visible' : 'overlay-hidden'}`}
        onClick={onClose}
      />

      {/* Sidebar */}
      <div className={`sidebar-container ${isOpen ? 'open' : ''}`}>
        {/* Header */}
        <div className="sidebar-header">
          <div className="logo-discover">
            <span className="logo-discover-text text-slate-900 dark:text-white">
              Discover
            </span>
          </div>
          <button
            onClick={onClose}
            className="icon-button"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5 text-slate-600 dark:text-slate-400" />
          </button>
        </div>

        {/* Navigation Links */}
        {/* The links take the remaining height and scroll, so the user section never covers them. */}
        <nav className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2">
          <Link to="/" onClick={handleLinkClick} className="sidebar-link">
            <House className="w-5 h-5" />
            <span className="font-semibold">Inicio</span>
          </Link>

          <Link to="/map" onClick={handleLinkClick} className="sidebar-link">
            <Map className="w-5 h-5" />
            <span className="font-semibold">Mapa</span>
          </Link>

          <Link to="/eventos" onClick={handleLinkClick} className="sidebar-link">
            <CalendarDays className="w-5 h-5" />
            <span className="font-semibold">Eventos</span>
          </Link>

          {/* Admin Section */}
          {user && isAdmin && (
            <>
              <div className="border-t border-slate-200 dark:border-slate-800 my-4" />
              <div className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Administración
              </div>
              {ADMIN_LINKS.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={handleLinkClick}
                  className="sidebar-link"
                >
                  <Settings className="w-5 h-5" />
                  <span className="font-semibold">{label}</span>
                </Link>
              ))}
            </>
          )}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          {user ? (
            <div className="space-y-2">
              {accountOpen && (
                <div id="sidebar-account" className="max-h-[45vh] overflow-y-auto space-y-1">
                  {userLinks(user).map(({ to, label, icon: Icon }) => (
                    <Link key={to} to={to} onClick={handleLinkClick} className="sidebar-link">
                      <Icon className="w-5 h-5" />
                      <span className="font-semibold">{label}</span>
                    </Link>
                  ))}
                  <Link to="/perfil" onClick={handleLinkClick} className="sidebar-link">
                    <CircleUserRound className="w-5 h-5" />
                    <span className="font-semibold">Perfil</span>
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      handleLinkClick();
                    }}
                    className="sidebar-link w-full bg-transparent border-0 text-left"
                  >
                    <LogOut className="w-5 h-5" />
                    <span className="font-semibold">Cerrar sesión</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-controls="sidebar-account"
                className="flex w-full items-center gap-3 px-2 py-2 rounded-lg bg-transparent border-0 text-left text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <UserAvatar name={user.nombre ?? user.gmail} />
                <span className="flex-1 min-w-0 truncate font-semibold text-sm">{user.nombre ?? user.gmail}</span>
                <ChevronUp className={`w-4 h-4 shrink-0 transition-transform ${accountOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                if (onOpenAuth) {
                  onOpenAuth();
                  handleLinkClick();
                }
              }}
              className="loginButton w-full flex items-center justify-center gap-3"
            >
              <CircleUserRound className="w-5 h-5" />
              <span>Iniciar sesión</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
