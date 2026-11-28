import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useConfirm } from '@/context/useConfirm';
import type { PDIFormData } from '@/features/creator/CreatorPDIModal';
import { apiGet, createPDI, deleteImage, deletePDI, uploadImage, useApiGet } from '@/utils/api';
import { getErrorMessage, translateApiError } from '@/utils/errors';
import type { Localidad, PDI, Provincia, User } from '@/types';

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
  const confirm = useConfirm();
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

  const handleCreate = async (form: PDIFormData): Promise<boolean> => {
    // Checked before uploading, so an incomplete form leaves no orphan image behind.
    const missing = missingFields(form);
    if (missing.length > 0 || !(form.imagen instanceof File)) {
      toast.error(`Completá estos datos: ${missing.join(', ')}`);
      return false;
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
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Error al crear el PDI'));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pdi: PDI) => {
    const confirmed = await confirm({
      title: 'Eliminar punto de interés',
      message: `¿Estás seguro que querés eliminar el PDI "${pdi.nombre}"?`,
      confirmText: 'Eliminar',
      variant: 'danger',
    });
    if (!confirmed) return;

    const result = await deletePDI(pdi.id);
    if (!result.success) {
      toast.error(translateApiError(result.error, { fallback: 'Error al eliminar el PDI' }));
      return;
    }
    // The image goes last, so a rejected delete does not leave the point without it.
    await deleteImage(pdi.imagen);
    setPdis((prev) => prev.filter((p) => p.id !== pdi.id));
    toast.success('PDI eliminado correctamente');
  };

  // The locality list only carries the province id, so its name is looked up to tell namesakes apart.
  const opcionesLocalidad = (localidades ?? [])
    .map(({ id, nombre, provincia }) => {
      const provinciaId = typeof provincia === 'object' ? provincia?.id : provincia;
      const nombreProvincia = provincias?.find((p) => p.id === provinciaId)?.nombre;
      return { id, label: nombreProvincia ? `${nombre} (${nombreProvincia})` : nombre };
    })
    .sort((a, b) => a.label.localeCompare(b.label));

  return { pdis, opcionesLocalidad, creadores, loading, error, saving, handleCreate, handleDelete };
}
