import { MapPin } from 'lucide-react';

type Opcion = { id: number; nombre: string };

type SelectorLocalidadProps = {
  /** Selected locality id; 0 stands for the empty option. */
  value: number;
  onChange: (localidadId: number) => void;
  /** Text of the empty option, whose meaning depends on the screen. */
  opcionVacia: string;
  provincias: Opcion[];
  getLocalidadesByProvincia: (provinciaId: number) => Opcion[];
  /** The current locality, so it can be shown while the full list is not available. */
  actual?: Opcion;
  className?: string;
  /** Id of the dropdown, for a form label that sits outside this component. */
  id?: string;
};

const porNombre = (a: Opcion, b: Opcion) => a.nombre.localeCompare(b.nombre);

/** Single dropdown with every locality grouped by province. */
export default function SelectorLocalidad({
  value,
  onChange,
  opcionVacia,
  provincias,
  getLocalidadesByProvincia,
  actual,
  className = '',
  id,
}: SelectorLocalidadProps) {
  const grupos = [...provincias]
    .sort(porNombre)
    .map((provincia) => ({ ...provincia, localidades: [...getLocalidadesByProvincia(provincia.id)].sort(porNombre) }))
    .filter((provincia) => provincia.localidades.length > 0);

  return (
    <div
      className={`flex items-center gap-2 pl-4 pr-3 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm ${className}`}
    >
      <MapPin aria-hidden="true" className="w-4 h-4 shrink-0 text-primary" />
      <select
        id={id}
        aria-label="Localidad"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 min-w-0 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
      >
        <option value={0}>{opcionVacia}</option>
        {grupos.length === 0 && actual && <option value={actual.id}>{actual.nombre}</option>}
        {grupos.map((provincia) => (
          <optgroup key={provincia.id} label={provincia.nombre}>
            {provincia.localidades.map((localidad) => (
              <option key={localidad.id} value={localidad.id}>
                {localidad.nombre}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
