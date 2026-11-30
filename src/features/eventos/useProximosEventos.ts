import { useState } from 'react';
import { useApiGet } from '@/utils/api';
import type { Evento, PDI, Tag } from '@/types';
import { eventoTerminado } from './eventoTerminado';
import { enSuProximaFecha, etiquetaFeriados, etiquetaRepeticion } from './ocurrencia';

export interface ProximoEvento {
  id: number;
  titulo: string;
  descripcion: string;
  horaDesde: Date;
  horaHasta: Date;
  tags: Tag[];
  puntoDeInteresId: number;
  /** Locality of the point of interest; undefined when it is unknown. */
  localidadId?: number;
  /** Name of the point of interest; empty when it is unknown. */
  lugar: string;
  /** File name or URL of the point of interest image; empty when it is unknown. */
  imagen: string;
  /** How it repeats; null for a non periodic event. */
  repeticion: string | null;
  feriados: string | null;
}

/**
 * Events that have not ended yet and are not cancelled, nearest start first.
 * The events endpoint only returns the point of interest id, so its name and
 * image are joined from the points of interest list.
 */
export function useProximosEventos() {
  const eventos = useApiGet<Evento[]>('/api/eventos');
  const pdis = useApiGet<PDI[]>('/api/puntosDeInteres');
  // Read once per visit so that rendering stays pure.
  const [now] = useState(() => Date.now());

  const puntos = new Map(pdis.data?.map((pdi) => [pdi.id, pdi]));

  const proximos: ProximoEvento[] = (eventos.data ?? [])
    .map(enSuProximaFecha)
    .flatMap((evento) => {
      const { puntoDeInteres } = evento;
      const puntoDeInteresId = typeof puntoDeInteres === 'object' ? puntoDeInteres.id : puntoDeInteres;

      if (puntoDeInteresId === undefined || evento.estado === 'Cancelado' || eventoTerminado(evento, now)) {
        return [];
      }

      return {
        id: evento.id,
        titulo: evento.titulo,
        descripcion: evento.descripcion,
        horaDesde: new Date(evento.horaDesde),
        horaHasta: new Date(evento.horaHasta),
        tags: (evento.tags ?? []).filter((tag) => typeof tag === 'object'),
        puntoDeInteresId,
        localidadId: puntos.get(puntoDeInteresId)?.localidad?.id,
        lugar: puntos.get(puntoDeInteresId)?.nombre ?? '',
        // A festivity may bring its own image.
        imagen: evento.imagen || (puntos.get(puntoDeInteresId)?.imagen ?? ''),
        repeticion: etiquetaRepeticion(evento),
        feriados: etiquetaFeriados(evento),
      };
    })
    .sort((a, b) => a.horaDesde.getTime() - b.horaDesde.getTime());

  return {
    eventos: proximos,
    loading: eventos.loading || pdis.loading,
    error: eventos.error ?? pdis.error,
  };
}
