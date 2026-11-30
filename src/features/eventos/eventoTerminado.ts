import type { Evento } from '@/types';

/** An event is over once its end date is no longer ahead of `ahora`; from then on it is history. */
export const eventoTerminado = (evento: Pick<Evento, 'horaHasta'>, ahora: number) =>
  !(new Date(evento.horaHasta).getTime() > ahora);
