import { useState, type ChangeEvent } from 'react';
import { Check, ImagePlus } from 'lucide-react';
import TagsSelector from '@/features/tags/TagsSelector';
import SearchInput from '@/components/ui/SearchInput';
import MapSelector from '@/components/map/MapSelector';
import { matchesSearch } from '@/utils/search';
import type { Tag, User } from '@/types';
import type { Localidad, Provincia } from '@/features/localidades/useProvinciasLocalidades';
import type { PDIFormData } from './CreatorPDIModal';

const INPUT_CLASS =
    'w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-60';
const LABEL_CLASS = 'block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1';

// Same limits the backend applies in puntoDeInteres.schema.
const NOMBRE_MAX = 255;
const DESCRIPCION_MAX = 1024;

interface StepProps {
    form: PDIFormData;
    onChange: (changes: Partial<PDIFormData>) => void;
}

export function DatosStep({ form, onChange }: StepProps) {
    const opciones = [
        { privado: false, label: 'Estatal' },
        { privado: true, label: 'Privado' },
    ];
    return (
        <div className="space-y-4">
            <div>
                <label htmlFor="pdi-nombre" className={LABEL_CLASS}>Nombre</label>
                <input
                    id="pdi-nombre"
                    type="text"
                    autoFocus
                    value={form.nombre}
                    maxLength={NOMBRE_MAX}
                    onChange={(e) => onChange({ nombre: e.target.value })}
                    className={INPUT_CLASS}
                />
            </div>
            <div>
                <label htmlFor="pdi-descripcion" className={LABEL_CLASS}>Descripción</label>
                <textarea
                    id="pdi-descripcion"
                    rows={4}
                    value={form.descripcion}
                    maxLength={DESCRIPCION_MAX}
                    onChange={(e) => onChange({ descripcion: e.target.value })}
                    className={`${INPUT_CLASS} resize-none`}
                />
            </div>
            <fieldset>
                <legend className={LABEL_CLASS}>Tipo de propietario</legend>
                <div className="flex gap-3">
                    {opciones.map((opcion) => (
                        <button
                            key={opcion.label}
                            type="button"
                            aria-pressed={form.privado === opcion.privado}
                            onClick={() => onChange({ privado: opcion.privado })}
                            className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                                form.privado === opcion.privado
                                    ? 'bg-primary border-primary text-white'
                                    : 'border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:border-primary'
                            }`}
                        >
                            {opcion.label}
                        </button>
                    ))}
                </div>
            </fieldset>
        </div>
    );
}

export function TagsStep({ form, onChange, tags }: StepProps & { tags: Tag[] }) {
    const [filtro, setFiltro] = useState('');
    const visibles = tags.filter(
        (tag): tag is Tag & { id: number } => tag.id !== undefined && matchesSearch(filtro, tag.nombre),
    );
    const toggle = (e: ChangeEvent<HTMLInputElement>) => {
        const id = Number(e.target.value);
        onChange({ tags: e.target.checked ? [...form.tags, id] : form.tags.filter((t) => t !== id) });
    };
    return (
        // Enter in the filter must not move to the next step.
        <div className="space-y-4" onKeyDown={(e) => e.key === 'Enter' && e.target instanceof HTMLInputElement && e.preventDefault()}>
            <SearchInput value={filtro} onChange={setFiltro} placeholder="Filtrar tags" />
            <TagsSelector tags={visibles} selected={form.tags} onChange={toggle} limit={visibles.length} />
            {visibles.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">No se encontraron tags</p>
            )}
        </div>
    );
}

export function ImagenStep({ preview, onSelect }: { preview: string; onSelect: (file: File) => void }) {
    return (
        <label className="flex flex-col items-center justify-center gap-3 min-h-56 p-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-primary focus-within:border-primary cursor-pointer text-slate-500 dark:text-slate-400">
            {preview ? (
                <img src={preview} alt="Vista previa" className="max-h-64 rounded-xl object-contain" />
            ) : (
                <ImagePlus className="w-10 h-10" />
            )}
            <span className="text-sm font-semibold">{preview ? 'Cambiar imagen' : 'Elegir imagen'}</span>
            <input
                type="file"
                accept="image/jpeg,image/png"
                className="sr-only"
                onChange={(e) => e.target.files?.[0] && onSelect(e.target.files[0])}
            />
        </label>
    );
}

interface UbicacionStepProps extends StepProps {
    provincias: Provincia[];
    localidades: Localidad[];
    zoomLevel: number;
    onMapMove: (changes: Pick<PDIFormData, 'lat'> | Pick<PDIFormData, 'lng'>) => void;
    onManualOverride: (value: boolean) => void;
}

export function UbicacionStep({
    form,
    onChange,
    provincias,
    localidades,
    zoomLevel,
    onMapMove,
    onManualOverride,
}: UbicacionStepProps) {
    return (
        <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
                <select
                    aria-label="Provincia"
                    value={form.provincia}
                    onChange={(e) => {
                        const id = Number(e.target.value);
                        onChange({
                            provincia: id,
                            provinciaNombre: provincias.find((p) => p.id === id)?.nombre,
                            localidad: 0,
                            localidadNombre: undefined,
                        });
                    }}
                    className={INPUT_CLASS}
                >
                    <option value={0}>Seleccionar provincia</option>
                    {provincias.map((p) => (
                        <option key={p.id} value={p.id}>{p.nombre}</option>
                    ))}
                </select>
                <select
                    aria-label="Localidad"
                    value={form.localidad}
                    disabled={!form.provincia}
                    onChange={(e) => {
                        const id = Number(e.target.value);
                        onChange({ localidad: id, localidadNombre: localidades.find((l) => l.id === id)?.nombre });
                    }}
                    className={INPUT_CLASS}
                >
                    <option value={0}>Seleccionar localidad</option>
                    {localidades.map((l) => (
                        <option key={l.id} value={l.id}>{l.nombre}</option>
                    ))}
                </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
                <input
                    type="text"
                    aria-label="Calle"
                    placeholder="Calle"
                    value={form.calle}
                    maxLength={NOMBRE_MAX}
                    onChange={(e) => onChange({ calle: e.target.value })}
                    className={`${INPUT_CLASS} col-span-2`}
                />
                <input
                    type="number"
                    aria-label="Altura"
                    placeholder="Altura"
                    min={1}
                    value={form.altura || ''}
                    onChange={(e) => onChange({ altura: Number(e.target.value) })}
                    className={INPUT_CLASS}
                />
            </div>
            {/* isolate keeps the map's own z-indexes inside this box */}
            <div className="isolate overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                <MapSelector
                    latitud={form.lat}
                    longitud={form.lng}
                    setLatitud={(lat) => onMapMove({ lat })}
                    setLongitud={(lng) => onMapMove({ lng })}
                    setManualOverride={onManualOverride}
                    zoomLevel={zoomLevel}
                />
            </div>
        </div>
    );
}

export function PropietarioStep({ form, onChange, creadores }: StepProps & { creadores: NonNullable<User>[] }) {
    const [filtro, setFiltro] = useState('');
    const visibles = creadores.filter((u) => matchesSearch(filtro, u.nombre ?? '', u.gmail ?? ''));

    if (creadores.length === 0) {
        return (
            <p className="text-sm text-slate-500 dark:text-slate-400">
                No hay usuarios creadores. Crea uno en Gestión, Usuarios.
            </p>
        );
    }
    return (
        <div className="space-y-3" onKeyDown={(e) => e.key === 'Enter' && e.target instanceof HTMLInputElement && e.preventDefault()}>
            <SearchInput value={filtro} onChange={setFiltro} placeholder="Filtrar por nombre o email" />
            <ul className="max-h-56 overflow-y-auto space-y-2">
                {visibles.map((u) => {
                    const selected = form.usuarioId === u.id;
                    return (
                        <li key={u.id}>
                            <button
                                type="button"
                                aria-pressed={selected}
                                onClick={() => onChange({ usuarioId: u.id })}
                                className={`w-full flex items-center justify-between gap-3 px-4 py-2 rounded-xl border text-left text-sm transition-colors ${
                                    selected
                                        ? 'border-primary bg-primary/10'
                                        : 'border-slate-200 dark:border-slate-700 hover:border-primary'
                                }`}
                            >
                                <span className="min-w-0">
                                    <span className="block font-semibold text-slate-800 dark:text-slate-100 truncate">{u.nombre}</span>
                                    <span className="block text-slate-500 dark:text-slate-400 truncate">{u.gmail}</span>
                                </span>
                                {selected && <Check className="w-4 h-4 shrink-0 text-primary" />}
                            </button>
                        </li>
                    );
                })}
            </ul>
            {visibles.length === 0 && (
                <p className="text-sm text-slate-500 dark:text-slate-400">No se encontraron creadores</p>
            )}
        </div>
    );
}
