import type { Evento } from '@/types';

/** Weekdays in the order of the backend: 1 is Monday. */
export const DIAS_SEMANA = [
  { valor: 1, corto: 'Lun', plural: 'lunes' },
  { valor: 2, corto: 'Mar', plural: 'martes' },
  { valor: 3, corto: 'Mié', plural: 'miércoles' },
  { valor: 4, corto: 'Jue', plural: 'jueves' },
  { valor: 5, corto: 'Vie', plural: 'viernes' },
  { valor: 6, corto: 'Sáb', plural: 'sábados' },
  { valor: 7, corto: 'Dom', plural: 'domingos' },
];

/** `YYYY-MM-DD` as `DD/MM/YYYY`, without going through a time zone. */
const fechaCorta = (fecha: string) => fecha.split('-').reverse().join('/');

/** How an event repeats, for its card; null for a non periodic one. */
export function etiquetaRepeticion(evento: Pick<Evento, 'tipo' | 'dias' | 'repiteHasta'>): string | null {
  if (evento.tipo === 'festividad') return 'Festividad anual';
  if (evento.tipo !== 'periodico') return null;

  const nombres = DIAS_SEMANA.filter((dia) => evento.dias?.includes(dia.valor)).map((dia) => dia.plural);
  const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0];
  const hasta = evento.repiteHasta ? ` hasta el ${fechaCorta(evento.repiteHasta)}` : '';
  return `Todos los ${lista}${hasta}`;
}

/** The holiday note of a periodic event; null when it does not apply. */
export const etiquetaFeriados = (evento: Pick<Evento, 'tipo' | 'abreFeriado'>) =>
  evento.tipo !== 'periodico' || evento.abreFeriado == null
    ? null
    : evento.abreFeriado
      ? 'Abre los feriados'
      : 'No abre los feriados';

/**
 * The event with the dates of its current or next time, for showing it. Edit the original:
 * its dates are those of the first time.
 */
export const enSuProximaFecha = (evento: Evento): Evento =>
  evento.proxima ? { ...evento, horaDesde: evento.proxima.desde, horaHasta: evento.proxima.hasta } : evento;
