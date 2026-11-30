import type { Evento } from '@/types';

export const esFestividad = (evento: Pick<Evento, 'tipo'>) => evento.tipo === 'festividad';

/**
 * The event with the dates of its current or next time, for showing it. Edit the original:
 * its dates are those of the first time.
 */
export const enSuProximaFecha = (evento: Evento): Evento =>
  evento.proxima ? { ...evento, horaDesde: evento.proxima.desde, horaHasta: evento.proxima.hasta } : evento;
