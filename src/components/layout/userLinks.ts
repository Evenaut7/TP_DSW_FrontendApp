import { Notebook, Sparkles, Star, type LucideIcon } from 'lucide-react';
import type { User } from '@/types';

interface UserLink {
  to: string;
  label: string;
  icon: LucideIcon;
}

/** Personal sections shown inside the account menu, on the desktop navbar and the mobile sidebar. */
export function userLinks(user: NonNullable<User>): UserLink[] {
  const links: UserLink[] = [
    { to: '/favoritos', label: 'Favoritos', icon: Star },
    { to: '/agenda', label: 'Agenda', icon: Notebook },
  ];
  if (user.tipo === 'creador') links.push({ to: '/creator', label: 'Mi Panel Creador', icon: Sparkles });
  return links;
}
