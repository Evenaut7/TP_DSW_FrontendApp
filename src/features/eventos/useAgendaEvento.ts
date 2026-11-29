import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { addEventoToAgenda, checkEventoAgendado, removeEventoFromAgenda } from '@/utils/api';
import { translateApiError } from '@/utils/errors';
import { useUser } from '@/features/user';

/** Whether one event is in the logged-in user's agenda, and how to add or remove it. */
export function useAgendaEvento(eventoId: number) {
  const { user } = useUser();
  const userId = user?.id;
  // null while unknown: the action stays disabled until the current state is known.
  const [agendado, setAgendado] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAgendado(null);
    if (!userId) return;
    let current = true;
    checkEventoAgendado(eventoId).then((res) => {
      if (!current) return;
      if (res.success) setAgendado(Boolean((res.data as { estaAgendado?: boolean } | undefined)?.estaAgendado));
      else toast.error('No fue posible consultar tu agenda');
    });
    return () => {
      current = false;
    };
  }, [eventoId, userId]);

  const toggle = async () => {
    if (!userId || agendado === null || saving) return;
    setSaving(true);
    const res = agendado ? await removeEventoFromAgenda(eventoId) : await addEventoToAgenda(eventoId);
    setSaving(false);
    if (!res.success) {
      toast.error(translateApiError(res.error, { fallback: 'Error al actualizar la agenda', details: res.details }));
      return;
    }
    setAgendado(!agendado);
    toast.success(agendado ? 'Evento quitado de tu agenda' : 'Evento agregado a tu agenda');
  };

  return { logged: Boolean(userId), agendado, saving, toggle };
}
