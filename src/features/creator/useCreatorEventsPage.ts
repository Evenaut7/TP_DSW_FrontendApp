import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '@/features/user';
import { useApiGet, useApiGetById } from '@/utils/api';
import type { Evento, PDI, Tag } from '@/types';
import { eventoTerminado } from '@/features/eventos/eventoTerminado';
import { useGestionEventos } from '@/features/eventos/useGestionEventos';

export function useCreatorEventsPage() {
  const { id } = useParams<{ id: string }>();
  const pdiId = id ? parseInt(id) : null;
  const navigate = useNavigate();
  const { user, loading: userLoading } = useUser();

  // Fetch Data
  const {
    data: pdiData,
    loading: pdiLoading,
    error: pdiError,
    refetch: refetchPdi,
  } = useApiGetById<PDI & { usuario: number }>('/api/puntosDeInteres', pdiId);
  const { data: allTags } = useApiGet<Tag[]>('/api/tags');

  const gestion = useGestionEventos(pdiId, refetchPdi);

  // Read once per visit so that rendering stays pure.
  const [ahora] = useState(() => Date.now());
  const inicio = (evento: Evento) => new Date(evento.proxima?.desde ?? evento.horaDesde).getTime();
  const porInicio = [...(pdiData?.eventos ?? [])].sort((a, b) => inicio(a) - inicio(b));
  // Upcoming: nearest first. History: most recent first.
  const proximos = porInicio.filter((evento) => !eventoTerminado(evento, ahora));
  const historial = porInicio.filter((evento) => eventoTerminado(evento, ahora)).reverse();

  // Goes back to the screen the user came from, or to the creator panel on a direct visit.
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/creator');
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
    ...gestion,
  };
}
