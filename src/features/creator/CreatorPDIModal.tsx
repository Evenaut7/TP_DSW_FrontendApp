import { useState, useEffect, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { X, Loader2 } from 'lucide-react';
import type { Tag, User } from '@/types';
import { useProvinciasLocalidades } from '@/features/localidades';
import { getTags } from '@/utils/api';
import { useGeocoding } from '@/components/map/useGeocoding';
import { useReverseGeocoding } from '@/components/map/useReverseGeocoding';
import { DatosStep, TagsStep, ImagenStep, UbicacionStep, PropietarioStep } from './PDIWizardSteps';

interface CreatorPDIModalProps {
  show: boolean;
  onClose: () => void;
  /** Saves the point; resolves to the message to show in the dialog, or null on success. */
  onSubmit: (data: PDIFormData) => Promise<string | null>;
  loading?: boolean;
  usuarios?: NonNullable<User>[];
  /** An admin picks the owner in an extra last step. */
  isAdmin?: boolean;
  initialData?: Partial<PDIFormData>;
}

export interface PDIFormData {
  nombre: string;
  descripcion: string;
  imagen?: File | string;
  privado: boolean;

  provincia: number;
  localidad: number;
  provinciaNombre?: string;
  localidadNombre?: string;

  calle: string;
  altura: number;

  lat?: number;
  lng?: number;

  tags: number[];
  usuarioId?: number;
}

const EMPTY_FORM: PDIFormData = {
  nombre: '',
  descripcion: '',
  privado: false,
  provincia: 0,
  localidad: 0,
  calle: '',
  altura: 0,
  tags: [],
};

type StepId = 'datos' | 'tags' | 'imagen' | 'ubicacion' | 'propietario';

const STEP_TITLES: Record<StepId, string> = {
  datos: 'Datos',
  tags: 'Tags',
  imagen: 'Imagen',
  ubicacion: 'Ubicación',
  propietario: 'Propietario',
};

/** What still has to be completed before leaving a step; null when it is ready. */
function stepError(step: StepId, form: PDIFormData): string | null {
  if (step === 'datos' && (!form.nombre.trim() || !form.descripcion.trim())) {
    return 'Completa el nombre y la descripción';
  }
  if (step === 'imagen' && !form.imagen) return 'Elige una imagen';
  if (step === 'ubicacion') {
    if (!form.provincia || !form.localidad) return 'Selecciona la provincia y la localidad';
    if (!form.calle.trim() || !Number.isInteger(form.altura) || form.altura <= 0) {
      return 'Completa la calle y una altura válida';
    }
  }
  if (step === 'propietario' && !form.usuarioId) return 'Elige el usuario propietario';
  return null;
}

export default function CreatorPDIModal(props: CreatorPDIModalProps) {
  // Mounted only while open, so every opening starts from a clean form.
  return props.show ? createPortal(<PDIWizard {...props} />, document.body) : null;
}

function PDIWizard({
  onClose,
  onSubmit,
  loading = false,
  usuarios = [],
  isAdmin = false,
  initialData,
}: CreatorPDIModalProps) {
  const { provincias, getLocalidadesByProvincia } = useProvinciasLocalidades();
  const steps: StepId[] = ['datos', 'tags', 'imagen', 'ubicacion'];
  if (isAdmin) steps.push('propietario');

  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState<PDIFormData>(() => ({ ...EMPTY_FORM, ...initialData }));
  const [error, setError] = useState<string | null>(null);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [manualOverride, setManualOverride] = useState(false);
  const [coordSource, setCoordSource] = useState<'full' | 'partial' | 'manual' | null>(null);

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const busy = submitting || loading;

  // The page behind cannot be reached with the keyboard while the dialog is open.
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    root.inert = true;
    return () => {
      root.inert = false;
    };
  }, []);

  useEffect(() => {
    const fetchTags = async () => {
      const response = await getTags();
      setAllTags(Array.isArray(response.data) ? (response.data as Tag[]) : []);
    };
    fetchTags();
  }, []);

  useGeocoding({
    calle: form.calle,
    altura: form.altura,
    localidad: form.localidadNombre,
    provincia: form.provinciaNombre,
    manualOverride,
    onCoordinates: (lat, lng) => {
      setForm((prev) => ({ ...prev, lat, lng }));
      setCoordSource('full');
    },
    onCoordinatesParcial: (lat, lng) => {
      setForm((prev) => ({ ...prev, lat, lng }));
      setCoordSource('partial');
    },
  });

  useReverseGeocoding({
    lat: form.lat,
    lng: form.lng,
    enabled: manualOverride,
    onAddress: ({ calle, altura, localidad, provincia }) => {
      setForm((prev) => ({
        ...prev,
        calle: calle ?? prev.calle,
        altura: altura ?? prev.altura,
        localidadNombre: localidad ?? prev.localidadNombre,
        provinciaNombre: provincia ?? prev.provinciaNombre,
      }));
    },
  });

  useEffect(() => {
    setManualOverride(false);
  }, [form.calle, form.altura, form.localidad, form.provincia]);

  let zoomLevel = 5;
  if (coordSource === 'manual' || coordSource === 'full') zoomLevel = 16;
  else if (coordSource === 'partial' && form.localidadNombre) zoomLevel = 11;
  else if (coordSource === 'partial' && form.provinciaNombre) zoomLevel = 7;

  const update = (changes: Partial<PDIFormData>) => {
    setForm((prev) => ({ ...prev, ...changes }));
    setError(null);
  };

  const handleImage = (file: File) => {
    update({ imagen: file });
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const goTo = (index: number) => {
    setError(null);
    setStepIndex(index);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found = stepError(step, form);
    setError(found);
    if (found) return;
    if (!isLast) {
      goTo(stepIndex + 1);
      return;
    }

    setSubmitting(true);
    try {
      const failure = await onSubmit(form);
      if (failure) setError(failure);
      else onClose();
    } finally {
      setSubmitting(false);
    }
  };

  // A plain user cannot own a point of interest.
  const creadores = usuarios.filter((u) => u.tipo === 'creador');

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdi-wizard-title"
        className="flex flex-col w-full max-w-lg max-h-[90vh] overflow-hidden bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700"
      >
        <div
          role="progressbar"
          aria-label="Avance"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={stepIndex + 1}
          className="h-1.5 shrink-0 bg-slate-200 dark:bg-slate-700"
        >
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
          />
        </div>

        <div className="flex items-start justify-between gap-4 px-6 pt-5">
          <div>
            <h2 id="pdi-wizard-title" className="text-lg font-bold text-slate-900 dark:text-white">
              Nuevo punto de interés
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Paso {stepIndex + 1} de {steps.length} · {STEP_TITLES[step]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Cerrar"
            className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* noValidate: every rule is reported by stepError, in one place. */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col min-h-0">
          <div className="min-h-0 overflow-y-auto px-6 py-4">
            {step === 'datos' && <DatosStep form={form} onChange={update} />}
            {step === 'tags' && <TagsStep form={form} onChange={update} tags={allTags} />}
            {step === 'imagen' && <ImagenStep preview={imagePreview} onSelect={handleImage} />}
            {step === 'ubicacion' && (
              <UbicacionStep
                form={form}
                onChange={update}
                provincias={provincias}
                localidades={getLocalidadesByProvincia(form.provincia)}
                zoomLevel={zoomLevel}
                onMapMove={(changes) => {
                  setManualOverride(true);
                  setCoordSource('manual');
                  update(changes);
                }}
                onManualOverride={setManualOverride}
              />
            )}
            {step === 'propietario' && <PropietarioStep form={form} onChange={update} creadores={creadores} />}
          </div>

          {error && (
            <p
              role="alert"
              className="mx-6 mb-2 px-4 py-2 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm"
            >
              {error}
            </p>
          )}

          <div className="flex gap-3 px-6 pb-6 pt-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => goTo(stepIndex - 1)}
                disabled={busy}
                className="flex-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
              >
                Atrás
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy ? 'Guardando...' : isLast ? 'Crear punto de interés' : 'Siguiente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
