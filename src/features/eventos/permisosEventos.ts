import type { Evento, PDI, User } from '@/types';

type Punto = Pick<PDI, 'privado' | 'usuario' | 'localidad'>;

const idDe = (relacion: number | { id?: number } | null | undefined) =>
  typeof relacion === 'object' ? relacion?.id : relacion;

// The backend applies these same rules; here they only decide which actions are offered.

/** The municipal creator of the point's locality, who runs its festivities. */
const esMunicipalDelLugar = (user: NonNullable<User>, punto: Punto) =>
  user.tipo === 'creador' &&
  user.tipoCreador === 'municipal' &&
  user.localidad?.id !== undefined &&
  user.localidad.id === idDe(punto.localidad);

/** Creators add events to public points and to their own ones; admins anywhere. */
export const puedeCrearEventos = (user: User, punto: Punto) =>
  !!user &&
  (user.tipo === 'admin' || (user.tipo === 'creador' && (!punto.privado || idDe(punto.usuario) === user.id)));

/** Festivities may use any point of the locality, public or private. */
export const puedeCrearFestividad = (user: User, punto: Punto) =>
  !!user && (user.tipo === 'admin' || esMunicipalDelLugar(user, punto));

/**
 * Festivities: an admin or the municipal creator of the locality. Other events: an admin and the
 * point's owner manage every one; on a public point, each creator manages the own ones.
 */
export const puedeGestionarEvento = (user: User, punto: Punto, evento: Pick<Evento, 'creador' | 'tipo'>) => {
  if (!user) return false;
  if (evento.tipo === 'festividad') return puedeCrearFestividad(user, punto);
  return (
    user.tipo === 'admin' ||
    idDe(punto.usuario) === user.id ||
    (user.tipo === 'creador' && !punto.privado && idDe(evento.creador) === user.id)
  );
};
