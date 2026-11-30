import type { Evento, PDI } from '@/types';

const GOOGLE_CALENDAR_URL = 'https://calendar.google.com/calendar/render';

// Google Calendar expects UTC timestamps such as 20261205T210000Z.
const toGoogleDate = (value: string) => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');

const address = (pdi: PDI) =>
  [pdi.nombre, `${pdi.calle} ${pdi.altura}`, pdi.localidad?.nombre, 'Argentina'].filter(Boolean).join(', ');

/**
 * Link that opens Google Calendar with the event already filled in; the user saves it there.
 * It needs no credentials, and later changes to the event do not reach the saved copy.
 */
export function enlaceGoogleCalendar(
  evento: Pick<Evento, 'titulo' | 'descripcion' | 'horaDesde' | 'horaHasta' | 'tipo'>,
  pdi?: PDI,
) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: evento.titulo,
    dates: `${toGoogleDate(evento.horaDesde)}/${toGoogleDate(evento.horaHasta)}`,
    details: evento.descripcion,
  });
  if (pdi) params.set('location', address(pdi));
  // A festivity is saved as a yearly event.
  if (evento.tipo === 'festividad') params.set('recur', 'RRULE:FREQ=YEARLY');
  return `${GOOGLE_CALENDAR_URL}?${params}`;
}
