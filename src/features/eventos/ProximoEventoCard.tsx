import { Calendar, Clock } from 'lucide-react';
import { getImageUrl } from '@/utils/api';
import eventoStock from '@/assets/images/eventoStock.jpg';
import { formatoEvento } from './formatoEvento';
import type { ProximoEvento } from './useProximosEventos';

interface ProximoEventoCardProps {
  evento: ProximoEvento;
  onSelect: () => void;
}

export default function ProximoEventoCard({ evento, onSelect }: ProximoEventoCardProps) {
  const { titulo, tags, imagen } = evento;
  const { fecha, horario } = formatoEvento(evento);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-haspopup="dialog"
      className="group flex flex-col overflow-hidden text-left rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md no-underline transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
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
          {evento.repeticion && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-semibold">
              {evento.repeticion}
            </span>
          )}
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
            <span>{fecha}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 flex-shrink-0" />
            <span>{horario}</span>
          </p>
        </div>
      </div>
    </button>
  );
}
