import React, { useState, useEffect } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApiGet, useApiGetById, addEventoToAgenda, removeEventoFromAgenda, checkEventoAgendado } from '@/utils/api';
import { useUser } from '@/features/user';
import { useAuthPrompt } from '@/features/auth';
import EventCard from '@/features/eventos/EventCard';
import { eventoTerminado } from '@/features/eventos/eventoTerminado';
import ResultModal from '@/components/modals/ResultModal';
import CreatorEventModal from '@/features/creator/CreatorEventModal';
import { puedeCrearEventos, puedeCrearFestividad, puedeGestionarEvento } from '@/features/eventos/permisosEventos';
import { enSuProximaFecha } from '@/features/eventos/ocurrencia';
import { useGestionEventos } from '@/features/eventos/useGestionEventos';
import type { PDI, Tag } from '@/types';

type ListadoEventosProps = {
  pdiId: number;
  tagIds?: number[];
};

const ListadoEventos: React.FC<ListadoEventosProps> = ({ pdiId, tagIds = [] }) => {
  const { user } = useUser();
  const { openLogin } = useAuthPrompt();
  const { data, loading, error, refetch } = useApiGetById<PDI>('/api/puntosDeInteres', pdiId);
  const { data: allTags } = useApiGet<Tag[]>('/api/tags');
  const gestion = useGestionEventos(pdiId, refetch);

  const [eventosAgendados, setEventosAgendados] = useState<Set<number>>(new Set());
  const [loadingEventos, setLoadingEventos] = useState<Set<number>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [modalConfig, setModalConfig] = useState({ success: true, message: '' });
  // Read once per visit so that rendering stays pure.
  const [ahora] = useState(() => Date.now());

  useEffect(() => {
    // Without a session nothing is on the agenda: drop what the previous user had.
    if (!user) {
      setEventosAgendados(new Set());
      return;
    }
    if (!data?.eventos) return;

    const checkAgendados = async () => {
      const checks = await Promise.all(
        data.eventos.map(async (evento) => {
          try {
            const result = await checkEventoAgendado(evento.id);
            return {
              id: evento.id,
              agendado: result.success && (result.data as { estaAgendado: boolean })?.estaAgendado,
            };
          } catch {
            return { id: evento.id, agendado: false };
          }
        }),
      );
      const agendados = new Set(checks.filter((c) => c.agendado).map((c) => c.id));
      setEventosAgendados(agendados);
    };

    checkAgendados();
  }, [user, data]);

  const handleToggleAgenda = async (eventoId: number) => {
    if (!user) {
      openLogin();
      return;
    }

    setLoadingEventos((prev) => new Set(prev).add(eventoId));

    try {
      const isAgendado = eventosAgendados.has(eventoId);
      const result = isAgendado ? await removeEventoFromAgenda(eventoId) : await addEventoToAgenda(eventoId);

      if (result.success) {
        setEventosAgendados((prev) => {
          const newSet = new Set(prev);
          if (isAgendado) {
            newSet.delete(eventoId);
          } else {
            newSet.add(eventoId);
          }
          return newSet;
        });
        setModalConfig({
          success: true,
          message: isAgendado ? 'Evento removido de tu agenda' : 'Evento agregado a tu agenda',
        });
      } else {
        setModalConfig({ success: false, message: result.error || 'Error al actualizar la agenda' });
      }
      setShowModal(true);
    } catch {
      setModalConfig({ success: false, message: 'Error al procesar la solicitud' });
      setShowModal(true);
    } finally {
      setLoadingEventos((prev) => {
        const newSet = new Set(prev);
        newSet.delete(eventoId);
        return newSet;
      });
    }
  };

  // Only before the first load: a reload after a change keeps the form mounted.
  if (loading && !data) return <p className="text-slate-400 dark:text-slate-500 text-sm">Cargando eventos...</p>;
  if (error) return <p className="text-red-500 text-sm">{error}</p>;

  // Finished events are history: they are not offered to visitors.
  const proximos = (data?.eventos ?? []).filter((evento) => !eventoTerminado(evento, ahora));

  // Filtrar por tags si hay alguno seleccionado
  const eventosFiltrados =
    tagIds.length === 0
      ? proximos
      : proximos.filter((evento) =>
          evento.tags?.some((tag) => {
            const tagId = typeof tag === 'number' ? tag : tag.id;
            return tagIds.includes(tagId);
          }),
        );

  return (
    <>
      {data && (puedeCrearEventos(user, data) || puedeCrearFestividad(user, data)) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={gestion.handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary hover:bg-accent text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo evento
          </button>
        </div>
      )}

      {eventosFiltrados.length === 0 ? (
        <p className="text-slate-400 dark:text-slate-500 text-sm">
          {proximos.length === 0 ? 'No hay eventos disponibles.' : 'No hay eventos para los filtros seleccionados.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {eventosFiltrados.map((evento) => {
            const isAgendado = eventosAgendados.has(evento.id);
            const isLoading = loadingEventos.has(evento.id);

            return (
              <EventCard key={evento.id} evento={enSuProximaFecha(evento)}>
                <button
                  onClick={() => handleToggleAgenda(evento.id)}
                  disabled={isLoading}
                  className={`flex-1 px-4 py-2 rounded-full text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed
                    ${
                      isAgendado
                        ? 'bg-green-500 hover:bg-green-600 text-white'
                        : 'bg-primary hover:bg-accent text-white'
                    }`}
                >
                  {isLoading ? (
                    <>
                      <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                      Procesando...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-base">
                        {isAgendado ? 'check_circle' : 'event'}
                      </span>
                      {isAgendado ? 'Agendado' : 'Agendar'}
                    </>
                  )}
                </button>
                {data && puedeGestionarEvento(user, data, evento) && (
                  <>
                    <button
                      type="button"
                      onClick={() => gestion.handleOpenEdit(evento)}
                      className="px-4 py-2 rounded-full text-sm font-semibold flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-600 text-slate-700 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-500 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => gestion.handleDelete(evento)}
                      className="px-4 py-2 rounded-full text-sm font-semibold flex items-center justify-center gap-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Borrar
                    </button>
                  </>
                )}
              </EventCard>
            );
          })}
        </div>
      )}

      {data && (
        <CreatorEventModal
          show={gestion.showModal}
          pdi={data}
          evento={gestion.editingEvent}
          onClose={gestion.handleCloseModal}
          onSubmit={gestion.handleEventSubmit}
          loading={gestion.submitting}
          allTags={allTags || []}
          creadores={gestion.creadores}
        />
      )}

      <ResultModal
        show={showModal}
        success={modalConfig.success}
        message={modalConfig.message}
        onClose={() => setShowModal(false)}
      />
    </>
  );
};

export default ListadoEventos;
