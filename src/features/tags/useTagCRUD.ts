import { useState, useEffect } from 'react';
import type { Tag, TipoTag } from '@/types';
import * as api from '@/utils/api';
import { useConfirm } from '@/context/useConfirm';
import { showValidationError } from '@/utils/notifications';
import { translateApiError } from '@/utils/errors';

export type { Tag, TipoTag };

export function useTagCRUD() {
    const confirm = useConfirm();
    const [tags, setTags] = useState<Tag[]>([]);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editNombre, setEditNombre] = useState('');
    const [editTipo, setEditTipo] = useState<TipoTag>('Evento');
    const [addingNew, setAddingNew] = useState(false);
    const [nuevoNombre, setNuevoNombre] = useState('');
    const [nuevoTipo, setNuevoTipo] = useState<TipoTag>('Evento');

    const fetchTags = async () => {
        const response = await api.getTags();
        if (response.success && response.data) {
            setTags(response.data as Tag[]);
        } else {
            showValidationError(translateApiError(response.error, { fallback: 'Error al cargar tags', details: response.details }));
        }
    };

    useEffect(() => {
        fetchTags();
    }, []);

  // Editar
    const handleEdit = (tag: Tag) => {
        setEditingId(tag.id!);
        setEditNombre(tag.nombre);
        setEditTipo(tag.tipo);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setEditNombre('');
        setEditTipo('Evento');
    };

    const handleUpdate = async (id: number) => {
        if (!editNombre.trim()) {
            showValidationError('El nombre no puede estar vacío');
            return;
        }
        if (!editTipo) {
            showValidationError('Debe seleccionar un tipo');
            return;
        }
        
        const response = await api.updateTag(id, { nombre: editNombre, tipo: editTipo });
        if (response.success) {
            setEditingId(null);
            setEditNombre('');
            setEditTipo('Evento');
            fetchTags();
        } else {
            showValidationError(translateApiError(response.error, { fallback: 'Error al actualizar el tag', details: response.details }));
        }
    };

    // Eliminar
    const handleDelete = async (id?: number, nombre?: string) => {
        if (!id) return;
        const confirmed = await confirm({
            title: 'Eliminar tag',
            message: `¿Estás seguro que querés eliminar el tag "${nombre}"?`,
            confirmText: 'Eliminar',
            variant: 'danger',
        });
        if (!confirmed) return;

        const response = await api.deleteTag(id);
        if (response.success) {
            fetchTags();
        } else {
            showValidationError(
                translateApiError(response.error, {
                    fallback: 'No se pudo eliminar el tag',
                    dependents: 'puntos de interés o eventos asociados',
                    details: response.details,
                }),
            );
        }
    };

    // Agregar nueva
    const handleCreate = async () => {
        if (!nuevoNombre.trim()) {
            showValidationError('El nombre no puede estar vacío');
            return;
        }
        if (!nuevoTipo) {
            showValidationError('Debe seleccionar un tipo');
            return;
        }

        const response = await api.createTag({ nombre: nuevoNombre, tipo: nuevoTipo });
        if (response.success) {
            setNuevoNombre('');
            setNuevoTipo('Evento');
            setAddingNew(false);
            fetchTags();
        } else {
            showValidationError(translateApiError(response.error, { fallback: 'Error al agregar el tag', details: response.details }));
        }
    };

    return {
        tags,
        editingId,
        editNombre,
        editTipo,
        addingNew,
        nuevoNombre,
        nuevoTipo,
        setEditNombre,
        setEditTipo,
        setAddingNew,
        setNuevoNombre,
        setNuevoTipo,
        handleEdit,
        handleCancelEdit,
        handleUpdate,
        handleDelete,
        handleCreate,
    };
}
