import { useConfirm } from '@/context/useConfirm';
import { apiGet, deleteImage, deletePDI } from '@/utils/api';
import { translateApiError } from '@/utils/errors';
import type { PDI } from '@/types';

export type PDIDeletionResult =
  | { status: 'deleted' }
  | { status: 'cancelled' }
  | { status: 'failed'; message: string };

const plural = (count: number, singular: string, pluralForm: string) =>
  count ? `${count} ${count === 1 ? singular : pluralForm}` : null;

/** Tells the user what goes away together with the point of interest. */
function impactMessage({ nombre, eventos = [], historias = [], valoraciones = [] }: PDI): string {
  const parts = [
    plural(eventos.length, 'evento', 'eventos'),
    plural(historias.length, 'historia', 'historias'),
    plural(valoraciones.length, 'reseña', 'reseñas'),
  ].filter((part): part is string => part !== null);

  if (parts.length === 0) {
    return `"${nombre}" no tiene eventos, historias ni reseñas. También dejará de figurar en los favoritos.`;
  }
  const last = parts.pop();
  const list = parts.length ? `${parts.join(', ')} y ${last}` : last;
  const agendas = eventos.length ? ' y sus eventos saldrán de las agendas' : '';
  return `"${nombre}" tiene ${list}. Todo eso se eliminará con él. Además, dejará de figurar en los favoritos${agendas}.`;
}

/**
 * Single way to delete a point of interest: it shows what will be lost, asks twice
 * and removes its image only once the point is gone.
 */
export function usePDIDeletion() {
  const confirm = useConfirm();

  return async (pdi: PDI): Promise<PDIDeletionResult> => {
    // Listings do not carry everything that depends on the point, so it is requested here.
    const current = await apiGet<PDI>(`/api/puntosDeInteres/${pdi.id}`);
    if (!current.success || !current.data) {
      return {
        status: 'failed',
        message: 'No fue posible comprobar el contenido del punto de interés. Intenta de nuevo.',
      };
    }
    const full = current.data;

    const informed = await confirm({
      title: 'Eliminar punto de interés',
      message: impactMessage(full),
      confirmText: 'Continuar',
      variant: 'danger',
    });
    if (!informed) return { status: 'cancelled' };

    const confirmed = await confirm({
      title: '¿Confirmas la eliminación?',
      message: `"${full.nombre}" se eliminará de forma definitiva. Esta acción no se puede deshacer.`,
      confirmText: 'Sí, eliminar',
      variant: 'danger',
    });
    if (!confirmed) return { status: 'cancelled' };

    const result = await deletePDI(pdi.id);
    if (!result.success) {
      return {
        status: 'failed',
        message: translateApiError(result.error, { fallback: 'Error al eliminar el punto de interés' }),
      };
    }

    // History images stay: older uploads may share a file name with another record,
    // and an orphan file does less harm than a missing image.
    await deleteImage(full.imagen);
    return { status: 'deleted' };
  };
}
