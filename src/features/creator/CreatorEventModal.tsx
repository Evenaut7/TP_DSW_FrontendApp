import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { X, Loader2, ImagePlus } from 'lucide-react';
import { z } from 'zod';
import type { Evento, PDI, Tag, TipoEvento } from '@/types';
import TagsSelector from '@/features/tags/TagsSelector';
import { useUser } from '@/features/user';
import { puedeCrearEventos, puedeCrearFestividad } from '@/features/eventos/permisosEventos';
import { DIAS_SEMANA } from '@/features/eventos/ocurrencia';
import { getImageUrl } from '@/utils/api';

// Size of the database column.
const DESCRIPCION_MAX = 255;
const UN_ANIO = 365 * 24 * 60 * 60 * 1000;

// ── Zod v4 schema (espejo del backend) ────────────────────────────────────────
const eventoSchema = z
  .object({
    titulo: z.string().min(1, 'El título no puede estar vacío').max(255, 'Máximo 255 caracteres'),
    descripcion: z
      .string()
      .min(1, 'La descripción no puede estar vacía')
      .max(DESCRIPCION_MAX, `Máximo ${DESCRIPCION_MAX} caracteres`),
    fecha: z.string().min(1, 'La fecha es obligatoria'),
    horaDesde: z.string().min(1, 'La hora de inicio es obligatoria'),
    fechaFin: z.string().min(1, 'La fecha de fin es obligatoria'),
    horaHasta: z.string().min(1, 'La hora de fin es obligatoria'),
    estado: z.enum(['Disponible', 'Cancelado']),
    tags: z.array(z.number().positive()).optional(),
  })
  .refine((data) => `${data.fecha}T${data.horaDesde}` < `${data.fechaFin}T${data.horaHasta}`, {
    message: 'El fin del evento debe ser posterior al inicio',
    path: ['horaHasta'],
  });

type Campo = keyof z.infer<typeof eventoSchema>;
type EventoErrors = Partial<Record<Campo | 'dias' | 'repiteHasta', string>>;

// ── Tipos ─────────────────────────────────────────────────────────────────────
export interface EventoFormData {
  tipo: TipoEvento;
  titulo: string;
  descripcion: string;
  horaDesde: string;
  horaHasta: string;
  fecha: string;
  fechaFin: string;
  estado: string;
  tags?: number[];
  /** Set only by admins, to hand an existing event to another creator. */
  creador?: number;
  /** Stored file name of a festivity image; null once the user removes it. */
  imagen?: string | null;
  /** New image still to be uploaded. */
  imagenArchivo?: File;
  // Periodic events only; an empty end date repeats forever.
  dias: number[];
  abreFeriado: boolean;
  repiteHasta: string;
}

interface CreatorEventModalProps {
  show: boolean;
  pdi?: PDI;
  evento?: Evento | null;
  onClose: () => void;
  onSubmit: (data: EventoFormData) => Promise<boolean>;
  loading?: boolean;
  allTags?: Tag[];
  /** Offered only to admins. */
  creadores?: { id: number; nombre: string }[];
}

const ESTADOS = ['Disponible', 'Cancelado'];

const TIPOS: Record<TipoEvento, { titulo: string; detalle: string }> = {
  noPeriodico: { titulo: 'No periódico', detalle: 'Ocurre una sola vez, en las fechas que elijas.' },
  periodico: { titulo: 'Periódico', detalle: 'Se repite ciertos días de la semana.' },
  festividad: { titulo: 'Festividad', detalle: 'Se repite todos los años en la misma fecha.' },
};

type Paso = 'tipo' | 'datos' | 'fecha' | 'tags';

const PASOS: Record<Paso, { titulo: string; campos: Campo[] }> = {
  tipo: { titulo: 'Tipo de evento', campos: [] },
  datos: { titulo: 'Datos', campos: ['titulo', 'descripcion', 'estado'] },
  fecha: { titulo: 'Fecha y horario', campos: ['fecha', 'horaDesde', 'fechaFin', 'horaHasta'] },
  tags: { titulo: 'Tags', campos: ['tags'] },
};

/** `YYYY-MM-DD` in the user's time zone, the format of a date input. */
const toDateLocal = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];

const emptyForm = (tipo: TipoEvento): EventoFormData => {
  const today = toDateLocal(new Date());
  return {
    tipo,
    titulo: '',
    descripcion: '',
    horaDesde: '',
    horaHasta: '',
    fecha: today,
    fechaFin: today,
    estado: 'Disponible',
    tags: [],
    dias: [],
    abreFeriado: false,
    repiteHasta: '',
  };
};

/** Each date of a periodic event ends the same day, or the next one when it runs past midnight. */
const conFinDelDia = (form: EventoFormData): EventoFormData => {
  if (form.tipo !== 'periodico' || !form.fecha) return form;
  const fin = new Date(`${form.fecha}T00:00`);
  if (form.horaHasta <= form.horaDesde) fin.setDate(fin.getDate() + 1);
  return { ...form, fechaFin: toDateLocal(fin) };
};

const formDe = (evento: Evento): EventoFormData => {
  const fromDate = new Date(evento.horaDesde);
  const toDate = new Date(evento.horaHasta);
  const toTime = (d: Date) => d.toTimeString().slice(0, 5);

  return {
    tipo: evento.tipo ?? 'noPeriodico',
    titulo: evento.titulo,
    descripcion: evento.descripcion,
    horaDesde: toTime(fromDate),
    horaHasta: toTime(toDate),
    fecha: toDateLocal(fromDate),
    fechaFin: toDateLocal(toDate),
    estado: evento.estado || 'Disponible',
    creador: typeof evento.creador === 'object' ? evento.creador?.id : evento.creador,
    imagen: evento.imagen,
    dias: evento.dias ?? [],
    abreFeriado: evento.abreFeriado ?? false,
    repiteHasta: evento.repiteHasta ?? '',
    tags: Array.isArray(evento.tags) ? evento.tags.map((t) => (typeof t === 'number' ? t : t.id || 0)) : [],
  };
};

// ── Input común ───────────────────────────────────────────────────────────────
const inputCls =
  'w-full px-4 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-primary focus:border-transparent transition-colors disabled:bg-slate-100 dark:disabled:bg-slate-600';

const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-1">
    <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</label>
    {children}
    {error && <p className="text-red-500 text-xs">{error}</p>}
  </div>
);

// ── Componente ────────────────────────────────────────────────────────────────
export default function CreatorEventModal(props: CreatorEventModalProps) {
  // Mounted only while open, so every opening starts from a clean form on the first step.
  return props.show ? <EventoWizard key={props.evento?.id ?? 'nuevo'} {...props} /> : null;
}

function EventoWizard({
  pdi,
  evento,
  onClose,
  onSubmit,
  loading = false,
  allTags = [],
  creadores,
}: CreatorEventModalProps) {
  const { user } = useUser();
  const tipos: TipoEvento[] = [];
  if (pdi && puedeCrearEventos(user, pdi)) tipos.push('noPeriodico', 'periodico');
  if (pdi && puedeCrearFestividad(user, pdi)) tipos.push('festividad');

  const [form, setForm] = useState<EventoFormData>(() =>
    evento ? formDe(evento) : emptyForm(tipos[0] ?? 'noPeriodico'),
  );
  const [errors, setErrors] = useState<EventoErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [indice, setIndice] = useState(0);
  const [vistaPrevia, setVistaPrevia] = useState('');

  // The type is chosen once: an existing event keeps its own.
  const pasos: Paso[] = evento ? ['datos', 'fecha', 'tags'] : ['tipo', 'datos', 'fecha', 'tags'];
  const paso = pasos[indice];
  const esUltimo = indice === pasos.length - 1;
  const esFestividad = form.tipo === 'festividad';
  const esPeriodico = form.tipo === 'periodico';

  useEffect(() => {
    if (!form.imagenArchivo) return setVistaPrevia('');
    const url = URL.createObjectURL(form.imagenArchivo);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [form.imagenArchivo]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (name === 'tags' && type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      const tagId = Number(value);
      setForm((prev) => ({
        ...prev,
        tags: checked ? [...(prev.tags || []), tagId] : (prev.tags || []).filter((id) => id !== tagId),
      }));
      return;
    }
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      // The end date follows the start date until the user picks a later one.
      if (name === 'fecha' && (prev.fechaFin === prev.fecha || prev.fechaFin < value)) {
        next.fechaFin = value;
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  /** Errors of the fields shown in the current step. */
  const erroresDelPaso = (): EventoErrors => {
    const found: EventoErrors = {};
    const result = eventoSchema.safeParse(conFinDelDia(form));
    for (const issue of result.success ? [] : result.error.issues) {
      const campo = issue.path[0] as Campo;
      if (PASOS[paso].campos.includes(campo) && !found[campo]) found[campo] = issue.message;
    }
    const duracion =
      new Date(`${form.fechaFin}T${form.horaHasta}`).getTime() -
      new Date(`${form.fecha}T${form.horaDesde}`).getTime();
    if (paso === 'fecha' && esFestividad && duracion >= UN_ANIO) {
      found.horaHasta = 'Una festividad debe durar menos de un año';
    }
    if (paso === 'fecha' && esPeriodico) {
      if (form.dias.length === 0) found.dias = 'Elegí al menos un día';
      if (form.repiteHasta && form.repiteHasta < form.fecha) {
        found.repiteHasta = 'La fecha final no puede ser anterior al inicio';
      }
    }
    return found;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || loading) return;
    const found = erroresDelPaso();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (!esUltimo) {
      setIndice(indice + 1);
      return;
    }

    setSubmitting(true);
    try {
      const success = await onSubmit(conFinDelDia(form));
      if (success) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const ocupado = submitting || loading;
  const imagenActual = vistaPrevia || (form.imagen ? getImageUrl(form.imagen) : '');

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="evento-wizard-title"
        className="relative flex flex-col w-full max-w-lg overflow-hidden bg-white dark:bg-slate-800 rounded-2xl shadow-2xl"
        style={{ maxHeight: 'calc(100vh - 80px)' }}
      >
        <div
          role="progressbar"
          aria-label="Avance"
          aria-valuemin={1}
          aria-valuemax={pasos.length}
          aria-valuenow={indice + 1}
          className="h-1.5 shrink-0 bg-slate-200 dark:bg-slate-700"
        >
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((indice + 1) / pasos.length) * 100}%` }}
          />
        </div>

        <div className="flex items-start justify-between gap-4 px-6 pt-5">
          <div>
            <h2 id="evento-wizard-title" className="text-lg font-bold text-slate-900 dark:text-white">
              {evento ? 'Editar evento' : 'Crear evento'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Paso {indice + 1} de {pasos.length} ·{' '}
              {paso === 'tags' && esFestividad ? 'Tags e imagen' : PASOS[paso].titulo}
              {evento && ` · ${TIPOS[form.tipo].titulo}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={ocupado}
            aria-label="Cerrar"
            className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* noValidate: every rule is reported by erroresDelPaso, in one place. */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col min-h-0">
          <div className="min-h-0 overflow-y-auto px-6 py-4 space-y-4">
            {paso === 'tipo' && (
              <div className="space-y-3" role="radiogroup" aria-label="Tipo de evento">
                {tipos.map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    role="radio"
                    aria-checked={form.tipo === tipo}
                    onClick={() => setForm((prev) => ({ ...prev, tipo }))}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${
                      form.tipo === tipo
                        ? 'border-primary bg-primary/10'
                        : 'border-slate-300 dark:border-slate-600 hover:border-primary'
                    }`}
                  >
                    <span className="block text-sm font-bold text-slate-900 dark:text-white">
                      {TIPOS[tipo].titulo}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{TIPOS[tipo].detalle}</span>
                  </button>
                ))}
              </div>
            )}

            {paso === 'datos' && (
              <>
                <Field label="Título *" error={errors.titulo}>
                  <input
                    type="text"
                    name="titulo"
                    autoFocus
                    value={form.titulo}
                    onChange={handleChange}
                    placeholder="Nombre del evento"
                    disabled={ocupado}
                    className={inputCls}
                  />
                </Field>

                <Field label="Descripción *" error={errors.descripcion}>
                  <textarea
                    name="descripcion"
                    value={form.descripcion}
                    onChange={handleChange}
                    placeholder="Describe el evento"
                    rows={3}
                    maxLength={DESCRIPCION_MAX}
                    disabled={ocupado}
                    className={`${inputCls} resize-none`}
                  />
                </Field>

                {/* A festivity always belongs to the municipal creator of its locality. */}
                {evento && creadores && !esFestividad && (
                  <Field label="Creador">
                    <select
                      name="creador"
                      value={form.creador ?? 0}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, creador: Number(e.target.value) || undefined }))
                      }
                      disabled={ocupado}
                      className={inputCls}
                    >
                      {/* An assigned creator can be replaced, not removed. */}
                      {!evento.creador && <option value={0}>Sin creador asignado</option>}
                      {form.creador && !creadores.some((c) => c.id === form.creador) && (
                        <option value={form.creador}>Creador actual</option>
                      )}
                      {creadores.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}

                <Field label="Estado" error={errors.estado}>
                  <select name="estado" value={form.estado} onChange={handleChange} disabled={ocupado} className={inputCls}>
                    {ESTADOS.map((e) => (
                      <option key={e} value={e}>
                        {e}
                      </option>
                    ))}
                  </select>
                </Field>
              </>
            )}

            {paso === 'fecha' && esPeriodico && (
              <>
                <Field label="Días *" error={errors.dias}>
                  <div className="flex flex-wrap gap-2">
                    {DIAS_SEMANA.map((dia) => {
                      const elegido = form.dias.includes(dia.valor);
                      return (
                        <button
                          key={dia.valor}
                          type="button"
                          aria-pressed={elegido}
                          aria-label={dia.plural}
                          disabled={ocupado}
                          onClick={() => {
                            setForm((prev) => ({
                              ...prev,
                              dias: elegido ? prev.dias.filter((d) => d !== dia.valor) : [...prev.dias, dia.valor],
                            }));
                            setErrors((prev) => ({ ...prev, dias: undefined }));
                          }}
                          className={`px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                            elegido
                              ? 'bg-primary border-primary text-white'
                              : 'border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:border-primary'
                          }`}
                        >
                          {dia.corto}
                        </button>
                      );
                    })}
                  </div>
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Hora inicio *" error={errors.horaDesde}>
                    <input type="time" name="horaDesde" value={form.horaDesde} onChange={handleChange} disabled={ocupado} className={inputCls} />
                  </Field>
                  <Field label="Hora fin *" error={errors.horaHasta}>
                    <input type="time" name="horaHasta" value={form.horaHasta} onChange={handleChange} disabled={ocupado} className={inputCls} />
                  </Field>
                  <Field label="Desde *" error={errors.fecha}>
                    <input type="date" name="fecha" value={form.fecha} onChange={handleChange} disabled={ocupado} className={inputCls} />
                  </Field>
                  <Field label="Hasta (opcional)" error={errors.repiteHasta}>
                    <input type="date" name="repiteHasta" value={form.repiteHasta} min={form.fecha} onChange={handleChange} disabled={ocupado} className={inputCls} />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.abreFeriado}
                    disabled={ocupado}
                    onChange={(e) => setForm((prev) => ({ ...prev, abreFeriado: e.target.checked }))}
                  />
                  Abre los feriados
                </label>
              </>
            )}

            {paso === 'fecha' && !esPeriodico && (
              <>
                {esFestividad && (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Indicá la primera edición: después se repite todos los años en estas fechas.
                  </p>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Fecha inicio *" error={errors.fecha}>
                    <input type="date" name="fecha" value={form.fecha} onChange={handleChange} disabled={ocupado} className={inputCls} />
                  </Field>
                  <Field label="Hora inicio *" error={errors.horaDesde}>
                    <input type="time" name="horaDesde" value={form.horaDesde} onChange={handleChange} disabled={ocupado} className={inputCls} />
                  </Field>
                  <Field label="Fecha fin *" error={errors.fechaFin}>
                    <input type="date" name="fechaFin" value={form.fechaFin} onChange={handleChange} disabled={ocupado} className={inputCls} />
                  </Field>
                  <Field label="Hora fin *" error={errors.horaHasta}>
                    <input type="time" name="horaHasta" value={form.horaHasta} onChange={handleChange} disabled={ocupado} className={inputCls} />
                  </Field>
                </div>
              </>
            )}

            {paso === 'tags' && (
              <>
                <TagsSelector
                  tags={allTags.filter(
                    (t): t is Tag & { id: number; nombre: string } => t.id != null && typeof t.nombre === 'string',
                  )}
                  selected={form.tags || []}
                  onChange={handleChange}
                />
                {esFestividad && (
                  <div className="space-y-2">
                    <label className="flex flex-col items-center justify-center gap-2 min-h-40 p-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-primary focus-within:border-primary cursor-pointer text-slate-500 dark:text-slate-400">
                      {imagenActual ? (
                        <img src={imagenActual} alt="Vista previa" className="max-h-48 rounded-xl object-contain" />
                      ) : (
                        <ImagePlus className="w-8 h-8" />
                      )}
                      <span className="text-sm font-semibold">
                        {imagenActual ? 'Cambiar imagen' : 'Elegir imagen (opcional)'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        className="sr-only"
                        onChange={(e) => {
                          const imagenArchivo = e.target.files?.[0];
                          if (imagenArchivo) setForm((prev) => ({ ...prev, imagenArchivo }));
                        }}
                      />
                    </label>
                    {imagenActual && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, imagen: null, imagenArchivo: undefined }))}
                        className="text-sm font-semibold text-red-600 dark:text-red-400"
                      >
                        Quitar imagen
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex gap-3 px-6 pb-6 pt-2">
            {indice > 0 && (
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setIndice(indice - 1);
                }}
                disabled={ocupado}
                className="flex-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
              >
                Atrás
              </button>
            )}
            {/* The key keeps a click on "Siguiente" from landing on the submit of the next step. */}
            <button
              key={paso}
              type="submit"
              disabled={ocupado}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {ocupado && <Loader2 className="w-4 h-4 animate-spin" />}
              {ocupado ? 'Guardando...' : !esUltimo ? 'Siguiente' : evento ? 'Guardar cambios' : 'Crear evento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
