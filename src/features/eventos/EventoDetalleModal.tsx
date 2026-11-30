import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Calendar, CalendarCheck, CalendarPlus, Clock, Loader2, MapPin, Repeat, X } from 'lucide-react';
import { useAuthPrompt } from '@/features/auth';
import { formatoEvento } from './formatoEvento';
import { useAgendaEvento } from './useAgendaEvento';
import type { ProximoEvento } from './useProximosEventos';

interface EventoDetalleModalProps {
  evento: ProximoEvento;
  onClose: () => void;
}

export default function EventoDetalleModal({ evento, onClose }: EventoDetalleModalProps) {
  const navigate = useNavigate();
  const { logged, agendado, saving, toggle } = useAgendaEvento(evento.id);
  const { fecha, horario } = formatoEvento(evento);
  const { openLogin, isOpen: signingIn } = useAuthPrompt();

  // The page behind cannot be reached with the keyboard while the dialog is open.
  useEffect(() => {
    const root = document.getElementById('root');
    if (root) root.inert = true;
    return () => {
      if (root) root.inert = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Escape belongs to the sign-in dialog while it is on top.
      if (e.key === 'Escape' && !signingIn) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, signingIn]);

  const busy = saving || (logged && agendado === null);

  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="evento-detalle-title"
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="evento-detalle-title" className="text-xl font-bold break-words text-slate-900 dark:text-white">
            {evento.titulo}
          </h2>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {evento.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {evento.tags.map((tag) => (
              <span key={tag.id} className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                #{tag.nombre}
              </span>
            ))}
          </div>
        )}

        <div className="space-y-1 text-sm text-slate-500 dark:text-slate-400">
          <p className="flex items-center gap-2">
            <Calendar className="w-4 h-4 shrink-0" />
            {fecha}
          </p>
          {evento.repeticion && (
            <p className="flex items-center gap-2">
              <Repeat className="w-4 h-4 shrink-0" />
              {evento.repeticion}
              {evento.feriados && ` · ${evento.feriados}`}
            </p>
          )}
          <p className="flex items-center gap-2">
            <Clock className="w-4 h-4 shrink-0" />
            {horario}
          </p>
          {evento.lugar && (
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0" />
              {evento.lugar}
            </p>
          )}
        </div>

        <p className="text-sm whitespace-pre-line break-words text-slate-700 dark:text-slate-200">
          {evento.descripcion}
        </p>

        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(`/pdi/${evento.puntoDeInteresId}`)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <MapPin className="w-4 h-4" />
            Ver lugar
          </button>
          <button
            type="button"
            onClick={logged ? toggle : openLogin}
            disabled={busy}
            aria-pressed={agendado === true}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              agendado ? 'bg-green-600 hover:bg-green-700' : 'bg-primary hover:bg-primary/90'
            }`}
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : agendado ? (
              <CalendarCheck className="w-4 h-4" />
            ) : (
              <CalendarPlus className="w-4 h-4" />
            )}
            {agendado ? 'Quitar de mi agenda' : 'Agendar'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
