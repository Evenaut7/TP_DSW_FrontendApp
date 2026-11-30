import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import type { PDIFormData } from '@/features/creator/CreatorPDIModal';
import { apiGet, createPDI, uploadImage, useApiGet } from '@/utils/api';
import { getErrorMessage, translateApiError } from '@/utils/errors';
import type { Localidad, PDI, Provincia, User } from '@/types';
import { usePDIDeletion } from './usePDIDeletion';

const PDI_ENDPOINT = '/api/puntosDeInteres';

/** Names the data the backend requires and the form still lacks. */
function missingFields(form: PDIFormData): string[] {
  const required: [boolean, string][] = [
    [Boolean(form.nombre.trim()), 'nombre'],
    [Boolean(form.descripcion.trim()), 'descripción'],
    [Boolean(form.calle.trim()), 'calle'],
    [Number.isInteger(Number(form.altura)) && Number(form.altura) > 0, 'altura'],
    [Number(form.localidad) > 0, 'localidad'],
    [Boolean(form.usuarioId), 'usuario creador'],
    [form.imagen instanceof File, 'imagen'],
  ];
  return required.filter(([ok]) => !ok).map(([, name]) => name);
}

/** Every point of interest, with the data the admin needs to filter, create and delete them. */
export function useAdminPDIs() {
  const deletePoint = usePDIDeletion();
  const { data, loading, error } = useApiGet<PDI[]>(PDI_ENDPOINT);
  const { data: localidades } = useApiGet<Localidad[]>('/api/localidades');
  const { data: usuarios } = useApiGet<NonNullable<User>[]>('/api/usuarios');
  const { data: provincias } = useApiGet<Provincia[]>('/api/provincias');
  const [pdis, setPdis] = useState<PDI[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setPdis(data);
  }, [data]);

  // A plain user cannot own a point of interest, so only creators are offered as owners.
  const creadores = (usuarios ?? []).filter((u) => u.tipo === 'creador');

  const handleCreate = async (form: PDIFormData): Promise<string | null> => {
    // Checked before uploading, so an incomplete form leaves no orphan image behind.
    const missing = missingFields(form);
    if (missing.length > 0 || !(form.imagen instanceof File)) {
      return `Completá estos datos: ${missing.join(', ')}`;
    }
    setSaving(true);
    try {
      const upload = await uploadImage(form.imagen);
      const imagen = upload.data?.nombreArchivo || upload.data?.filename;
      if (!upload.success || !imagen) throw new Error(upload.error || 'Error al subir la imagen');

      const result = await createPDI({
        nombre: form.nombre,
        descripcion: form.descripcion,
        calle: form.calle,
        altura: Number(form.altura),
        lat: form.lat,
        lng: form.lng,
        localidad: Number(form.localidad),
        privado: Boolean(form.privado),
        imagen,
        usuario: form.usuarioId,
        tags: form.tags,
      });
      if (!result.success) {
        throw new Error(translateApiError(result.error, { fallback: 'Error al crear el PDI' }));
      }

      const refreshed = await apiGet<PDI[]>(PDI_ENDPOINT);
      if (refreshed.success && refreshed.data) setPdis(refreshed.data);
      toast.success('PDI creado correctamente');
      return null;
    } catch (err) {
      return getErrorMessage(err, 'Error al crear el PDI');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pdi: PDI) => {
    const result = await deletePoint(pdi);
    if (result.status === 'failed') toast.error(result.message);
    if (result.status !== 'deleted') return;
    setPdis((prev) => prev.filter((p) => p.id !== pdi.id));
    toast.success('PDI eliminado correctamente');
  };

  const provinciasConId = (provincias ?? []).flatMap(({ id, nombre }) => (id ? [{ id, nombre }] : []));

  // The locality list carries each province as an id or as an object.
  const getLocalidadesByProvincia = (provinciaId: number) =>
    (localidades ?? []).flatMap(({ id, nombre, provincia }) => {
      const propia = typeof provincia === 'object' ? provincia?.id : provincia;
      return id && propia === provinciaId ? [{ id, nombre }] : [];
    });

  return {
    pdis,
    provincias: provinciasConId,
    getLocalidadesByProvincia,
    creadores,
    loading,
    error,
    saving,
    handleCreate,
    handleDelete,
  };
}
