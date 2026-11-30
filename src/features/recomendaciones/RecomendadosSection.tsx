import { Link } from 'react-router-dom';
import { ListadoPDI } from '@/features/pdi';
import { useApiGet } from '@/utils/api';
import type { PDI, Tag } from '@/types';

type Recomendado = Pick<PDI, 'id' | 'nombre' | 'descripcion' | 'imagen' | 'calle' | 'altura'> & {
  promedio: number;
  tagsEnComun: Pick<Tag, 'id' | 'nombre'>[];
};

type Recomendaciones = {
  motivo: 'SIN_LOCALIDAD' | 'SIN_INTERESES' | 'SIN_COINCIDENCIAS' | null;
  localidad: { id: number; nombre: string } | null;
  recomendados: Recomendado[];
};

const avisos = {
  SIN_LOCALIDAD: 'Cargá tu localidad en el perfil para ver recomendaciones.',
  SIN_INTERESES: 'Guardá favoritos o agendá eventos para ver recomendaciones.',
  SIN_COINCIDENCIAS: 'Todavía no hay otros puntos de tu localidad que coincidan con tus favoritos y tu agenda.',
};

/** Points suggested from the favorites and agenda of the signed in user, or what is missing. */
const RecomendadosSection = () => {
  const { data, loading, error } = useApiGet<Recomendaciones>('/api/puntosDeInteres/recomendados');

  return (
    <section className="max-w-7xl mx-auto px-6 pt-12 md:pt-24 space-y-6">
      <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {data?.localidad ? `Recomendados en ${data.localidad.nombre}` : 'Recomendados para vos'}
      </h2>

      {loading ? (
        <p className="text-slate-500 dark:text-slate-400 text-sm">Cargando recomendaciones…</p>
      ) : error || !data ? (
        <p role="alert" className="text-slate-500 dark:text-slate-400 text-sm">
          No se pudieron cargar las recomendaciones.
        </p>
      ) : data.motivo ? (
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          {avisos[data.motivo]}
          {data.motivo === 'SIN_LOCALIDAD' && (
            <>
              {' '}
              <Link to="/perfil" className="text-primary font-semibold underline">
                Ir a mi perfil
              </Link>
            </>
          )}
        </p>
      ) : (
        <ListadoPDI pdis={data.recomendados} />
      )}
    </section>
  );
};

export default RecomendadosSection;
