import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Calendar,
  Clock,
  Tag as TagIcon,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import RedirectScreen from '@/components/layout/RedirectScreen';
import PageHeader from '@/components/ui/PageHeader';
import PantallaDeCarga from '@/components/ui/PantallaDeCarga';
import PantallaDeError from '@/components/ui/PantallaDeError';
import CreatorEventModal from '@/features/creator/CreatorEventModal';
import { useCreatorEventsPage } from '@/features/creator/useCreatorEventsPage';
import type { Evento } from '@/types';
import { useAuthAdmin } from '@/features/auth';
import { enSuProximaFecha, etiquetaRepeticion } from '@/features/eventos/ocurrencia';

export default function CreatorEventsPage() {
  const {
    pdiData,
    pdiLoading,
    pdiError,
    proximos,
    historial,
    allTags,
    user,
    goBack,
    showModal,
    submitting,
    editingEvent,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseModal,
    handleEventSubmit,
    handleDelete,
    creadores,
  } = useCreatorEventsPage();

  const { isAdmin, loading: loadingAdmin } = useAuthAdmin();

  // Helpers de fecha y hora
  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleDateString();
  };

  if (pdiLoading || loadingAdmin) return <PantallaDeCarga mensaje="eventos" />;

  if (!user) {
    return (
      <RedirectScreen
        title="Acceso Restringido"
        message="Debes iniciar sesión para administrar eventos."
        buttonText="Ir al inicio"
        redirectTo="/"
      />
    );
  }

  if (pdiError || !pdiData) {
    return <PantallaDeError mensaje="Error al cargar PDI" error={pdiError ?? 'No encontrado'} />;
  }

  // The owner or an admin, the same rule the backend applies to events.
  if (!isAdmin && pdiData.usuario !== user.id) {
    return (
      <RedirectScreen
        title="Acceso Denegado"
        message="No tienes permiso para administrar los eventos de este PDI."
        buttonText="Volver al Dashboard"
        redirectTo="/creator"
      />
    );
  }

  const secciones = [
    { titulo: 'Próximos', eventos: proximos, vacio: 'No hay eventos próximos.' },
    { titulo: 'Historial', eventos: historial, vacio: 'Todavía no hay eventos finalizados.' },
  ];

  const renderEvento = (evento: Evento) => {
    // Shown with its current or next date; edited from the original.
    const visible = enSuProximaFecha(evento);
    return (
    <div
      key={evento.id}
      className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row gap-4 justify-between"
    >
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-2">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            {evento.titulo}
          </h3>
          <span
            className={`px-2 py-0.5 text-xs font-medium rounded-full ${
              evento.estado === 'Disponible'
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
            }`}
          >
            {evento.estado}
          </span>
        </div>
        <p className="text-slate-600 dark:text-slate-300 mb-4 line-clamp-2">
          {evento.descripcion}
        </p>
        <div className="flex flex-wrap gap-4 text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            {formatDate(visible.horaDesde)}
            {formatDate(visible.horaHasta) !==
              formatDate(visible.horaDesde) &&
              ` - ${formatDate(visible.horaHasta)}`}
            {etiquetaRepeticion(evento) && ` · ${etiquetaRepeticion(evento)}`}
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            {formatTime(visible.horaDesde)} -{' '}
            {formatTime(visible.horaHasta)}
          </div>
          {evento.tags && evento.tags.length > 0 && (
            <div className="flex items-center gap-1.5">
              <TagIcon className="w-4 h-4" />
              {evento.tags.length} tags
            </div>
          )}
        </div>
      </div>

      <div className="flex md:flex-col gap-2 justify-center border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-700 pt-4 md:pt-0 md:pl-4">
        <button
          onClick={() => handleOpenEdit(evento)}
          className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-colors text-sm font-medium"
        >
          <Edit className="w-4 h-4" />
          Editar
        </button>
        <button
          onClick={() => handleDelete(evento)}
          className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-lg transition-colors text-sm font-medium"
        >
          <Trash2 className="w-4 h-4" />
          Eliminar
        </button>
      </div>
    </div>
    );
  };

  return (
    <div className="page-background">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 pt-32 pb-16 space-y-6">
        <button
          onClick={goBack}
          className="flex items-center text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Volver
        </button>

        <PageHeader title="Administrar Eventos" summary={pdiData.nombre}>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nuevo Evento
          </button>
        </PageHeader>

        {/* Lista de Eventos */}
        {proximos.length === 0 && historial.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 border-dashed">
            <Calendar className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="text-slate-500">No hay eventos creados aún.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {secciones.map((seccion) => (
              <section key={seccion.titulo} className="grid gap-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {seccion.titulo} ({seccion.eventos.length})
                </h2>
                {seccion.eventos.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">{seccion.vacio}</p>
                ) : (
                  seccion.eventos.map(renderEvento)
                )}
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreatorEventModal
        show={showModal}
        pdi={pdiData}
        evento={editingEvent}
        onClose={handleCloseModal}
        onSubmit={handleEventSubmit}
        loading={submitting}
        allTags={allTags || []}
        creadores={creadores}
      />
    </div>
  );
}
