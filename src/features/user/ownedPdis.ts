export interface PdiResumen {
    id: number;
    nombre: string;
}

const NAMES_SHOWN = 3;

/** Explains which points of interest keep a user from being removed or demoted; null when they own none. */
export function ownedPdisMessage(pdis: PdiResumen[] | undefined): string | null {
    if (!pdis?.length) return null;
    const names = pdis.slice(0, NAMES_SHOWN).map((pdi) => pdi.nombre).join(', ');
    const rest = pdis.length - NAMES_SHOWN;
    const total = pdis.length === 1 ? '1 punto de interés' : `${pdis.length} puntos de interés`;
    return `Tiene ${total} (${names}${rest > 0 ? ` y ${rest} más` : ''}). Primero asigna otro propietario desde la edición de cada uno.`;
}
