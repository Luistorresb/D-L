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
}

/** Lo que una persona hace en una estación. */
export interface Rx { ex: string; sets: number; min: number; max: number; kg: number; rest: number; }

/** Mismo ejercicio para los dos = se turnan. Ejercicios distintos = cada uno lo suyo a la vez. */
export interface Station { id: string; mujer?: Rx; hombre?: Rx; }

export interface Day { title: string; focus: Record<ProfileId, string>; stations: Station[]; }

/** Se conserva la forma de la primera versión para no perder el historial. */
export interface SetLog {
  date: string; profile: ProfileId; exercise: string; set: number;
  reps: number; weight: number; done: boolean; at?: number;
}

export type BodyMetric = 'kg' | 'waist' | 'hip';
export interface BodyLog { day: string; profile: ProfileId; kg?: number; waist?: number; hip?: number; at: number; }

export interface Team { names: Record<ProfileId, string>; goals: Record<ProfileId, string>; }

export interface AppState {
  version: 2;
  sessions: SetLog[];
  days: Day[]; daysAt: number;
  team: Team; teamAt: number;
  custom: Exercise[]; customAt: number;
  body: BodyLog[];
  /** Plan de la primera versión, guardado por si se quiere consultar. */
  legacy?: unknown;
}
