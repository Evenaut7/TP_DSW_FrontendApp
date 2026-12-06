import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useUser } from '@/features/user';
import { useProvinciasLocalidades } from '@/features/localidades';
import SelectorLocalidad from '@/features/localidades/SelectorLocalidad';
import { updateUser } from '@/utils/session';
import Navbar from '@/components/layout/Navbar';
import { useConfirm } from '@/context/useConfirm';
import ResultModal from '@/components/modals/ResultModal';
import RedirectModal from '@/components/modals/RedirectModal';
import InputLabel from '@/components/ui/InputLabel';
import './PerfilPage.css';

function PerfilPage() {
    const { user, refreshUser } = useUser();
    const confirm = useConfirm();
    const { provincias, getLocalidadesByProvincia, loading: loadingUbicaciones } = useProvinciasLocalidades();
    
    const [nombre, setNombre] = useState('');
    const [gmail, setGmail] = useState('');
    const [cuit, setCuit] = useState('');
    const [localidadId, setLocalidadId] = useState<number>(0);
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    const [showResult, setShowResult] = useState(false);
    const [resultSuccess, setResultSuccess] = useState(false);
    const [resultMessage, setResultMessage] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (user && !loadingUbicaciones) {
            setNombre(user.nombre || '');
            setGmail(user.gmail || '');
            setCuit(user.cuit || '');
            
            if (user.localidad) {
                setLocalidadId(user.localidad.id);
            } else {
                setLocalidadId(0);
            }
        }
    }, [user, loadingUbicaciones]);

    const saveProfile = async () => {
        setSaving(true);

        if (!user?.id) {
            setResultSuccess(false);
            setResultMessage('No se pudo identificar el usuario');
            setShowResult(true);
            setSaving(false);
            return;
        }

        const result = await updateUser(user.id, {
            nombre,
            gmail,
            // CUIT is optional, but the backend rejects an empty string.
            cuit: cuit.trim() || undefined,
            localidad: localidadId === 0 ? undefined : localidadId,
            password: password || undefined,
        });

        setSaving(false);

        if (result.success) {
            setPassword('');
            setConfirmPassword('');
            setResultSuccess(true);
            setResultMessage('Perfil actualizado correctamente');
            await refreshUser(); 
        } else {
            setResultSuccess(false);
            setResultMessage(result.error || 'Error al actualizar perfil');
        }

        setShowResult(true);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        // The backend cannot clear a CUIT yet: say so instead of reporting a false success.
        if (user?.cuit && !cuit.trim()) {
            setResultSuccess(false);
            setResultMessage('Por ahora no es posible borrar el CUIT. Vuelve a ingresarlo para guardar.');
            setShowResult(true);
            return;
        }
        if (password && password.length < 6) {
            setResultSuccess(false);
            setResultMessage('La contraseña debe tener al menos 6 caracteres.');
            setShowResult(true);
            return;
        }
        if (password && password !== confirmPassword) {
            setResultSuccess(false);
            setResultMessage('Las contraseñas no coinciden.');
            setShowResult(true);
            return;
        }
        const confirmed = await confirm({
            title: 'Confirmar cambios',
            message: '¿Estás seguro de que deseas guardar los cambios en tu perfil?',
        });
        if (confirmed) await saveProfile();
    };

    if (!user) {
        return (
            <>
                <div className="background">
                    <Navbar />
                    <RedirectModal show={true} />
                </div>
            </>
        );
    }

    return (
        <>
        <div className="page-background page-with-navbar-padding">
            <Navbar />
            <div className="perfil-container">
                <div className="perfil-card">
                    <h2 className="perfil-title">Editar Perfil</h2>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="input-nombre">Nombre</label>
                            <InputLabel
                                label="Nombre"
                                type="text"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                required
                            />
                        </div>
                        
                        <div className="form-group">
                            <label htmlFor="input-email">Email</label>
                            <InputLabel
                                label="Email"
                                type="email"
                                value={gmail}
                                onChange={(e) => setGmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="input-cuit">CUIT</label>
                            <InputLabel
                                label="CUIT"
                                type="text"
                                value={cuit}
                                onChange={(e) => setCuit(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="localidad">Localidad</label>
                            <SelectorLocalidad
                                id="localidad"
                                value={localidadId}
                                onChange={setLocalidadId}
                                opcionVacia="Seleccioná una localidad"
                                provincias={provincias}
                                getLocalidadesByProvincia={getLocalidadesByProvincia}
                                actual={user.localidad ?? undefined}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="input-nueva-contraseña">Nueva contraseña (opcional)</label>
                            <input
                                id="input-nueva-contraseña"
                                className="form-control"
                                type="password"
                                value={password}
                                autoComplete="new-password"
                                placeholder="Dejar vacía para no cambiarla"
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    if (!e.target.value) setConfirmPassword('');
                                }}
                            />
                        </div>

                        {password && (
                            <div className="form-group">
                                <label htmlFor="input-confirmar-contraseña">Confirmar nueva contraseña</label>
                                <input
                                    id="input-confirmar-contraseña"
                                    className="form-control"
                                    type="password"
                                    value={confirmPassword}
                                    autoComplete="new-password"
                                    placeholder="Repetí la nueva contraseña"
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                />
                            </div>
                        )}

                        <div className="perfil-actions">
                            <button type="submit" className="btn-guardar" disabled={saving}>
                                {saving ? 'Guardando...' : 'Guardar cambios'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <ResultModal
                show={showResult}
                success={resultSuccess}
                message={resultMessage}
                onClose={() => setShowResult(false)}
            />
        </div>
        </>
    );
}

export default PerfilPage;
