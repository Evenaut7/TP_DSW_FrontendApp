import { useState, type FormEvent } from 'react';
import { X, Loader2 } from 'lucide-react';
import { z } from 'zod';
import { apiGet, apiPost, apiPut } from '@/utils/api';
import type { TipoCreador, TipoUsuario } from '@/types';
import { useProvinciasLocalidades } from '@/features/localidades';
import SelectorLocalidad from '@/features/localidades/SelectorLocalidad';
import { ownedPdisMessage, type PdiResumen } from './ownedPdis';

export interface Usuario {
    id: number;
    nombre: string;
    gmail: string;
    tipo: TipoUsuario;
    tipoCreador?: TipoCreador | null;
    localidad?: { id: number; nombre: string } | null;
    cuit?: string | null;
    /** Points of interest the user owns, as listed by GET /api/usuarios. */
    puntosDeInteres?: PdiResumen[];
}

interface UsuarioFormModalProps {
    /** User being edited; null creates a new one. */
    usuario: Usuario | null;
    /** An admin cannot change the type of their own account. */
    isOwnAccount: boolean;
    onClose: () => void;
    onSaved: (usuario: Usuario) => void;
}

const TIPOS: { value: TipoUsuario; label: string }[] = [
    { value: 'usuario', label: 'Cliente' },
    { value: 'creador', label: 'Creador' },
    { value: 'admin', label: 'Administrador' },
];

// Same limits the backend applies in usuario.schema.
const PASSWORD_MIN = 6;
const CUIT_LENGTH = 11;
const TEXT_MAX = 255;
const emailSchema = z.email();

const INPUT_CLASS =
    'w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-60';
const LABEL_CLASS = 'block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1';

export default function UsuarioFormModal({ usuario, isOwnAccount, onClose, onSaved }: UsuarioFormModalProps) {
    const isEdit = usuario !== null;
    const [nombre, setNombre] = useState(usuario?.nombre ?? '');
    const [gmail, setGmail] = useState(usuario?.gmail ?? '');
    const [tipo, setTipo] = useState<TipoUsuario>(usuario?.tipo ?? 'usuario');
    const [tipoCreador, setTipoCreador] = useState<TipoCreador>(usuario?.tipoCreador ?? 'privado');
    const [localidadId, setLocalidadId] = useState(usuario?.localidad?.id ?? 0);
    const { provincias, localidades, getLocalidadesByProvincia } = useProvinciasLocalidades();
    const [password, setPassword] = useState('');
    const [cuit, setCuit] = useState(usuario?.cuit ?? '');
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

    const validate = (nombreValue: string, gmailValue: string, cuitValue: string): string[] => {
        const found: string[] = [];
        if (!nombreValue) found.push('El nombre es obligatorio');
        if (!emailSchema.safeParse(gmailValue).success || gmailValue.length > TEXT_MAX) {
            found.push('El email no tiene un formato válido');
        }
        if (!localidadId) found.push('La localidad es obligatoria');
        if ((!isEdit || password) && password.length < PASSWORD_MIN) {
            found.push(`La contraseña debe tener al menos ${PASSWORD_MIN} caracteres`);
        }
        if (cuitValue && cuitValue.length !== CUIT_LENGTH) {
            found.push(`El CUIT debe tener ${CUIT_LENGTH} caracteres, sin guiones`);
        }
        // The backend cannot clear a stored CUIT, so blanking it would report a false success.
        if (!cuitValue && usuario?.cuit) found.push('El CUIT se puede modificar, pero no borrar');
        const demotionError = demotionMessage(usuario?.puntosDeInteres);
        if (demotionError) found.push(demotionError);
        return found;
    };

    const isDemotion = isEdit && tipo !== 'creador' && tipo !== usuario.tipo;

    // Only creators own points of interest, so those points must get another owner first.
    const demotionMessage = (pdis: PdiResumen[] | undefined): string | null => {
        const ownedMessage = ownedPdisMessage(pdis);
        return isDemotion && ownedMessage ? `No es posible cambiar el tipo a ${TIPOS.find((t) => t.value === tipo)?.label}. ${ownedMessage}` : null;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const values = { nombre: nombre.trim(), gmail: gmail.trim(), cuit: cuit.trim() };
        const found = validate(values.nombre, values.gmail, values.cuit);
        setErrors(found);
        if (found.length > 0) return;

        setSaving(true);
        // The listed ownership may be outdated, so it is checked again before demoting.
        if (isDemotion) {
            const current = await apiGet<Usuario>(`/api/usuarios/${usuario.id}`);
            const blocked = current.success && current.data
                ? demotionMessage(current.data.puntosDeInteres)
                : 'No fue posible comprobar los datos del usuario. Intenta de nuevo.';
            if (blocked) {
                setErrors([blocked]);
                setSaving(false);
                return;
            }
        }
        // Blank optional fields are left out: the backend rejects empty strings.
        const body = {
            nombre: values.nombre,
            gmail: values.gmail,
            tipo,
            tipoCreador: tipo === 'creador' ? tipoCreador : undefined,
            localidad: localidadId,
            password: password || undefined,
            cuit: values.cuit || undefined,
        };
        const res = isEdit
            ? await apiPut<Usuario>(`/api/usuarios/${usuario.id}`, body)
            : await apiPost<Usuario>('/api/usuarios/register', body);
        setSaving(false);

        if (!res.success || !res.data) {
            setErrors(res.errors ?? [res.error || 'No se pudo guardar el usuario']);
            return;
        }
        // Only the listed fields are kept: the response also carries the password hash.
        onSaved({
            id: res.data.id,
            nombre: res.data.nombre,
            gmail: res.data.gmail,
            tipo: res.data.tipo,
            // Taken from the form: the save response carries only the locality id.
            tipoCreador: tipo === 'creador' ? tipoCreador : null,
            localidad: localidades.find((l) => l.id === localidadId) ?? usuario?.localidad,
            cuit: res.data.cuit,
        });
    };

    return (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="usuario-form-title"
                className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
            >
                <div className="flex items-center justify-between mb-4">
                    <h2 id="usuario-form-title" className="text-lg font-bold text-slate-900 dark:text-white">
                        {isEdit ? 'Editar usuario' : 'Nuevo usuario'}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        aria-label="Cerrar"
                        className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* noValidate: every rule is reported by validate(), in one place and in Spanish. */}
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div>
                        <label htmlFor="usuario-nombre" className={LABEL_CLASS}>Nombre</label>
                        <input
                            id="usuario-nombre"
                            type="text"
                            value={nombre}
                            maxLength={TEXT_MAX}
                            onChange={(e) => setNombre(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                    <div>
                        <label htmlFor="usuario-gmail" className={LABEL_CLASS}>Email</label>
                        <input
                            id="usuario-gmail"
                            type="email"
                            value={gmail}
                            maxLength={TEXT_MAX}
                            autoComplete="off"
                            onChange={(e) => setGmail(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                    <div>
                        <label htmlFor="usuario-tipo" className={LABEL_CLASS}>Tipo</label>
                        <select
                            id="usuario-tipo"
                            value={tipo}
                            disabled={isOwnAccount}
                            onChange={(e) => setTipo(e.target.value as TipoUsuario)}
                            className={INPUT_CLASS}
                        >
                            {TIPOS.map((t) => (
                                <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                        </select>
                        {isOwnAccount && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                No es posible cambiar el tipo de la cuenta propia.
                            </p>
                        )}
                    </div>
                    {tipo === 'creador' && (
                        <div>
                            <label htmlFor="usuario-tipo-creador" className={LABEL_CLASS}>Tipo de creador</label>
                            <select
                                id="usuario-tipo-creador"
                                value={tipoCreador}
                                onChange={(e) => setTipoCreador(e.target.value as TipoCreador)}
                                className={INPUT_CLASS}
                            >
                                <option value="privado">Privado</option>
                                <option value="municipal">Municipal</option>
                            </select>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                Cada localidad admite un solo creador municipal.
                            </p>
                        </div>
                    )}
                    <div>
                        <label htmlFor="usuario-localidad" className={LABEL_CLASS}>Localidad</label>
                        <SelectorLocalidad
                            id="usuario-localidad"
                            value={localidadId}
                            onChange={setLocalidadId}
                            opcionVacia="Seleccioná una localidad"
                            provincias={provincias}
                            getLocalidadesByProvincia={getLocalidadesByProvincia}
                            actual={usuario?.localidad ?? undefined}
                            className="w-full"
                        />
                    </div>
                    <div>
                        <label htmlFor="usuario-password" className={LABEL_CLASS}>Contraseña</label>
                        <input
                            id="usuario-password"
                            type="password"
                            value={password}
                            maxLength={TEXT_MAX}
                            autoComplete="new-password"
                            placeholder={isEdit ? 'Dejar vacía para no cambiarla' : `Mínimo ${PASSWORD_MIN} caracteres`}
                            onChange={(e) => setPassword(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>
                    <div>
                        <label htmlFor="usuario-cuit" className={LABEL_CLASS}>CUIT (opcional)</label>
                        <input
                            id="usuario-cuit"
                            type="text"
                            inputMode="numeric"
                            value={cuit}
                            onChange={(e) => setCuit(e.target.value)}
                            className={INPUT_CLASS}
                        />
                    </div>

                    {errors.length > 0 && (
                        <ul
                            role="alert"
                            className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm space-y-1"
                        >
                            {errors.map((message) => (
                                <li key={message}>{message}</li>
                            ))}
                        </ul>
                    )}

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="flex-1 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                        >
                            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                            {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear usuario'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
