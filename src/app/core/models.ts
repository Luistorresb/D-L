export type ProfileId = 'mujer' | 'hombre';
export const PROFILES: readonly ProfileId[] = ['mujer', 'hombre'];

/** Cómo se mide una serie: repeticiones, segundos (plancha) o minutos (cardio). */
export type Unit = 'reps' | 'seg' | 'min';

export interface Exercise {
  id: string;
  name: string;
  muscle: string;
  equipment: string;
  unit: Unit;
  /** Salto de peso al progresar. 0 = peso corporal. */
  step: number;
  cues: string[];
  avoid: string;
  custom?: boolean;
  /** Fotos de otro ejercicio (su id); vacío = sin fotos. Si falta, usa las suyas. */
  photo?: string;
  /** Ejercicio parecido y más llevadero, por si este incomoda. */
  easier?: string;
}

/** Lo que una persona hace en una estación. */
export interface Rx { ex: string; sets: number; min: number; max: number; kg: number; rest: number; }

/** Mismo ejercicio para los dos = se turnan. Ejercicios distintos = cada uno lo suyo a la vez. */
export interface Station { id: string; mujer?: Rx; hombre?: Rx; kind?: 'warm' | 'plus' | 'cool'; }

export interface Day { rev?: number; title: string; focus: Record<ProfileId, string>; stations: Station[]; }

/** Se conserva la forma de la primera versión para no perder el historial. */
export interface SetLog {
  date: string; profile: ProfileId; exercise: string; set: number;
  reps: number; weight: number; done: boolean; at?: number;
}

export type BodyMetric = 'kg' | 'waist' | 'hip';
export interface BodyLog { day: string; profile: ProfileId; kg?: number; waist?: number; hip?: number; at: number; }

/** Estrellas que cada uno se pone al terminar un ejercicio. */
export interface Mark { day: string; profile: ProfileId; exercise: string; stars: number; at: number; }

/** Mensaje en vivo de uno al otro. `at` cambia cuando se marca como visto. */
export interface Ping { id: string; from: ProfileId; to: ProfileId; kind: string; text: string; sent: number; at: number; seen?: number; }
/** Premio que se canjea con cocos. */
export interface Reward { id: string; title: string; cost: number; at: number; gone?: boolean; }
/** Premio canjeado por alguien. */
export interface Spend { id: string; p: ProfileId; title: string; cost: number; at: number; gone?: boolean; }

export interface Team { names: Record<ProfileId, string>; goals: Record<ProfileId, string>; }

export interface AppState {
  version: 2;
  sessions: SetLog[];
  /** Semana base: las 6 sesiones en orden y el día de descanso al final. */
  days: Day[]; daysAt: number;
  /** Día de descanso elegido (0 = lunes … 6 = domingo): las sesiones se reacomodan alrededor. */
  rest: number; restAt: number;
  team: Team; teamAt: number;
  custom: Exercise[]; customAt: number;
  body: BodyLog[];
  marks: Mark[];
  /** Fecha del viaje (AAAA-MM-DD), vacía hasta que la pongan. */
  trip: { date: string }; tripAt: number;
  /** Retos de equipo del día que ya cumplieron. */
  dares: { day: string; done: boolean; at: number }[];
  pings: Ping[];
  rewards: Reward[];
  spends: Spend[];
  /** Video de técnica elegido por el equipo para cada ejercicio (por nombre). Id vacío = quitado. */
  videos: { ex: string; id: string; at: number }[];
  /** Plan de la primera versión, guardado por si se quiere consultar. */
  legacy?: unknown;
}
