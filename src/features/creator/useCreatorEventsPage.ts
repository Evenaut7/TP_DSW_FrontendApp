import { translateApiError } from '@/utils/errors';
import toast from 'react-hot-toast';
import { useConfirm } from '@/context/useConfirm';
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '@/features/user';
import {
  useApiGet,
  useApiGetById,
  createEvento,
  updateEvento,
  deleteEvento,
} from '@/utils/api';
import type { Evento, PDI, Tag } from '@/types';
import type { EventoFormData } from '@/features/creator/CreatorEventModal';
import { eventoTerminado } from '@/features/eventos/eventoTerminado';

export function useCreatorEventsPage() {
  const { id } = useParams<{ id: string }>();
  const pdiId = id ? parseInt(id) : null;
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { user, loading: userLoading } = useUser();

  // Fetch Data
  const {
    data: pdiData,
    loading: pdiLoading,
    error: pdiError,
    refetch: refetchPdi,
  } = useApiGetById<PDI & { usuario: number }>('/api/puntosDeInteres', pdiId);
  const { data: allTags } = useApiGet<Tag[]>('/api/tags');

  // UI State
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Evento | null>(null);

  // Read once per visit so that rendering stays pure.
  const [ahora] = useState(() => Date.now());
  const porInicio = [...(pdiData?.eventos ?? [])].sort(
    (a, b) => new Date(a.horaDesde).getTime() - new Date(b.horaDesde).getTime(),
  );
  // Upcoming: nearest first. History: most recent first.
  const proximos = porInicio.filter((evento) => !eventoTerminado(evento, ahora));
  const historial = porInicio.filter((evento) => eventoTerminado(evento, ahora)).reverse();

  // Modal Handlers
  const handleOpenCreate = () => {
    setEditingEvent(null);
    setShowModal(true);
  };

  const handleOpenEdit = (evento: Evento) => {
    setEditingEvent(evento);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingEvent(null);
  };

  // Goes back to the screen the user came from, or to the creator panel on a direct visit.
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/creator');
  };

  // API Logic
  const handleEventSubmit = async ({
    fecha,
    fechaFin,
    ...formData
  }: EventoFormData) => {
    if (!pdiId) return false;
    setSubmitting(true);

    const formatTimestamp = (date: string, timeStr: string) =>
      `${date} ${timeStr}:00`;

    const payload = {
      ...formData,
      horaDesde: formatTimestamp(fecha, formData.horaDesde),
      horaHasta: formatTimestamp(fechaFin, formData.horaHasta),
      tags: formData.tags || [],
      puntoDeInteres: pdiId,
    };

    const result = editingEvent
      ? await updateEvento(editingEvent.id, payload)
      : await createEvento(payload);

    if (!result.success) {
      toast.error(
        translateApiError(result.error, {
          fallback: 'Error al guardar el evento',
          details: result.details,
        }),
      );
      setSubmitting(false);
      return false; // The form stays open.
    }

    toast.success(editingEvent ? 'Evento actualizado' : 'Evento creado');
    await refetchPdi();
    setSubmitting(false);
    return true;
  };

  const handleDelete = async (evento: Evento) => {
    const confirmed = await confirm({
      title: 'Eliminar evento',
      message: `"${evento.titulo}" se eliminará de forma definitiva y saldrá de las agendas.`,
      confirmText: 'Eliminar',
      variant: 'danger',
    });
    if (!confirmed) return;

    const result = await deleteEvento(evento.id);
    if (!result.success) {
      toast.error(
        translateApiError(result.error, {
          fallback: 'Error al eliminar el evento',
          details: result.details,
        }),
      );
      return;
    }

    toast.success('Evento eliminado');
    await refetchPdi();
  };

  return {
    pdiId,
    pdiData,
    pdiLoading: pdiLoading || userLoading,
    pdiError,
    proximos,
    historial,
    allTags,
    user,
    goBack,
    showModal,
    submitting,
    editingEvent,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseModal,
    handleEventSubmit,
    handleDelete,
  };
}
