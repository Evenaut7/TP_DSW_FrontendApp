// TIPOS CENTRALIZADOS DE LA APLICACIÓN

export type Provincia = {
  id?: number;
  nombre: string;
  codUta?: string;
  localidades?: Localidad[];
};

export type Localidad = {
  id: number;
  nombre: string;
  codUta: string;
  descripcion: string;
  latitud: number;
  longitud: number;
  imagen: string;
  provincia: {
    id: number;
    nombre: string;
    codUta: string;
  };
  puntosDeInteres?: PDI[];
};

export interface Historia {
  id: number;
  titulo: string;
  descripcion: string;
  fechaDesde: string;
  fechaHasta?: string;
  imagen?: string;
  puntoDeInteres: number;
}

export type Valoracion = {
  id: number;
  comentario: string;
  cantEstrellas: number;
  fechaHora: string;
  usuario?: number | { id: number; nombre?: string };
  puntoDeInteres?: number;
};

export type PDI = {
  id: number;
  nombre: string;
  descripcion: string;
  imagen: string;
  calle: string;
  altura: number;
  lat?: number;
  lng?: number;
  privado: boolean; // nullable: false en backend → siempre presente
  usuario: number | { id: number }; // ManyToOne: id, u objeto si viene populado
  localidad: Localidad; // ManyToOne populado como objeto
  tags: Tag[]; // ManyToMany → siempre array (vacío o con elementos)
  eventos: Evento[]; // OneToMany → siempre array
  valoraciones: Valoracion[]; // OneToMany → siempre array
  historias: Historia[]; // OneToMany → siempre array
  promedio: number;
};

export type Evento = {
  id: number;
  titulo: string;
  descripcion: string;
  horaDesde: string;
  horaHasta: string;
  estado?: string;
  tags?: Array<number | Tag>;
  puntoDeInteres?: number | { id: number }; // el backend puede devolver el id o el objeto populado
  usuarios?: number[];
  /** Who created it; older events have none. */
  creador?: number | { id: number } | null;
  tipo?: TipoEvento;
  /** Only festivities have one. */
  imagen?: string | null;
  /** Weekdays of a periodic event, from 1 (Monday) to 7 (Sunday). */
  dias?: number[] | null;
  abreFeriado?: boolean | null;
  /** Last date (YYYY-MM-DD) of a periodic event; none repeats forever. */
  repiteHasta?: string | null;
  /** Dates of the current or next time it happens; null once it is history. */
  proxima?: { desde: string; hasta: string } | null;
};

export type TipoEvento = 'noPeriodico' | 'periodico' | 'festividad';

export type TipoTag = 'Evento' | 'Punto de Interés' | 'Actividad';

export type Tag = {
  id: number; //puede llegar a ser opcional para la creacion de un nuevo tag.. Ver si genera error en un futuro
  nombre: string;
  tipo: TipoTag;
};

export type TipoUsuario = 'creador' | 'usuario' | 'admin';
/** Only creators have it; a creator without it counts as private. */
export type TipoCreador = 'privado' | 'municipal';

export type User = {
  id?: number;
  nombre?: string;
  gmail?: string;
  cuit?: string;
  tipo?: TipoUsuario;
  tipoCreador?: TipoCreador | null;
  localidad?: Localidad | null;
  puntosDeInteres?: number[];
  favoritos?: PDI[];
  agendaPDI?: number[];
} | null;

export type UpdateUserData = {
  nombre?: string;
  gmail?: string;
  cuit?: string;
  localidad?: number;
  password?: string;
};

// ==================== RESPUESTAS DE API ====================
export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
};

// ==================== TIPOS AUXILIARES ====================
export type FormFieldProps = {
  label: string;
  name: string;
  value?: string | number;
  type?: string;
  as?: 'input' | 'textarea';
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  required?: boolean;
  placeholder?: string;
};

export type FormSelectProps = {
  label: string;
  name: string;
  value?: string | number;
  options: Array<{ id: number; nombre: string }>;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  required?: boolean;
  placeholder?: string;
};
