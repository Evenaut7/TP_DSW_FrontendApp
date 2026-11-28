import { getErrorMessage, translateApiError } from '@/utils/errors';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@/features/user';
import { useCreatorPDI } from '@/features/creator/useCreatorPDI';
import { uploadImage, createPDI, updatePDI } from '@/utils/api';
import type { PDI } from '@/types';
import type { PDIFormData } from '@/features/creator/CreatorPDIModal';
import { usePDIDeletion } from '@/features/pdi/usePDIDeletion';

export function useCreatorDashboard() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { pdiList, loading, error, refetch } = useCreatorPDI();

  const [showPDIModal, setShowPDIModal] = useState(false);
  const [editingPDI, setEditingPDI] = useState<PDI | null>(null);
  const deletePoint = usePDIDeletion();
  const [showResult, setShowResult] = useState(false);
  const [resultSuccess, setResultSuccess] = useState(false);
  const [resultMessage, setResultMessage] = useState('');
  const [submittingPDI, setSubmittingPDI] = useState(false);

  const handlePDISubmit = async (data: PDIFormData): Promise<string | null> => {
    if (!user) return 'Debes iniciar sesión para guardar el punto de interés';
    setSubmittingPDI(true);

    try {
      let imagenNombre = '';

      if (data.imagen instanceof File) {
        const imagenAnterior = editingPDI?.imagen || undefined;
        const uploadRes = await uploadImage(data.imagen, imagenAnterior);

        if (!uploadRes.success || !uploadRes.data) {
          throw new Error(uploadRes.error || 'Error al subir la imagen');
        }
        imagenNombre = uploadRes.data.nombreArchivo || uploadRes.data.filename || '';
      } else if (typeof data.imagen === 'string') {
        imagenNombre = data.imagen;
      }

      const payload = {
        nombre: data.nombre,
        descripcion: data.descripcion,
        calle: data.calle,
        altura: Number(data.altura),
        lat: data.lat,
        lng: data.lng,
        localidad: Number(data.localidad),
        privado: Boolean(data.privado),
        imagen: imagenNombre,
        usuario: user.id,
        tags: data.tags,
      };

      const result = editingPDI ? await updatePDI(editingPDI.id, payload) : await createPDI(payload);

      if (!result.success) {
        return translateApiError(result.error, { fallback: 'Error al guardar el PDI' });
      }

      setResultSuccess(true);
      setResultMessage(editingPDI ? 'PDI actualizado correctamente' : 'PDI creado correctamente');
      setShowResult(true);
      setEditingPDI(null);
      await refetch();
      return null;
    } catch (err) {
      return getErrorMessage(err, 'Error al guardar el PDI');
    } finally {
      setSubmittingPDI(false);
    }
  };

  const handleDeleteClick = async (pdi: PDI) => {
    const result = await deletePoint(pdi);
    if (result.status === 'cancelled') return;
    const deleted = result.status === 'deleted';
    setResultSuccess(deleted);
    setResultMessage(result.status === 'failed' ? result.message : 'PDI eliminado correctamente');
    setShowResult(true);
    if (deleted) await refetch();
  };

  const handleCreatePDI = () => {
    setEditingPDI(null);
    setShowPDIModal(true);
  };

  const handleEditPDI = (pdi: PDI) => {
    navigate(`/editPDI/${pdi.id}`);
  };

  const handleAddEvent = (pdi: PDI) => {
    navigate(`/creator/pdi/${pdi.id}/events`, {
      state: { from: '/creator' },
    });
  };

  const closePDIModal = () => {
    setShowPDIModal(false);
    setEditingPDI(null);
  };
  const closeResultModal = () => setShowResult(false);

  return {
    user,
    pdiList,
    loading,
    error,
    showPDIModal,
    editingPDI,
    showResult,
    resultSuccess,
    resultMessage,
    submittingPDI,
    handlePDISubmit,
    handleDeleteClick,
    handleCreatePDI,
    handleEditPDI,
    handleAddEvent,
    closePDIModal,
    closeResultModal,
  };
}
