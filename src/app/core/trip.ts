import { Voice } from './cheers';

export const PLACE = 'San Andrés';
/** Mientras no pongan la fecha exacta, la cuenta va hasta el mes del viaje. */
const MONTH = { start: '2027-01-01', end: '2027-01-31', name: 'enero' };
const STAY_DAYS = 7;

export interface TripInfo { active: boolean; days: number; there: boolean; unit: string; text: string; }

const at = (day: string): number => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86_400_000; };

/** Cuánto falta para el viaje. `today` y `date` van como AAAA-MM-DD. */
export function tripInfo(date: string, today: string): TripInfo {
  const days = at(date || MONTH.start) - at(today);
  const last = date ? at(date) + STAY_DAYS : at(MONTH.end);
  const word = days === 1 ? 'día' : 'días';
  const there = !!date && days <= 0, text = there ? '¡Llegó el día!' : days > 0 ? `${days === 1 ? 'Falta' : 'Faltan'} ${days} ${word}` : '¡Es este mes!';
  return { active: at(today) <= last, days: Math.max(0, days), there, text, unit: date ? `${word} para ${PLACE}` : `${word} para ${MONTH.name}` };
}

type Line = (v: Voice) => string;

const FLIRT: Line[] = [
  v => `${v.other} dice que va a ver el mar, pero te va a mirar a ti.`,
  v => `Siete colores tiene ese mar, y a ${v.other} le sigue gustando más tu sonrisa.`,
  v => `Hoy sudas tú, ${v.name}. En la playa le toca a ${v.other}, de los nervios.`,
  v => `Un coco frío, la arena tibia y ${v.other} a tu lado. Por eso entrenamos hoy.`,
  v => `Gafas, bloqueador y esa seguridad tuya. ${v.other} no va a saber dónde mirar.`,
  v => `Ya me imagino la cara de ${v.other} cuando te vea salir del mar.`,
  v => `Cada sentadilla es un paso más firme en la arena, ${v.name}.`,
  v => `${v.other} ya apartó la silla de al lado. Tú pon el cuerpo firme y la coquetería.`,
  v => `Cuidado, ${v.name}: con esa actitud, el sol de ${PLACE} se va a poner celoso.`
];

const FOR_BOTH: Line[] = [
  v => `${v.name} y ${v.other}: un mar, dos flotadores y cero ganas de volver.`,
  v => `Mírense un segundo. Así, pero con el mar de fondo, en ${PLACE}.`,
  v => `${v.name}, dile algo bonito a ${v.other}. La serie puede esperar cinco segundos.`,
  () => 'Firmes los dos, para que el mar tenga competencia.',
  v => `El que termine de último le echa bloqueador al otro. ¿Trato, ${v.other}?`
];

export const flirt = (v: Voice, both: boolean, seed: number): string => { const list = both ? FOR_BOTH : FLIRT; return list[Math.abs(seed) % list.length](v); };
