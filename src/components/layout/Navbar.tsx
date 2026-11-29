import { Link } from 'react-router-dom';
import '@/styles/Navbar.css';
import { useState, useEffect, useRef } from 'react';
import { useUser } from '@/features/user';
import { useAuthAdmin, useAuthPrompt } from '@/features/auth';
import { ADMIN_LINKS } from './adminLinks';
import { userLinks } from './userLinks';
import UserAvatar from './UserAvatar';
import Sidebar from '@/components/layout/Sidebar';
import ThemeToggle from '@/components/layout/ThemeToggle';
import {
  Map,
  CircleUserRound,
  LogOut,
  Settings,
  Menu,
  ChevronDown,
  CalendarDays,
} from 'lucide-react';

// ── Dropdown genérico ─────────────────────────────────────────────────────────
function NavDropdown({
  label,
  icon,
  ariaLabel,
  children,
}: {
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** Accessible name when the label is not text. */
  ariaLabel?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Cerrar al hacer click fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={ariaLabel}
        aria-expanded={open}
        className="navLetters flex items-center gap-1 bg-transparent border-0 cursor-pointer p-0"
      >
        {label}
        {icon}
        <ChevronDown
          className={`w-3 h-3 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          // Choosing an option closes the menu, even when it leads to the current page.
          onClick={() => setOpen(false)}
          className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700 p-1.5 z-50">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Item de dropdown ──────────────────────────────────────────────────────────
function DropdownLink({
  to,
  children,
  onClick,
}: {
  to?: string;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  const cls =
    'flex items-center w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors no-underline leading-tight';
  if (to)
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    );
  return (
    <button className={cls} onClick={onClick}>
      {children}
    </button>
  );
}

// ── Navbar ────────────────────────────────────────────────────────────────────
const Navbar = () => {
  const [width, setWidth] = useState(window.innerWidth);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useUser();
  const { openLogin } = useAuthPrompt();
  const { isAdmin } = useAuthAdmin();

  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <>
      {width > 950 ? (
        /* Desktop */
        <nav className="navbar fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-[1100px]">
          <div className="px-4 flex items-center gap-2">
            <ThemeToggle iconClassName="w-6 h-6" />
            <Link to="/" className="no-underline navLogo">
              <span className="navLogo-text">Discover</span>
            </Link>
          </div>

          {user ? (
            <div className="navRight gap-3">
              <Link className="fw-semibold navLetters" to="/map">
                Mapa <Map />
              </Link>
              <Link className="fw-semibold navLetters" to="/eventos">
                Eventos <CalendarDays />
              </Link>
              {isAdmin && (
                <NavDropdown
                  label="Gestión"
                  icon={<Settings className="w-4 h-4" />}
                >
                  {ADMIN_LINKS.map(({ to, label }) => (
                    <DropdownLink key={to} to={to}>
                      {label}
                    </DropdownLink>
                  ))}
                </NavDropdown>
              )}

              <NavDropdown
                label={<UserAvatar name={user.nombre ?? user.gmail} />}
                ariaLabel={`Menú de ${user.nombre ?? user.gmail ?? 'usuario'}`}
              >
                <p className="px-4 py-2 mb-1 text-sm font-bold break-words text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-700">
                  {user.nombre ?? user.gmail}
                </p>
                {userLinks(user).map(({ to, label, icon: Icon }) => (
                  <DropdownLink key={to} to={to}>
                    <Icon className="w-4 h-4 mr-2 shrink-0" />
                    {label}
                  </DropdownLink>
                ))}
                <DropdownLink to="/perfil">
                  <CircleUserRound className="w-4 h-4 mr-2 shrink-0" />
                  Perfil
                </DropdownLink>
                <DropdownLink
                  onClick={async () => {
                    await logout();
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2 shrink-0" />
                  Cerrar sesión
                </DropdownLink>
              </NavDropdown>
            </div>
          ) : (
            <div className="navRight gap-3">
              <Link className="fw-semibold navLetters" to="/map">
                Mapa <Map />
              </Link>
              <Link className="fw-semibold navLetters" to="/eventos">
                Eventos <CalendarDays />
              </Link>
              <div className="px-4">
                <button
                  onClick={openLogin}
                  className="loginButton"
                >
                  Iniciar sesión
                </button>
              </div>
            </div>
          )}
        </nav>
      ) : (
        /* Mobile */
        <nav className="navbar fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-[500px]">
          <div className="flex items-center justify-between w-full">
            <button
              onClick={() => setSidebarOpen(true)}
              className="navLogo p-2 bg-transparent border-0 cursor-pointer"
              aria-label="Abrir menú"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
              <ThemeToggle iconClassName="w-5 h-5" />
              <Link to="/" className="no-underline navLogo">
                <span className="navLogo-text">Discover</span>
              </Link>
            </div>
            <div className="w-10" />
          </div>
        </nav>
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenAuth={openLogin}
      />
    </>
  );
};

export default Navbar;
