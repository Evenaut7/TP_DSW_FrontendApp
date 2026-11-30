import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import PageHeader from '@/components/ui/PageHeader';
import PantallaDeCarga from '@/components/ui/PantallaDeCarga';
import PantallaDeError from '@/components/ui/PantallaDeError';
import ListadoDeTags from '@/features/tags/ListadoDeTags';
import { useUser } from '@/features/user';
import { useAuthPrompt } from '@/features/auth';
import { useProvinciasLocalidades } from '@/features/localidades/useProvinciasLocalidades';
import SelectorLocalidad from '@/features/localidades/SelectorLocalidad';
import EventoDetalleModal from './EventoDetalleModal';
import ProximoEventoCard from './ProximoEventoCard';
import { useProximosEventos, type ProximoEvento } from './useProximosEventos';

/** Value of the selector option that does not filter by locality. */
const TODAS_LAS_LOCALIDADES = 0;

export default function EventosPage() {
  const { eventos, loading, error } = useProximosEventos();
  const [seleccionado, setSeleccionado] = useState<ProximoEvento | null>(null);
  const [tagsSeleccionados, setTagsSeleccionados] = useState<number[]>([]);
  const { user, loading: loadingUser } = useUser();
  const { openLogin } = useAuthPrompt();
  const { provincias, localidades, getLocalidadesByProvincia } = useProvinciasLocalidades();
  // Null until the visitor picks one: until then the page follows the user's own locality.
  const [elegida, setElegida] = useState<number | null>(null);

  const propia = user?.localidad ?? undefined;
  const localidadId = elegida ?? propia?.id ?? TODAS_LAS_LOCALIDADES;
  const nombreLocalidad =
    localidades.find((localidad) => localidad.id === localidadId)?.nombre ?? propia?.nombre;

  const eventosDeLaZona =
    localidadId === TODAS_LAS_LOCALIDADES
      ? eventos
      : eventos.filter((evento) => evento.localidadId === localidadId);

  // An event matches when it has at least one of the selected tags, as in the points of interest search.
  const eventosFiltrados =
    tagsSeleccionados.length === 0
      ? eventosDeLaZona
      : eventosDeLaZona.filter((evento) => evento.tags.some((tag) => tagsSeleccionados.includes(tag.id)));

  if (loading || loadingUser) return <PantallaDeCarga mensaje="eventos" />;

  if (error) return <PantallaDeError mensaje="No se pudieron cargar los eventos" error={error} />;

  return (
    <div className="page-background">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 pt-32 pb-16 space-y-6">
        <PageHeader
          title="Eventos" icon={CalendarDays}
          summary={`${eventosDeLaZona.length} evento${eventosDeLaZona.length !== 1 ? 's' : ''} en curso o por venir`}
        >
          <SelectorLocalidad
            value={localidadId}
            onChange={setElegida}
            opcionVacia="Todas las localidades"
            provincias={provincias}
            getLocalidadesByProvincia={getLocalidadesByProvincia}
            actual={propia}
          />
        </PageHeader>

        {!propia && (
          <p className="rounded-2xl bg-white dark:bg-slate-800 border border-primary/30 px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
            Cargá tu localidad para ver los eventos.{' '}
            {user ? (
              <Link to="/perfil" className="text-primary font-semibold underline">
                Ir a mi perfil
              </Link>
            ) : (
              <button type="button" onClick={openLogin} className="text-primary font-semibold underline">
                Iniciar sesión
              </button>
            )}
          </p>
        )}

        {eventos.length > 0 && <ListadoDeTags onTagsChange={setTagsSeleccionados} />}

        {eventosFiltrados.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-md border border-slate-200 dark:border-slate-700 px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            {eventos.length === 0
              ? 'No hay eventos próximos por el momento.'
              : eventosDeLaZona.length === 0
                ? `No hay eventos próximos en ${nombreLocalidad ?? 'esta localidad'}.`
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
