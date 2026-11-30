import { useState, useEffect } from 'react';
import { Pencil, Trash2, UserPlus, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/layout/Navbar';
import { useAuthAdmin } from '@/features/auth';
import RedirectScreen from '@/components/layout/RedirectScreen';
import PageHeader from '@/components/ui/PageHeader';
import SearchInput from '@/components/ui/SearchInput';
import { matchesSearch } from '@/utils/search';
import { useUser } from '@/features/user';
import PantallaDeCarga from '@/components/ui/PantallaDeCarga';
import PantallaDeError from '@/components/ui/PantallaDeError';
import { useApiGet, apiGet, apiDelete } from '@/utils/api';
import UsuarioFormModal, { type Usuario } from './UsuarioFormModal';
import { ownedPdisMessage } from './ownedPdis';
import { translateApiError } from '@/utils/errors';

function ConfirmDeleteModal({
    usuario,
    onConfirm,
    onCancel,
    loading,
    error,
}: {
    usuario: Usuario;
    onConfirm: () => void;
    onCancel: () => void;
    loading: boolean;
    error: string | null;
}) {
    const blockedReason = ownedPdisMessage(usuario.puntosDeInteres);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 p-8 max-w-sm w-full mx-4 flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                    <Trash2 className="w-6 h-6 text-red-500" />
                </div>
                <div className="text-center">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        {blockedReason ? 'No es posible eliminar el usuario' : '¿Eliminar usuario?'}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {blockedReason ? '' : 'Estás por eliminar a '}
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {usuario.nombre}
                        </span>
                        {blockedReason ? `: ${blockedReason}` : '. Esta acción no se puede deshacer.'}
                    </p>
                </div>
                {error && (
                    <p
                        role="alert"
                        className="w-full px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm"
                    >
                        {error}
                    </p>
                )}
                <div className="flex gap-3 w-full">
                    <button
                        onClick={onCancel}
                        disabled={loading}
                        className="flex-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                    >
                        {blockedReason ? 'Entendido' : 'Cancelar'}
                    </button>
                    {!blockedReason && (
                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            className="flex-1 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                        >
                            {loading ? 'Eliminando...' : 'Sí, eliminar'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

const etiquetaDeTipo = ({ tipo, tipoCreador }: Usuario) => {
    if (tipo === 'admin') return 'Administrador';
    if (tipo === 'usuario') return 'Cliente';
    return tipoCreador === 'municipal' ? 'Creador municipal' : 'Creador privado';
};

const CrudUsuarios = () => {
    const { isAdmin, loading: loadingAuth } = useAuthAdmin();
    const { user, refreshUser } = useUser();
    const [busqueda, setBusqueda] = useState('');
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [confirmUsuario, setConfirmUsuario] = useState<Usuario | null>(null);
    // undefined: form closed; null: creating; a user: editing it.
    const [formUsuario, setFormUsuario] = useState<Usuario | null | undefined>(undefined);

    const {
        data: usuarios,
        loading: loadingUsuarios,
        error: errorUsuarios,
    } = useApiGet<Usuario[]>('/api/usuarios');

    const [listaUsuarios, setListaUsuarios] = useState<Usuario[]>([]);

    useEffect(() => {
        if (usuarios) setListaUsuarios(usuarios);
    }, [usuarios]);

    const closeDelete = () => {
        setConfirmUsuario(null);
        setDeleteError(null);
    };

    const handleDelete = async (usuario: Usuario) => {
        const { id } = usuario;
        setDeletingId(id);
        setDeleteError(null);

        // Checked again right before deleting: a delete the database rejects has already
        // removed the user's favourites, agenda and reviews in the backend.
        const current = await apiGet<Usuario>(`/api/usuarios/${id}`);
        if (!current.success || !current.data) {
            setDeleteError('No fue posible comprobar los datos del usuario. Intenta de nuevo.');
        } else if (current.data.puntosDeInteres?.length) {
            const updated = { ...usuario, puntosDeInteres: current.data.puntosDeInteres };
            setListaUsuarios((prev) => prev.map((u) => (u.id === id ? updated : u)));
            setConfirmUsuario(updated);
        } else {
            const res = await apiDelete(`/api/usuarios/${id}`);
            if (res.success) {
                setListaUsuarios((prev) => prev.filter((u) => u.id !== id));
                closeDelete();
                toast.success('Usuario eliminado');
            } else {
                // Database errors arrive as raw SQL, which is not meant for the screen.
                setDeleteError(
                    translateApiError(res.error, {
                        fallback: 'Error al eliminar el usuario',
                        dependents: 'datos asociados',
                        details: res.details,
                    }),
                );
            }
        }
        setDeletingId(null);
    };

    const handleSaved = async (saved: Usuario) => {
        const isNew = formUsuario === null;
        setListaUsuarios((prev) =>
            // The save response omits relations, so the listed ones are kept.
            isNew ? [...prev, saved] : prev.map((u) => (u.id === saved.id ? { ...u, ...saved } : u)),
        );
        setFormUsuario(undefined);
        toast.success(isNew ? 'Usuario creado' : 'Usuario actualizado');
        // Editing the own account changes what the navbar shows.
        if (saved.id === user?.id) await refreshUser();
    };

    const usuariosFiltrados = listaUsuarios.filter((u) =>
        matchesSearch(busqueda, u.nombre, u.gmail),
    );

    // Refreshing the own account re-runs the admin check; keep the page once it already passed.
    if ((loadingAuth && !isAdmin) || loadingUsuarios)
        return <PantallaDeCarga mensaje="usuarios" />;

    // Checked first: the list request fails for anyone who is not an admin.
    if (!user || isAdmin === false) return <RedirectScreen />;

    if (errorUsuarios)
        return <PantallaDeError mensaje="Error al cargar usuarios" error={errorUsuarios} />;

    return (
        <div className="page-background">
            <div inert={formUsuario !== undefined || confirmUsuario !== null}>
                <Navbar />
            </div>

            {confirmUsuario && (
                <ConfirmDeleteModal
                    usuario={confirmUsuario}
                    onConfirm={() => handleDelete(confirmUsuario)}
                    onCancel={closeDelete}
                    loading={deletingId === confirmUsuario.id}
                    error={deleteError}
                />
            )}

            {formUsuario !== undefined && (
                <UsuarioFormModal
                    key={formUsuario?.id ?? 'new'}
                    usuario={formUsuario}
                    isOwnAccount={formUsuario !== null && formUsuario.id === user.id}
                    onClose={() => setFormUsuario(undefined)}
                    onSaved={handleSaved}
                />
            )}

            {/* Keeps keyboard focus out of the page while a modal is open. */}
            <div
                inert={formUsuario !== undefined || confirmUsuario !== null}
                className="max-w-4xl mx-auto px-4 pt-32 pb-16 space-y-6"
            >
                <PageHeader
                    title="Usuarios" icon={Users}
                    summary={`${listaUsuarios.length} usuarios registrados`}
                    matches={usuariosFiltrados.length !== listaUsuarios.length ? usuariosFiltrados.length : undefined}
                >
                    <div className="flex items-center gap-3 flex-wrap">
                        <SearchInput value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o email" />
                        <button
                            onClick={() => setFormUsuario(null)}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-colors"
                        >
                            <UserPlus className="w-4 h-4" />
                            Nuevo usuario
                        </button>
                    </div>
                </PageHeader>

                {busqueda && usuariosFiltrados.length === 0 && (
                    <div className="text-center py-8 text-slate-500 dark:text-slate-400 text-sm">
                        No se encontraron usuarios para "{busqueda}"
                    </div>
                )}

                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-md border border-slate-200 dark:border-slate-700 overflow-hidden">
                    {/* Same behaviour as the other tables: the ID is dropped first, then it scrolls horizontally. */}
                    <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-sm">
                        <thead>
                            <tr className="border-b-2 border-slate-200 dark:border-slate-600 bg-slate-100 dark:bg-slate-700/60">
                                <th className="hidden sm:table-cell text-left px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-16">
                                    ID
                                </th>
                                <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Nombre
                                </th>
                                <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Email
                                </th>
                                <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Tipo
                                </th>
                                <th className="text-right px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Acciones
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-600">
                            {usuariosFiltrados.map((u) => (
                                <tr
                                    key={u.id}
                                    className="even:bg-slate-50 dark:even:bg-slate-700/50 hover:bg-primary/5 dark:hover:bg-primary/10 transition-colors"
                                >
                                    <td className="hidden sm:table-cell px-6 py-4 text-slate-400 dark:text-slate-500 font-mono text-xs">
                                        {u.id}
                                    </td>
                                    <td className="px-6 py-4 text-slate-800 dark:text-slate-100 font-medium">
                                        {u.nombre}
                                    </td>
                                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400">
                                        {u.gmail}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                      ${u.tipo === 'admin'
                                                ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                                                : u.tipo === 'creador'
                                                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                            }`}>
                                            {etiquetaDeTipo(u)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center justify-end gap-1">
                                            <button
                                                onClick={() => setFormUsuario(u)}
                                                className="p-2 rounded-full hover:bg-primary/10 text-slate-400 hover:text-primary transition-colors"
                                                title="Editar"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => setConfirmUsuario(u)}
                                                disabled={u.id === user.id}
                                                className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-400"
                                                title={u.id === user.id ? 'No es posible eliminar la cuenta propia' : 'Eliminar'}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CrudUsuarios;