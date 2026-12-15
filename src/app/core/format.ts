import { Exercise, Rx, Station } from './models';

export const num = (n: number): string => n.toLocaleString('es-CO', { maximumFractionDigits: 2 });
export const kg = (n: number): string => `${num(n)} kg`;

/** "4 × 8–12 con 40 kg", "3 × 30–40 s", "15 min". */
export function rxText(rx: Rx, ex: Exercise, weight = rx.kg): string {
  const range = rx.min === rx.max ? `${rx.max}` : `${rx.min}–${rx.max}`;
  const unit = ex.unit === 'seg' ? ' s' : ex.unit === 'min' ? ' min' : '';
  const sets = rx.sets > 1 || ex.unit === 'reps' ? `${rx.sets} × ` : '';
  return `${sets}${range}${unit}${weight && ex.step ? ` con ${kg(weight)}` : ''}`;
}

/** Etiqueta de las estaciones que se suman a la rutina original. */
export const kindText = (s: Station): string => s.kind === 'warm' ? 'Calentamiento' : s.kind === 'plus' ? 'Refuerzo' : s.kind === 'cool' ? 'Vuelta a la calma' : '';

export const isShared = (s: Station): boolean => !!s.mujer && !!s.hombre && s.mujer.ex === s.hombre.ex;
/** Mismo aparato con pesas: se turnan. Cardio (cada uno en su máquina) o ejercicios en el piso: a la vez. */
export const takesTurns = (s: Station, ex: Exercise): boolean => isShared(s) && ex.unit === 'reps' && ex.step > 0;
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
