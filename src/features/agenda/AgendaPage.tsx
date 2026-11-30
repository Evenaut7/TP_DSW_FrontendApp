import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CalendarPlus,
  MapPin,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import EventCard from '@/features/eventos/EventCard';
import { eventoTerminado } from '@/features/eventos/eventoTerminado';
import { enSuProximaFecha } from '@/features/eventos/ocurrencia';
import { enlaceGoogleCalendar } from '@/features/agenda/googleCalendar';
import PantallaDeCarga from '@/components/ui/PantallaDeCarga';
import PantallaDeError from '@/components/ui/PantallaDeError';
import RedirectScreen from '@/components/layout/RedirectScreen';
import { useUser } from '@/features/user';
import {
  getAgendaUsuario,
  removeEventoFromAgenda,
  useApiGet,
} from '@/utils/api';
import { showSuccess, showValidationError } from '@/utils/notifications';
import type { Evento, PDI } from '@/types';

// ==================== HELPERS ====================

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function agruparPorMes(eventos: Evento[]): Map<string, Evento[]> {
  const mapa = new Map<string, Evento[]>();
  for (const evento of eventos) {
    if (!evento.horaDesde) continue;
    const fecha = new Date(evento.horaDesde);
    const clave = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
    if (!mapa.has(clave)) mapa.set(clave, []);
    mapa.get(clave)!.push(evento);
  }
  for (const [, lista] of mapa) {
    lista.sort(
      (a, b) =>
        new Date(a.horaDesde).getTime() - new Date(b.horaDesde).getTime(),
    );
  }
  return mapa;
}

function claveLabel(clave: string): string {
  const [anio, mes] = clave.split('-').map(Number);
  return `${MESES[mes - 1]} ${anio}`;
}

// ==================== COMPONENTE ====================

export default function AgendaPage() {
  const navigate = useNavigate();
  const { user, loading: loadingUser } = useUser();

  const [eventos, setEventos] = useState<Evento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // índice dentro de `claves` — navegamos por índice, no por string
  const [indiceMes, setIndiceMes] = useState(0);
  const [quitando, setQuitando] = useState<number | null>(null);
  // Read once per visit so that rendering stays pure.
  const [ahora] = useState(() => Date.now());
  // The agenda only brings the point id: its address comes from the points list.
  const { data: puntos } = useApiGet<PDI[]>('/api/puntosDeInteres');

  const fetchAgenda = useCallback(async () => {
    setLoading(true);
    const res = await getAgendaUsuario();
    if (res.success) {
      setEventos((res.data as Evento[] | undefined) ?? []);
      setError(null);
    } else {
      setError(res.error || 'Error al cargar la agenda');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAgenda();
  }, [fetchAgenda]);

  const handleQuitarDeAgenda = async (eventoId: number) => {
    setQuitando(eventoId);
    try {
      const res = await removeEventoFromAgenda(eventoId);
      if (!res.success)
        throw new Error(res.error || 'Error al quitar el evento');
      setEventos((prev) => prev.filter((e) => e.id !== eventoId));
      showSuccess('Evento quitado de tu agenda');
    } catch (err) {
      showValidationError(
        err instanceof Error ? err.message : 'Error desconocido',
      );
    } finally {
      setQuitando(null);
    }
  };

  const idDelPunto = (evento: Evento) =>
    typeof evento.puntoDeInteres === 'number'
      ? evento.puntoDeInteres
      : evento.puntoDeInteres?.id;

  const handleVerPDI = (evento: Evento) => {
    const pdiId = idDelPunto(evento);
    if (pdiId) navigate(`/pdi/${pdiId}`);
  };

  // ==================== DATOS ====================

  // Finished events stay saved, but the agenda only shows what is still ahead.
  // A festivity is grouped by its next date.
  const proximos = eventos.filter((evento) => !eventoTerminado(evento, ahora)).map(enSuProximaFecha);
  const agrupados = agruparPorMes(proximos);

  // Solo los meses que tienen eventos, ordenados cronológicamente
  const claves = Array.from(agrupados.keys()).sort();

  // Cuando cambia la lista de claves, asegurarse de que el índice sea válido
  const indiceSeguro = Math.min(indiceMes, Math.max(0, claves.length - 1));
  const claveActiva = claves[indiceSeguro] ?? null;
  const eventosMesActivo = claveActiva
    ? (agrupados.get(claveActiva) ?? [])
    : [];

  const puedeIrAtras = indiceSeguro > 0;
  const puedeIrAdelante = indiceSeguro < claves.length - 1;

  // ==================== RENDER ====================

  if (loadingUser || loading) return <PantallaDeCarga mensaje="tu agenda" />;

  if (!user) {
    return <RedirectScreen message="Debes iniciar sesión para ver tu agenda" />;
  }

  // A failed request must not look like an empty agenda.
  if (error) return <PantallaDeError mensaje="Error al cargar tu agenda" error={error} />;

  if (proximos.length === 0) {
    return (
      <RedirectScreen
        title="Agenda vacía"
        message={
          eventos.length === 0
            ? '¡Todavía no tienes ningún evento en tu agenda!'
            : 'No tienes eventos próximos en tu agenda.'
        }
        buttonText="Explorar localidades"
      />
    );
  }

  return (
    <div className="page-background">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 pt-32 pb-20 space-y-6">
        {/* Header */}
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <CalendarDays className="w-7 h-7 text-primary" />
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Mi agenda
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 pl-10">
            {`${proximos.length} evento${proximos.length !== 1 ? 's' : ''} próximo${proximos.length !== 1 ? 's' : ''}`}
          </p>
        </div>

        {/* Navegador de meses */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          {/* Header del navegador */}
          <div className="bg-slate-100 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center justify-between gap-4">
            <button
              onClick={() => setIndiceMes((i) => i - 1)}
              disabled={!puedeIrAtras}
              className="p-2 rounded-full hover:bg-white dark:hover:bg-slate-600 text-slate-500 dark:text-slate-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center gap-1.5">
              <span className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-wide">
                {claveActiva ? claveLabel(claveActiva) : '—'}
              </span>
              {/* Dots — uno por cada mes con eventos */}
              {claves.length > 1 && (
                <div className="flex items-center gap-1">
                  {claves.map((clave, i) => (
                    <button
                      key={clave}
                      onClick={() => setIndiceMes(i)}
                      title={claveLabel(clave)}
                      className={`h-1.5 rounded-full transition-all duration-200 ${
                        i === indiceSeguro
                          ? 'bg-primary w-4'
                          : 'bg-slate-300 dark:bg-slate-600 w-1.5 hover:bg-primary/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setIndiceMes((i) => i + 1)}
              disabled={!puedeIrAdelante}
              className="p-2 rounded-full hover:bg-white dark:hover:bg-slate-600 text-slate-500 dark:text-slate-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Contador eventos del mes */}
          <div className="px-5 py-2.5">
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {eventosMesActivo.length} evento
              {eventosMesActivo.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Lista de eventos */}
        <div className="space-y-4">
          {eventosMesActivo.map((evento) => (
            <EventCard key={evento.id} evento={evento}>
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-600 w-full">
                {evento.puntoDeInteres && (
                  <button
                    onClick={() => handleVerPDI(evento)}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 text-xs font-semibold hover:border-primary hover:text-primary dark:hover:text-primary transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Ver lugar
                  </button>
                )}
                <a
                  href={enlaceGoogleCalendar(
                    evento,
                    puntos?.find((pdi) => pdi.id === idDelPunto(evento)),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 text-xs font-semibold hover:border-primary hover:text-primary dark:hover:text-primary transition-colors"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Agregar a Google Calendar
                </a>
                <button
                  onClick={() => handleQuitarDeAgenda(evento.id!)}
                  disabled={quitando === evento.id}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 text-xs font-semibold hover:border-red-300 hover:text-red-500 dark:hover:text-red-400 transition-colors disabled:opacity-50 sm:ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {quitando === evento.id
                    ? 'Quitando...'
                    : 'Quitar de agenda'}
                </button>
              </div>
            </EventCard>
          ))}
        </div>
      </div>

    </div>
  );
}
