import type { Evento, PDI, User } from '@/types';

type Punto = Pick<PDI, 'privado' | 'usuario'>;

const idDe = (relacion: number | { id: number } | null | undefined) =>
  typeof relacion === 'object' ? relacion?.id : relacion;

// The backend applies these same rules; here they only decide which actions are offered.

/** Creators add events to public points and to their own ones; admins anywhere. */
export const puedeCrearEventos = (user: User, punto: Punto) =>
  !!user &&
  (user.tipo === 'admin' || (user.tipo === 'creador' && (!punto.privado || idDe(punto.usuario) === user.id)));

/** An admin and the point's owner manage every event; on a public point, each creator manages the own ones. */
export const puedeGestionarEvento = (user: User, punto: Punto, evento: Pick<Evento, 'creador'>) =>
  !!user &&
  (user.tipo === 'admin' ||
    idDe(punto.usuario) === user.id ||
    (user.tipo === 'creador' && !punto.privado && idDe(evento.creador) === user.id));
