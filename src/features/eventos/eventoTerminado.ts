import type { Evento } from '@/types';

/**
 * An event is over once its current or next end is no longer ahead of `ahora`; from then on it
 * is history. The backend computes the next date of repeating events and sends null for none.
 */
export const eventoTerminado = (evento: Pick<Evento, 'horaHasta' | 'proxima'>, ahora: number) =>
  evento.proxima === null || !(new Date(evento.proxima?.hasta ?? evento.horaHasta).getTime() > ahora);
