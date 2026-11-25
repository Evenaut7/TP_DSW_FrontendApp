import { useRef, useState } from 'react';
import { X, Check, MapPin, Loader2 } from 'lucide-react';
import { z } from 'zod';
import { uploadImage, createLocalidad } from '@/utils/api';
import { showSuccess, showValidationError } from '@/utils/notifications';
import { translateApiError } from '@/utils/errors';
import { searchLocalidadCandidates, type GeoCandidate } from '@/utils/geocoding';
import MapSelector from '@/components/map/MapSelector';

// ==================== SCHEMA ZOD (espejo del backend) ====================

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];

const localidadFormSchema = z.object({
  nombre: z
    .string()
    .min(1, 'El nombre no puede estar vacío')
    .max(255, 'El nombre no puede superar los 255 caracteres'),

  descripcion: z
    .string()
    .max(1024, 'La descripción no puede superar los 1024 caracteres')
    .optional(),

  // Required, like in the backend schema: a localidad without coordinates cannot be shown on the map.
  lat: z
    .number({ message: 'Elegí la ubicación de la localidad' })
    .min(-90, 'Latitud mínima: -90')
    .max(90, 'Latitud máxima: 90'),

  lng: z
    .number({ message: 'Elegí la ubicación de la localidad' })
    .min(-180, 'Longitud mínima: -180')
    .max(180, 'Longitud máxima: 180'),

  imagen: z
    .instanceof(File)
    .refine(
      (f) => ALLOWED_IMAGE_TYPES.includes(f.type),
      'Solo se permiten imágenes JPG o PNG',
    )
    .optional(),
});

type FormErrors = Partial<
  Record<keyof z.infer<typeof localidadFormSchema>, string>
>;

// ==================== PROPS ====================

interface Props {
  show: boolean;
  onHide: () => void;
  provinciaId: number;
  provinciaNombre: string;
  onLocalidadCreada?: () => void;
}

// ==================== ESTILOS ====================

const inputCls = (hasError?: boolean) =>
  `w-full px-3 py-2 rounded-lg border text-sm focus:outline-none transition-colors bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 ${
    hasError
      ? 'border-red-400 dark:border-red-500 focus:border-red-400'
      : 'border-slate-200 dark:border-slate-600 focus:border-primary'
  }`;

const labelCls =
  'block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1';

// ==================== COMPONENTE ====================

const CreateLocalidadModal: React.FC<Props> = ({
  show,
  onHide,
  provinciaId,
  provinciaNombre,
  onLocalidadCreada,
}) => {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [imagen, setImagen] = useState<File | null>(null);
  const [lat, setLat] = useState<number | undefined>(undefined);
  const [lng, setLng] = useState<number | undefined>(undefined);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [candidates, setCandidates] = useState<GeoCandidate[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  // Only the latest search may update the state (the user can blur the field several times).
  const searchRequest = useRef(0);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  const resetAll = () => {
    setNombre('');
    setDescripcion('');
    setImagen(null);
    setLat(undefined);
    setLng(undefined);
    setGeoError('');
    setCandidates([]);
    setSelectedCandidateId(null);
    setShowMap(false);
    setErrors({});
  };

  const handleClose = () => {
    resetAll();
    onHide();
  };

  // ==================== GEOCODING ====================
  // Structured search (city + province): the province really filters the results.
  // If several places match, the user picks one; if none match, the map is offered.

  const selectCandidate = (c: GeoCandidate) => {
    setLat(c.lat);
    setLng(c.lng);
    setSelectedCandidateId(c.id);
    setErrors((prev) => ({ ...prev, lat: undefined, lng: undefined }));
  };

  const clearLocation = () => {
    setLat(undefined);
    setLng(undefined);
    setSelectedCandidateId(null);
  };

  const fetchCoords = async (localidadNombre: string) => {
    if (!localidadNombre.trim()) return;

    const requestId = ++searchRequest.current;
    setGeoLoading(true);
    setGeoError('');

    try {
      const found = await searchLocalidadCandidates(localidadNombre, provinciaNombre);
      if (requestId !== searchRequest.current) return;

      setCandidates(found);
      if (found.length === 0) {
        clearLocation();
        setGeoError(`No encontramos "${localidadNombre.trim()}" en ${provinciaNombre}. Elegí la ubicación en el mapa.`);
        setShowMap(true);
      } else if (found.length === 1) {
        selectCandidate(found[0]);
      } else {
        clearLocation();
      }
    } catch {
      if (requestId !== searchRequest.current) return;
      setGeoError('No se pudo consultar la ubicación. Elegila en el mapa.');
      setShowMap(true);
    } finally {
      if (requestId === searchRequest.current) setGeoLoading(false);
    }
  };

  // Called by the map (click or drag): the picked point replaces any list selection.
  const handleMapLat = (value: number) => {
    setLat(parseFloat(value.toFixed(6)));
    setSelectedCandidateId(null);
    setErrors((prev) => ({ ...prev, lat: undefined }));
  };
  const handleMapLng = (value: number) => {
    setLng(parseFloat(value.toFixed(6)));
    setSelectedCandidateId(null);
    setErrors((prev) => ({ ...prev, lng: undefined }));
  };

  // ==================== IMAGEN ====================

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;

    if (file && !ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        imagen: 'Solo se permiten imágenes JPG o PNG',
      }));
      setImagen(null);
      e.target.value = '';
      return;
    }

    setErrors((prev) => ({ ...prev, imagen: undefined }));
    setImagen(file);
  };

  // ==================== VALIDACIÓN Y SUBMIT ====================

  const validate = (): boolean => {
    const result = localidadFormSchema.safeParse({
      nombre,
      descripcion: descripcion.trim() || undefined,
      lat,
      lng,
      imagen: imagen ?? undefined,
    });

    if (result.success) {
      setErrors({});
      return true;
    }

    const fieldErrors: FormErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof FormErrors;
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    setErrors(fieldErrors);
    return false;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      showValidationError('Revisá los campos marcados en rojo');
      return;
    }
    // validate() guarantees both coordinates; this narrows the types for the payload.
    if (lat === undefined || lng === undefined) return;

    setLoading(true);
    try {
      let imagenFilename: string | undefined = undefined;

      if (imagen) {
        const uploadResult = await uploadImage(imagen);
        if (uploadResult.success && uploadResult.data) {
          imagenFilename = uploadResult.data.filename ?? undefined;
        } else {
          throw new Error(uploadResult.error || 'Error al subir la imagen');
        }
      }

      const result = await createLocalidad({
        nombre: nombre.trim(),
        ...(descripcion.trim() && { descripcion: descripcion.trim() }),
        lat,
        lng,
        ...(imagenFilename && { imagen: imagenFilename }),
        provincia: provinciaId,
      });

      if (!result.success) {
        showValidationError(
          translateApiError(result.error, {
            fallback: 'Error al crear la localidad',
            details: result.details,
          }),
        );
        return;
      }

      showSuccess('Localidad creada correctamente');
      resetAll();
      onHide();
      onLocalidadCreada?.();
    } catch (err) {
      showValidationError(
        err instanceof Error ? err.message : 'Error desconocido',
      );
    } finally {
      setLoading(false);
    }
  };

  // ==================== RENDER ====================

  if (!show) return null;

  const coordsFound = lat !== undefined && lng !== undefined;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 shrink-0">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg">
              Nueva localidad
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {provinciaNombre}
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5">
          {/* Nombre */}
          <div>
            <label className={labelCls}>
              Nombre <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                onBlur={(e) => fetchCoords(e.target.value)}
                className={`${inputCls(!!errors.nombre)} ${geoLoading ? 'pr-9' : ''}`}
                placeholder="Ej: Rosario"
                autoFocus
              />
              {geoLoading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-slate-400" />
              )}
            </div>
            {errors.nombre && (
              <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                {errors.nombre}
              </p>
            )}
            {geoError && !errors.nombre && (
              <p className="mt-1 text-xs text-amber-500 dark:text-amber-400">
                {geoError}
              </p>
            )}
          </div>

          {/* Descripción */}
          <div>
            <label className={labelCls}>Descripción</label>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className={`${inputCls(!!errors.descripcion)} resize-none`}
              rows={3}
              placeholder="Descripción opcional..."
            />
            {errors.descripcion && (
              <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                {errors.descripcion}
              </p>
            )}
          </div>

          {/* Imagen */}
          <div>
            <label className={labelCls}>
              Imagen{' '}
              <span className="font-normal text-slate-400">(JPG o PNG)</span>
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleImageChange}
              className={`${inputCls(!!errors.imagen)} file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer`}
            />
            {errors.imagen && (
              <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                {errors.imagen}
              </p>
            )}
          </div>

          {/* Ubicación */}
          <div>
            <label className={labelCls}>
              <MapPin className="inline w-3.5 h-3.5 mr-1 -mt-0.5" />
              Ubicación <span className="text-red-400">*</span>
            </label>

            {candidates.length > 1 && (
              <div className="mb-3 space-y-1.5" role="radiogroup" aria-label="Resultados de la búsqueda">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Encontramos varias coincidencias. Elegí la correcta:
                </p>
                {candidates.map((c) => (
                  <label
                    key={c.id}
                    className={`flex items-start gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedCandidateId === c.id
                        ? 'border-primary bg-primary/5 text-slate-800 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="localidad-candidate"
                      checked={selectedCandidateId === c.id}
                      onChange={() => selectCandidate(c)}
                      className="mt-0.5"
                    />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <input
                readOnly
                value={lat !== undefined ? lat : ''}
                placeholder="Latitud"
                className={`${inputCls(!!errors.lat)} bg-slate-50 dark:bg-slate-700/50 cursor-not-allowed text-slate-500 dark:text-slate-400`}
              />
              <input
                readOnly
                value={lng !== undefined ? lng : ''}
                placeholder="Longitud"
                className={`${inputCls(!!errors.lng)} bg-slate-50 dark:bg-slate-700/50 cursor-not-allowed text-slate-500 dark:text-slate-400`}
              />
            </div>
            {(errors.lat || errors.lng) && (
              <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                {errors.lat ?? errors.lng}
              </p>
            )}
            {coordsFound && (
              <div className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-medium">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                Ubicación seleccionada: {lat}, {lng}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className="mt-3 text-xs font-semibold text-primary hover:underline"
            >
              {showMap ? 'Ocultar mapa' : 'Elegir ubicación en el mapa'}
            </button>
            {showMap && (
              <div className="relative isolate z-0 mt-2 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-600">
                <MapSelector
                  latitud={lat}
                  longitud={lng}
                  setLatitud={handleMapLat}
                  setLongitud={handleMapLng}
                  setManualOverride={() => {}}
                  zoomLevel={12}
                />
                <p className="px-3 py-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50">
                  Hacé clic en el mapa o arrastrá el marcador para ajustar el punto.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-700 shrink-0">
          <button
            onClick={handleClose}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-white text-sm font-semibold hover:bg-accent transition-colors disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            {loading ? 'Guardando...' : 'Guardar localidad'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateLocalidadModal;
