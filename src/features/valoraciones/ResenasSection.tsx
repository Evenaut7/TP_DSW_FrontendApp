import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Star } from 'lucide-react';
import { useUser } from '@/features/user';
import { useAuthPrompt } from '@/features/auth';
import { useConfirm } from '@/context/useConfirm';
import { apiDelete, apiGet, apiPost, apiPut } from '@/utils/api';
import type { Valoracion } from '@/types';

const API = '/api/valoraciones';
const MAX_COMENTARIO = 255; // Same limit as the backend schema.
const ESTRELLAS = [1, 2, 3, 4, 5];

type ResenasSectionProps = {
  pdiId: number;
  /** Receives every freshly loaded list, so the page can keep its average and count up to date. */
  onLoaded: (resumen: { pdiId: number; resenas: Valoracion[] }) => void;
};

const autorId = (resena: Valoracion) =>
  typeof resena.usuario === 'object' ? resena.usuario.id : resena.usuario;

const autorNombre = (resena: Valoracion) =>
  (typeof resena.usuario === 'object' && resena.usuario.nombre) || 'Usuario';

// The stored value is a plain date: formatting it in UTC keeps the day from shifting.
const formatFecha = (value: string) =>
  new Date(value).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });

function EstrellasFijas({ cantidad }: { cantidad: number }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${cantidad} de 5 estrellas`}>
      {ESTRELLAS.map((n) => (
        <Star key={n} className="w-4 h-4" stroke="none" fill={n <= cantidad ? '#F6B40E' : 'gray'} />
      ))}
    </div>
  );
}

const ResenasSection = ({ pdiId, onLoaded }: ResenasSectionProps) => {
  const { user } = useUser();
  const { openLogin } = useAuthPrompt();
  const confirm = useConfirm();

  const [resenas, setResenas] = useState<Valoracion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const response = await apiGet<Valoracion[]>(`${API}?puntoDeInteres=${pdiId}`);
    if (response.success && Array.isArray(response.data)) {
      setResenas(response.data);
      setLoadError(false);
      onLoaded({ pdiId, resenas: response.data });
    } else {
      setLoadError(true);
    }
    setLoading(false);
  }, [pdiId, onLoaded]);

  useEffect(() => {
    load();
  }, [load]);

  // A half written review does not survive a change of session.
  useEffect(() => {
    setFormOpen(false);
    setError('');
  }, [user?.id]);

  const propia = user ? resenas.find((resena) => autorId(resena) === user.id) : undefined;

  const openForm = (resena?: Valoracion) => {
    setEditingId(resena?.id ?? null);
    setEstrellas(resena?.cantEstrellas ?? 0);
    setComentario(resena?.comentario ?? '');
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const texto = comentario.trim();
    if (!estrellas) return setError('Elegí una cantidad de estrellas.');
    if (!texto) return setError('Escribí un comentario.');

    setSaving(true);
    setError('');
    const body = { cantEstrellas: estrellas, comentario: texto };
    const response = editingId
      ? await apiPut(`${API}/${editingId}`, body)
      : await apiPost(API, { ...body, puntoDeInteres: pdiId });

    if (response.success) {
      setFormOpen(false);
      await load();
    } else {
      setError(response.error || 'No se pudo guardar la reseña.');
    }
    setSaving(false);
  };

  const handleDelete = async (resena: Valoracion) => {
    const confirmed = await confirm({
      title: 'Eliminar reseña',
      message: '¿Estás seguro que querés eliminar esta reseña?',
      confirmText: 'Eliminar',
      variant: 'danger',
    });
    if (!confirmed) return;

    setSaving(true);
    setError('');
    const response = await apiDelete(`${API}/${resena.id}`);
    if (response.success) {
      if (editingId === resena.id) setFormOpen(false);
      await load();
    } else {
      setError(response.error || 'No se pudo eliminar la reseña.');
    }
    setSaving(false);
  };

  const canWrite = !loading && !loadError && !propia && !formOpen;

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          Reseñas
        </h2>
        {canWrite && (
          <button
            type="button"
            onClick={() => (user ? openForm() : openLogin())}
            className="h-11 px-5 rounded-full bg-primary text-white font-semibold text-sm hover:bg-accent transition-colors"
          >
            Escribir reseña
          </button>
        )}
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 space-y-4"
        >
          <div className="flex gap-1" role="group" aria-label="Cantidad de estrellas">
            {ESTRELLAS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setEstrellas(n)}
                aria-label={`${n} estrella${n !== 1 ? 's' : ''}`}
                aria-pressed={estrellas === n}
                className="p-1"
              >
                <Star className="w-7 h-7" stroke="none" fill={n <= estrellas ? '#F6B40E' : 'gray'} />
              </button>
            ))}
          </div>
          <textarea
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            maxLength={MAX_COMENTARIO}
            rows={3}
            aria-label="Comentario"
            placeholder="Contá cómo fue tu visita"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-3 text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {comentario.length}/{MAX_COMENTARIO}
            </span>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setError('');
                }}
                disabled={saving}
                className="px-4 py-2 rounded-lg font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg font-medium text-white bg-primary hover:bg-accent disabled:opacity-50"
              >
                {saving ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Cargando reseñas…</p>
      ) : loadError ? (
        <p role="alert" className="text-sm text-slate-500 dark:text-slate-400">
          No se pudieron cargar las reseñas.{' '}
          <button type="button" onClick={load} className="underline">
            Reintentar
          </button>
        </p>
      ) : resenas.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Todavía no hay reseñas.</p>
      ) : (
        <ul className="space-y-3">
          {resenas.map((resena) => {
            const esPropia = resena === propia;
            return (
              <li
                key={resena.id}
                className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 space-y-2"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <EstrellasFijas cantidad={resena.cantEstrellas} />
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {esPropia ? 'Vos' : autorNombre(resena)}
                  </span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {formatFecha(resena.fechaHora)}
                  </span>
                  <div className="ml-auto flex gap-3 text-sm font-medium">
                    {esPropia && (
                      <button
                        type="button"
                        onClick={() => openForm(resena)}
                        disabled={saving}
                        className="text-primary disabled:opacity-50"
                      >
                        Editar
                      </button>
                    )}
                    {(esPropia || user?.tipo === 'admin') && (
                      <button
                        type="button"
                        onClick={() => handleDelete(resena)}
                        disabled={saving}
                        className="text-red-600 dark:text-red-400 disabled:opacity-50"
                      >
                        Borrar
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap break-words">
                  {resena.comentario}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default ResenasSection;
