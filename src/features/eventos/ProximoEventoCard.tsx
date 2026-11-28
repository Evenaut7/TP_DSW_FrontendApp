import { Link } from 'react-router-dom';
import { Calendar, Clock } from 'lucide-react';
import { getImageUrl } from '@/utils/api';
import eventoStock from '@/assets/images/eventoStock.jpg';
import type { ProximoEvento } from './useProximosEventos';

const formatDate = (date: Date) =>
  date.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const formatTime = (date: Date) =>
  date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export default function ProximoEventoCard({ evento }: { evento: ProximoEvento }) {
  const { titulo, horaDesde, horaHasta, tags, imagen, puntoDeInteresId } = evento;
  const endsAnotherDay = horaDesde.toDateString() !== horaHasta.toDateString();

  return (
    <Link
      to={`/pdi/${puntoDeInteresId}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md no-underline transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
    >
      <img
        src={imagen ? getImageUrl(imagen) : eventoStock}
        alt={titulo}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = eventoStock;
        }}
        className="w-full h-44 object-cover"
      />

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h2 className="text-lg font-bold leading-snug break-words text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors">
          {titulo}
        </h2>

        <div className="flex flex-wrap gap-2">
          {tags.length > 0 ? (
            tags.map((tag) => (
              <span key={tag.id} className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                #{tag.nombre}
              </span>
            ))
          ) : (
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              Sin tipo definido
            </span>
          )}
        </div>

        <div className="mt-auto space-y-1 text-sm text-slate-500 dark:text-slate-400">
          <p className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 flex-shrink-0" />
            <span>
              {formatDate(horaDesde)}
              {endsAnotherDay && ` al ${formatDate(horaHasta)}`}
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 flex-shrink-0" />
            <span>
              {formatTime(horaDesde)} – {formatTime(horaHasta)} hs
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}
