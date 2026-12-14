import { ProfileId } from './models';

/** A quién se le habla: los mensajes usan los nombres del equipo. */
export interface Voice { p: ProfileId; name: string; other: string; }
/** Recibe a quién se le habla, la terminación (a/o) y cómo se nombra a la otra persona. */
type Line = (v: Voice, end: string, mate: string) => string;

const TITLES: Line[] = [
  v => `¡Súper, ${v.name}!`, v => `¡Así se hace, ${v.name}!`, v => `¡Qué fuerza, ${v.name}!`, v => `¡Imparable, ${v.name}!`,
  v => `¡Eso es, ${v.name}!`, v => `¡Brutal, ${v.name}!`, v => `¡Uno menos, ${v.name}!`
];

const EXERCISE: Line[] = [
  (v, _, mate) => `Eres lo más increíble y siempre tendrás a tu ${mate} ${v.other} ahí.`,
  v => `A ${v.other} le encanta entrenar contigo. Vamos por el siguiente.`,
  (_, end) => `Cada repetición te acerca a tu meta. Puedes estar orgullos${end} de ti.`,
  v => `Lo que hoy pesa, mañana será fácil. ${v.other} y tú pueden con todo.`,
  (v, end) => `Qué bonito verte así de decidid${end}. ${v.other} te aplaude.`,
  v => `Cuando sientas que no puedes más, acuérdate: ${v.other} está contigo.`,
  () => 'Tu cuerpo te lo va a agradecer. Respira, toma agua y seguimos.',
  (v, _, mate) => `Nadie entrena como tú, y tu ${mate} ${v.other} lo sabe.`,
  () => 'Viniste, lo intentaste y lo terminaste. Tienes más fuerza de la que crees.',
  v => `Tú y ${v.other} hacen el mejor equipo de este gimnasio.`
];

const FINAL: Line[] = [
  (v, end) => `Terminaste todo. ${v.other} no podría sentir más orgullo, y tú tampoco: estás hech${end} de otra cosa.`,
  (v, _, mate) => `Eres increíble, y tu ${mate} ${v.other} va a estar siempre a tu lado.`,
  v => `Hoy ganaste tú. Descansa, come rico y celébralo con ${v.other}.`
];

const HELLO: Line[] = [
  v => `Qué bueno verte. ${v.other} cuenta contigo hoy.`,
  (_, end) => `Hoy es un gran día para sentirte orgullos${end} de ti.`,
  v => `Paso a paso se llega, y ${v.other} va contigo.`,
  () => 'Estás más cerca de tu meta que ayer.',
  v => `Eres lo mejor de este equipo. No le digas a ${v.other}.`
];

/** Qué significa cada estrella, de 1 a 5. */
export const STARS = ['Me costó', 'Ahí voy', 'Bien', 'Muy bien', '¡Espectacular!'];
/** Con pocas estrellas también se anima. */
const ANSWERS = [
  'Los días difíciles son los que más cuentan. Lo hiciste igual.',
  'Vas mejorando. La próxima te va a salir mejor.',
  'Buen trabajo, constante y con control.',
  '¡Qué nivel! Se nota el esfuerzo.',
  '¡Cinco estrellas! Estás en tu mejor momento.'
];

const say = (list: Line[], v: Voice, seed: number): string =>
  list[Math.abs(seed) % list.length](v, v.p === 'mujer' ? 'a' : 'o', v.p === 'mujer' ? 'compañero' : 'compañera');

export const cheerTitle = (v: Voice, seed: number, final: boolean): string => final ? `¡Rutina completa, ${v.name}!` : say(TITLES, v, seed);
export const cheerText = (v: Voice, seed: number, final: boolean): string => say(final ? FINAL : EXERCISE, v, seed);
export const helloText = (v: Voice, seed: number): string => say(HELLO, v, seed);
export const starAnswer = (stars: number): string => ANSWERS[stars - 1] ?? '';
