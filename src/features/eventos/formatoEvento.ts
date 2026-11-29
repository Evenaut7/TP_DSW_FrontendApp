import type { ProximoEvento } from './useProximosEventos';

const formatDate = (date: Date) =>
  date.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const formatTime = (date: Date) =>
  date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Date (with the end date when it differs) and time range, as shown on the card and the detail. */
export function formatoEvento({ horaDesde, horaHasta }: ProximoEvento) {
  const endsAnotherDay = horaDesde.toDateString() !== horaHasta.toDateString();
  return {
    fecha: endsAnotherDay ? `${formatDate(horaDesde)} al ${formatDate(horaHasta)}` : formatDate(horaDesde),
    horario: `${formatTime(horaDesde)} – ${formatTime(horaHasta)} hs`,
  };
}
