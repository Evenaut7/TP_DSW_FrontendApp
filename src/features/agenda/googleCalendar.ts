import type { Evento, PDI } from '@/types';

const GOOGLE_CALENDAR_URL = 'https://calendar.google.com/calendar/render';

// Google Calendar expects UTC timestamps such as 20261205T210000Z.
const toGoogleDate = (value: string) => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');

const address = (pdi: PDI) =>
  [pdi.nombre, `${pdi.calle} ${pdi.altura}`, pdi.localidad?.nombre, 'Argentina'].filter(Boolean).join(', ');

const DIAS_RRULE = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** Festivities are saved as yearly events and periodic ones as weekly; others do not repeat. */
function reglaDeRepeticion({ tipo, dias, repiteHasta }: Pick<Evento, 'tipo' | 'dias' | 'repiteHasta'>) {
  if (tipo === 'festividad') return 'RRULE:FREQ=YEARLY';
  if (tipo !== 'periodico' || !dias?.length) return null;
  const porDia = dias.map((dia) => DIAS_RRULE[dia - 1]).join(',');
  const hasta = repiteHasta ? `;UNTIL=${toGoogleDate(`${repiteHasta}T23:59:59-03:00`)}` : '';
  return `RRULE:FREQ=WEEKLY;BYDAY=${porDia}${hasta}`;
}

/**
 * Link that opens Google Calendar with the event already filled in; the user saves it there.
 * It needs no credentials, and later changes to the event do not reach the saved copy.
 */
export function enlaceGoogleCalendar(
  evento: Pick<Evento, 'titulo' | 'descripcion' | 'horaDesde' | 'horaHasta' | 'tipo' | 'dias' | 'repiteHasta'>,
  pdi?: PDI,
) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: evento.titulo,
    dates: `${toGoogleDate(evento.horaDesde)}/${toGoogleDate(evento.horaHasta)}`,
    details: evento.descripcion,
  });
  if (pdi) params.set('location', address(pdi));
  const regla = reglaDeRepeticion(evento);
  if (regla) {
    params.set('recur', regla);
    // The weekdays of the rule are those of the Argentine calendar.
    params.set('ctz', 'America/Argentina/Buenos_Aires');
  }
  return `${GOOGLE_CALENDAR_URL}?${params}`;
}
