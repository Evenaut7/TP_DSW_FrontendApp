import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/context/useTheme';

interface Props {
  /** Tailwind size classes for the icon. */
  iconClassName?: string;
}

/** Navbar button that switches between light and dark mode. Shows the icon of the *current* theme. */
export default function ThemeToggle({ iconClassName = 'w-6 h-6' }: Props) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="navLogo p-1 rounded-full bg-transparent border-0 cursor-pointer"
      aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
    >
      {isDark ? <Moon className={iconClassName} /> : <Sun className={iconClassName} />}
    </button>
  );
}
