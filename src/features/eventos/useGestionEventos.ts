import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useConfirm } from '@/context/useConfirm';
import { useUser } from '@/features/user';
import type { EventoFormData } from '@/features/creator/CreatorEventModal';
import { apiGet, createEvento, deleteEvento, updateEvento, uploadImage } from '@/utils/api';
import { translateApiError } from '@/utils/errors';
import type { Evento, User } from '@/types';

type Creador = { id: number; nombre: string };

/**
 * Creating, editing and deleting the events of a point of interest.
 * `onChange` reloads whatever list is on screen after a successful change.
 */
export function useGestionEventos(pdiId: number | null, onChange: () => Promise<unknown> | void) {
  const confirm = useConfirm();
  const { user } = useUser();
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Evento | null>(null);
  const [creadores, setCreadores] = useState<Creador[]>([]);
  const esAdmin = user?.tipo === 'admin';

  // Only admins may list users, and only they hand an event to another creator.
  useEffect(() => {
    if (!esAdmin) return;
    apiGet<NonNullable<User>[]>('/api/usuarios').then((response) => {
      if (!response.success || !response.data) return;
      setCreadores(
        (response.data as NonNullable<User>[]).flatMap((u) =>
          u.tipo === 'creador' && u.id ? [{ id: u.id, nombre: u.nombre ?? u.gmail ?? '' }] : [],
        ),
      );
    });
  }, [esAdmin]);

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

  const handleEventSubmit = async ({
    fecha,
    fechaFin,
    creador,
    imagen,
    imagenArchivo,
    dias,
    abreFeriado,
    repiteHasta,
    ...formData
  }: EventoFormData) => {
    if (!pdiId) return false;
    setSubmitting(true);
    const esFestividad = formData.tipo === 'festividad';

    let nombreImagen = imagen;
    if (esFestividad && imagenArchivo) {
      const upload = await uploadImage(imagenArchivo);
      nombreImagen = upload.data?.nombreArchivo || upload.data?.filename;
      if (!upload.success || !nombreImagen) {
        toast.error('No se pudo subir la imagen');
        setSubmitting(false);
        return false;
      }
    }

    const formatTimestamp = (date: string, timeStr: string) => `${date} ${timeStr}:00`;

    const payload = {
      ...formData,
      // Left out unless an admin picked one; the backend assigns a festivity's creator.
      creador: esFestividad ? undefined : creador || undefined,
      imagen: esFestividad ? nombreImagen : undefined,
      // An empty end date is sent as null, which removes it.
      ...(formData.tipo === 'periodico' && { dias, abreFeriado, repiteHasta: repiteHasta || null }),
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
    await onChange();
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
    await onChange();
  };

  return {
    creadores: esAdmin ? creadores : undefined,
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
