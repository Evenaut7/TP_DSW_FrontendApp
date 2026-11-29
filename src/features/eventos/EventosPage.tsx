import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import PageHeader from '@/components/ui/PageHeader';
import PantallaDeCarga from '@/components/ui/PantallaDeCarga';
import PantallaDeError from '@/components/ui/PantallaDeError';
import ListadoDeTags from '@/features/tags/ListadoDeTags';
import EventoDetalleModal from './EventoDetalleModal';
import ProximoEventoCard from './ProximoEventoCard';
import { useProximosEventos, type ProximoEvento } from './useProximosEventos';

export default function EventosPage() {
  const { eventos, loading, error } = useProximosEventos();
  const [seleccionado, setSeleccionado] = useState<ProximoEvento | null>(null);
  const [tagsSeleccionados, setTagsSeleccionados] = useState<number[]>([]);

  // An event matches when it has at least one of the selected tags, as in the points of interest search.
  const eventosFiltrados =
    tagsSeleccionados.length === 0
      ? eventos
      : eventos.filter((evento) => evento.tags.some((tag) => tagsSeleccionados.includes(tag.id)));

  if (loading) return <PantallaDeCarga mensaje="eventos" />;

  if (error) return <PantallaDeError mensaje="No se pudieron cargar los eventos" error={error} />;

  return (
    <div className="page-background">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 pt-32 pb-16 space-y-6">
        <PageHeader
          title="Eventos" icon={CalendarDays}
          summary={`${eventos.length} evento${eventos.length !== 1 ? 's' : ''} en curso o por venir`}
        />

        {eventos.length > 0 && <ListadoDeTags onTagsChange={setTagsSeleccionados} />}

        {eventosFiltrados.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-md border border-slate-200 dark:border-slate-700 px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            {eventos.length === 0
              ? 'No hay eventos próximos por el momento.'
              : 'No hay eventos para los filtros seleccionados.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {eventosFiltrados.map((evento) => (
              <ProximoEventoCard key={evento.id} evento={evento} onSelect={() => setSeleccionado(evento)} />
            ))}
          </div>
        )}
      </div>

      {seleccionado && <EventoDetalleModal evento={seleccionado} onClose={() => setSeleccionado(null)} />}
    </div>
  );
}
