import type { Evento } from '@/types';

/**
 * An event is over once its current or next end is no longer ahead of `ahora`; from then on it
 * is history. A festivity comes back every year, so the backend always gives it a next date.
 */
export const eventoTerminado = (evento: Pick<Evento, 'horaHasta' | 'proxima'>, ahora: number) =>
  !(new Date(evento.proxima?.hasta ?? evento.horaHasta).getTime() > ahora);
