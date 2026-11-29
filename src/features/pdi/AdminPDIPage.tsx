import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, MapPin } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import RedirectScreen from '@/components/layout/RedirectScreen';
import PDIListItem from '@/components/PDI/PDIListItem';
import PageHeader from '@/components/ui/PageHeader';
import PantallaDeCarga from '@/components/ui/PantallaDeCarga';
import PantallaDeError from '@/components/ui/PantallaDeError';
import SearchInput from '@/components/ui/SearchInput';
import { useAuthAdmin } from '@/features/auth';
import CreatorPDIModal from '@/features/creator/CreatorPDIModal';
import { useUser } from '@/features/user';
import { matchesSearch } from '@/utils/search';
import { useAdminPDIs } from './useAdminPDIs';

const PAGE_PATH = '/puntos-de-interes';

export default function AdminPDIPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { isAdmin, loading: loadingAuth } = useAuthAdmin();
  const { pdis, opcionesLocalidad, creadores, loading, error, saving, handleCreate, handleDelete } = useAdminPDIs();
  const [busqueda, setBusqueda] = useState('');
  const [localidadId, setLocalidadId] = useState(0); // 0: every locality
  const [showCreate, setShowCreate] = useState(false);

  if (loadingAuth || loading) return <PantallaDeCarga mensaje="puntos de interés" />;
  if (!user || isAdmin === false) {
    return <RedirectScreen message="Solo un administrador puede gestionar los puntos de interés" />;
  }
  if (error) return <PantallaDeError mensaje="Error al cargar los puntos de interés" error={error} />;

  const filtrados = pdis.filter(
    (pdi) => (!localidadId || pdi.localidad?.id === localidadId) && matchesSearch(busqueda, pdi.nombre),
  );

  return (
    <div className="page-background">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 pt-32 pb-16 space-y-6">
        <PageHeader
          title="Puntos de Interés" icon={MapPin}
          summary={pdis.length === 1 ? '1 punto de interés registrado' : `${pdis.length} puntos de interés registrados`}
          matches={filtrados.length !== pdis.length ? filtrados.length : undefined}
        >
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nuevo PDI
          </button>
        </PageHeader>

        <div className="flex flex-col sm:flex-row gap-3 sm:justify-between">
          <select
            aria-label="Filtrar por localidad"
            value={localidadId}
            onChange={(e) => setLocalidadId(Number(e.target.value))}
            className="w-full sm:w-72 px-4 py-2 rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm focus:outline-none focus:border-primary shadow-sm"
          >
            <option value={0}>Todas las localidades</option>
            {opcionesLocalidad.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <SearchInput value={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre" />
        </div>

        {filtrados.length === 0 ? (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400 text-sm">
            No se encontraron puntos de interés
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtrados.map((pdi) => (
              <PDIListItem
                key={pdi.id}
                pdi={pdi}
                onEdit={() => navigate(`/editPDI/${pdi.id}`)}
                onDelete={handleDelete}
                onAddEvent={() => navigate(`/creator/pdi/${pdi.id}/events`, { state: { from: PAGE_PATH } })}
              />
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <CreatorPDIModal
          show
          isAdmin
          usuarios={creadores}
          loading={saving}
          onClose={() => setShowCreate(false)}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}
