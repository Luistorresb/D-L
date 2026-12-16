import { Voice } from './cheers';

export const PLACE = 'San Andrés';
/** Fecha del viaje si no la cambian en la app. */
export const TRIP_DATE = '2027-01-13';
const STAY_DAYS = 7;

export interface TripInfo { active: boolean; days: number; there: boolean; unit: string; text: string; }

const at = (day: string): number => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86_400_000; };

/** Cuánto falta para el viaje. `today` y `date` van como AAAA-MM-DD. */
export function tripInfo(date: string, today: string): TripInfo {
  const day = date || TRIP_DATE, days = at(day) - at(today), last = at(day) + STAY_DAYS;
  const word = days === 1 ? 'día' : 'días';
  const there = days <= 0, text = there ? '¡Llegó el día!' : `${days === 1 ? 'Falta' : 'Faltan'} ${days} ${word}`;
  return { active: at(today) <= last, days: Math.max(0, days), there, text, unit: `${word} para ${PLACE}` };
}

type Line = (v: Voice) => string;

const FLIRT: Line[] = [
  v => `${v.name}, cada serie de hoy es un paso más hacia el mar de ${PLACE}.`,
  () => 'Siete colores tiene ese mar. Llega en tu mejor forma para verlos.',
  v => `Hoy sudas tú, ${v.name}. En la playa se disfruta el resultado.`,
  v => `Un coco frío, la arena tibia y el equipo completo. Por eso entrenamos hoy, ${v.name}.`,
  v => `Gafas, bloqueador y esa disciplina tuya. ${PLACE} te espera.`,
  v => `${v.other} cuenta contigo para llegar los dos en forma.`,
  v => `Cada sentadilla es un paso más firme en la arena, ${v.name}.`,
  v => `${v.other} ya está entrenando. No te quedes atrás.`,
  v => `Cuidado, ${v.name}: con esa actitud, el sol de ${PLACE} se va a poner celoso.`
];

const FOR_BOTH: Line[] = [
  v => `${v.name} y ${v.other}: un mar, dos flotadores y cero ganas de volver.`,
  () => `Equipo en marcha. Así, pero con el mar de fondo, en ${PLACE}.`,
  v => `${v.name}, dale un empujón de ánimo a ${v.other}. La serie puede esperar cinco segundos.`,
  () => 'Firmes los dos, para que el mar tenga competencia.',
  v => `El que termine de último invita el jugo de coco. ¿Trato, ${v.other}?`
];

export const flirt = (v: Voice, both: boolean, seed: number): string => { const list = both ? FOR_BOTH : FLIRT; return list[Math.abs(seed) % list.length](v); };
