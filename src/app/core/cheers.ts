import { ProfileId, Unit } from './models';

/** A quién se le habla: los mensajes usan los nombres del equipo. */
export interface Voice { p: ProfileId; name: string; other: string; }
/** Lo que acaba de pasar, para que el mensaje hable de eso. */
export interface Moment {
  v: Voice; seed: number; final: boolean; muscle: string; unit: Unit; warm: boolean;
  /** Cuántos lleva cada uno hoy. */
  done: number; total: number; mate?: { done: number; total: number };
}
type Line = (v: Voice) => string;

const pick = <T>(list: T[], seed: number): T => list[Math.abs(Math.round(seed)) % list.length];
const ella = (v: Voice): boolean => v.p === 'mujer';
/** Cómo nombrar a la otra persona: compañero o compañera. */
const mate = (v: Voice): string => ella(v) ? 'tu compañero' : 'tu compañera';

const TITLES: Record<ProfileId, Line[]> = {
  mujer: [v => `¡Qué nivel, ${v.name}!`, v => `¡Así se hace, ${v.name}!`, v => `¡Eres fuego, ${v.name}!`, v => `¡Imparable, ${v.name}!`,
    v => `¡Qué fuerza, ${v.name}!`, v => `¡Crack, ${v.name}!`, v => `¡Lo hiciste, ${v.name}!`, v => `¡Brutal, ${v.name}!`, v => `¡Esa es, ${v.name}!`],
  hombre: [v => `¡Qué máquina, ${v.name}!`, v => `¡Así se hace, ${v.name}!`, v => `¡Eres fuego, ${v.name}!`, v => `¡Imparable, ${v.name}!`,
    v => `¡Qué fuerza, ${v.name}!`, v => `¡Bestia, ${v.name}!`, v => `¡Lo hiciste, ${v.name}!`, v => `¡Brutal, ${v.name}!`, v => `¡Ese es, ${v.name}!`]
};

/** Mensajes según lo que se entrenó y la meta de cada uno. */
const BY_GOAL: Record<ProfileId, Record<'legs' | 'upper' | 'core' | 'cardio', Line[]>> = {
  mujer: {
    legs: [
      () => 'Glúteo y pierna trabajando: así se construye la base.',
      () => 'Piernas de playa en construcción, y van quedando firmes.',
      () => 'Cada repetición marca un poquito más. Así es como se define.',
      v => `${v.other} va a tener que apretar para seguirte el ritmo.`,
      () => 'Fuerza en la pierna y técnica limpia: combinación ganadora.',
      () => 'Con esas piernas, la arena de San Andrés no está lista.'
    ],
    upper: [
      () => 'Espalda y hombros marcados: postura de atleta.',
      () => 'Brazos firmes y control en cada repetición. Eso es técnica.',
      () => 'Hombros atrás y mirada al frente: así se entrena.'
    ],
    core: [() => 'Cintura marcada en camino. Ese abdomen va a brillar al sol.', () => 'Centro firme: mejor postura dentro y fuera del gym.'],
    cardio: [() => 'Este cardio deja la definición a la vista.', v => `Cada minuto quema y marca. ${v.other} toma nota.`]
  },
  hombre: {
    legs: [
      () => 'Las piernas grandes queman más. Eso es grasa despidiéndose.',
      () => 'Piernas fuertes, base sólida para todo lo demás.',
      () => 'Músculo que construyes, caloría que se va sola.',
      () => 'Pierna hecha, metabolismo encendido por horas.'
    ],
    upper: [
      () => 'Espalda ancha y cintura que baja. Vas por buen camino.',
      v => `Con esos brazos, ${v.other} va a tener que subir el peso.`,
      () => 'Fuerza arriba, kilos abajo. Así se transforma uno.'
    ],
    core: [() => 'Abdomen de playa en construcción. Cada día menos panza, más actitud.', () => 'Centro firme: te paras distinto y se nota.'],
    cardio: [
      () => 'Cada minuto de cardio es un poquito menos de equipaje en enero.',
      () => 'Sudar así es bajar de peso de verdad. Lo estás logrando.',
      () => 'Ese corazón trabajó duro. Resistencia de atleta.'
    ]
  }
};

const TEAM: Line[] = [
  v => `Buen trabajo. ${v.other} cuenta contigo para seguir el ritmo.`,
  v => `A ${v.other} le sirve entrenar contigo. Vamos por el siguiente.`,
  v => `Cuando sientas que no puedes más, acuérdate: ${v.other} va en la misma.`,
  v => `Tú y ${v.other} hacen el mejor equipo de este gimnasio.`,
  v => `Constancia de equipo: ${mate(v)} ${v.other} también está dándolo todo.`,
  () => 'Viniste, lo intentaste y lo terminaste. Tienes más fuerza de la que crees.'
];

const WARM: Line[] = [() => 'Calentamiento listo. Ahora sí, a lo que vinimos.', v => `Cuerpo despierto. ${v.other} y tú, a darlo todo.`];

/** Cuando falta poco. Alanita es la mascota del equipo. */
const ALMOST: Record<ProfileId, Line[]> = {
  mujer: [
    () => 'Ya casi. Termina fuerte y sal de aquí sintiéndote la mejor.',
    v => `Último empujón. ${v.other} está en la recta final también.`,
    () => 'Falta poquito. Alanita, la mascota del equipo, ya está celebrando.',
    () => 'Un esfuerzo más y la rutina de hoy queda en el historial.'
  ],
  hombre: [
    v => `Ya casi. Cierra fuerte, que ${v.other} también va terminando.`,
    () => 'Último empujón. Esto se termina como campeón.',
    v => `Falta poquito. Termina fuerte y choca los cinco con ${v.other}.`,
    () => 'Un esfuerzo más. Alanita ya tiene lista la medalla imaginaria.'
  ]
};

const FINAL: Line[] = [
  () => 'Rutina completa. Hidrátate, come bien y descansa: mañana se sigue.',
  v => `Todo hecho. ${v.other} y tú suman un día más para el equipo.`,
  v => `Terminaste todo. Ve y choca los cinco con ${v.other}.`,
  v => `Trabajo cumplido. ${mate(v)} ${v.other} cuenta contigo mañana también.`,
  v => `Hoy ganaste tú. Descansa, come rico y compártelo con ${v.other}.`,
  () => 'Rutina completa. San Andrés se acerca, y tú llegas cada día más firme.'
];

const HELLO: Record<ProfileId, Line[]> = {
  mujer: [
    v => `Qué bueno verte. ${v.other} cuenta contigo hoy.`, () => 'Hoy es un gran día para sentirte orgullosa de ti.',
    () => 'Piernas firmes, glúteo de playa y buena actitud: vamos por todo.', v => `Eres clave en este equipo. No le digas a ${v.other}.`,
    () => 'Cada día más definida. El espejo y San Andrés lo van a notar.',
    () => 'Alanita, la mascota del equipo, ya sabe que hoy vuelves más fuerte.',
    v => `Un día más de equipo con ${v.other}. Eso ya es ganar.`
  ],
  hombre: [
    v => `Qué bueno verte. ${v.other} cuenta contigo hoy.`, () => 'Hoy es un gran día para sentirte orgulloso de ti.',
    () => 'Cada entrenamiento son gramos menos y ganas más. Vamos.', v => `Eres clave en este equipo. No le digas a ${v.other}.`,
    () => 'Paso a paso se baja de peso. Y vas con todo.',
    () => 'Alanita cree en ti. Bueno, cree en su comida, pero también en ti.',
    v => `Un día más de equipo con ${v.other}. Eso ya es ganar.`
  ]
};

/** Un empujón distinto según el día de la semana (lunes = 0). */
const WEEKDAY: string[] = [
  'Lunes: el que empieza la semana entrenando la termina ganando.',
  'Martes de torso: hombros atrás y a brillar.',
  'Miércoles: mitad de semana, y ustedes ni se cansan.',
  'Jueves de descanso: el músculo crece mientras ustedes recuperan.',
  'Viernes: se entrena primero y se celebra después.',
  'Sábado de pierna: el día más duro, y por eso el que más se nota.',
  'Domingo: descansen, coman rico y preparen la semana.'
];
export const weekdayLine = (date: Date): string => WEEKDAY[(date.getDay() + 6) % 7];

/** Un reto de equipo distinto cada día. */
const DARES = [
  'Choquen los cinco después de cada ejercicio.',
  'Cada uno corrige un detalle de técnica del otro, con respeto.',
  'Grito de equipo al terminar la rutina.',
  'Foto de equipo en el espejo del gimnasio para el álbum de San Andrés.',
  'El que termine primero le lleva agua al otro.',
  'Cuenten en voz alta las repeticiones del otro en una serie.',
  'Elijan entre los dos la canción para la última serie.',
  'Plancha en equipo: aguanten juntos hasta que el primero caiga.',
  'Digan en voz alta en qué mejoró el otro esta semana.',
  'Mientras caminan, escojan juntos el primer plan que harán en San Andrés.',
  'Cero celular entre series por 20 minutos, salvo esta app.',
  'Al terminar, 5 minutos de estiramiento en equipo.',
  'El que tenga más estrellas hoy elige la playlist de mañana.',
  'Pónganse de acuerdo en una frase de equipo y grítenla, bajito, antes de empezar.'
];
const REST_DARES = [
  'Hoy es descanso: salgan a caminar 30 minutos.',
  'Descanso activo: estírense 10 minutos y que Alanita supervise.',
  'Planeen juntos un día completo en San Andrés, de la mañana a la noche.',
  'Cada uno prepara una comida saludable y comparte la foto.'
];
export function dareOf(date: Date, training: boolean): string {
  const n = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return training ? DARES[n % DARES.length] : REST_DARES[n % REST_DARES.length];
}

/** Lo que salta en pantalla al guardar cada serie. */
export const BANGS = ['¡Pum!', '¡Toma!', '¡Eso!', '¡Fácil!', '¡Bestial!', '¡Uff!', '¡Bravo!', '¡Wow!', '¡Zas!', '¡Crack!', '¡Lista!', '¡Boom!'];

/** Ocurrencias para el descanso. Alanita las "dice" mientras duerme. */
const REST: Line[] = [
  () => 'Alanita cuenta tu descanso. Bueno, lo intenta: se quedó dormida.',
  () => 'Hidrátate. Alanita aprueba el agua; el café, todavía no.',
  () => 'Mírate al espejo y revisa la postura. Hombros atrás.',
  () => 'Sacude los brazos como pingüino feliz. Es por ciencia.',
  v => `Busca a ${v.other} y hazle una seña de ánimo. Ya.`,
  () => 'Haz tu mejor cara de modelo de bloqueador solar.',
  () => 'Respira hondo: huele a San Andrés... bueno, a gimnasio. Casi.',
  v => `Pregúntale a ${v.other} cuántas series lleva. Competencia sana.`,
  () => 'Descansar también es entrenar. Lo dice la ciencia y Alanita, que es experta.',
  () => 'Estira el cuello despacio, como gata recién levantada.',
  v => `Pregunta: ¿quién levanta más hoy, tú o ${v.other}? Respuesta: los dos.`,
  () => 'Imagínate con un coco en la mano. Sigue imaginando. Ya casi.'
];
export const restLine = (v: Voice, seed: number): string => pick(REST, seed)(v);
const WAKE = ['¡Miau! Ya toca.', 'Alanita se despertó: a darle.', '¡Arriba, que se enfría el músculo!'];
export const wakeLine = (seed: number): string => pick(WAKE, seed);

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

const GROUP: Record<string, 'legs' | 'upper' | 'core' | 'cardio'> = {
  Glúteos: 'legs', Cuádriceps: 'legs', Femorales: 'legs', Pantorrillas: 'legs',
  Espalda: 'upper', Pecho: 'upper', Hombros: 'upper', Brazos: 'upper', Abdomen: 'core', Cardio: 'cardio'
};

export const cheerTitle = (m: Moment): string => m.final ? `¡Rutina completa, ${m.v.name}!` : pick(TITLES[m.v.p], m.seed)(m.v);

/** Alterna mensajes de la meta de cada uno con mensajes de equipo, para que no se repitan en el día. */
export function cheerText(m: Moment): string {
  if (m.final) return pick(FINAL, m.seed)(m.v);
  if (m.warm) return pick(WARM, m.seed)(m.v);
  if (m.total > 3 && m.total - m.done <= 2) return pick(ALMOST[m.v.p], m.seed)(m.v);
  const goal = BY_GOAL[m.v.p][GROUP[m.muscle] ?? (m.unit === 'min' ? 'cardio' : 'legs')];
  return m.seed % 2 ? pick(TEAM, m.seed >> 1)(m.v) : pick(goal, m.seed >> 1)(m.v);
}

/** Cómo va la otra persona: un poquito de competencia sana. */
export function mateLine(m: Moment): string {
  if (!m.mate?.total) return '';
  const o = m.v.other, him = ella(m.v);
  if (m.done === m.total && m.mate.done < m.mate.total) return `Terminaste antes que ${o}. Ve y dale ánimo, que van juntos.`;
  if (m.mate.done === m.mate.total) return `${o} ya terminó todo y te está esperando. ¡A cerrar!`;
  if (m.mate.done > m.done) return `${o} va en ${m.mate.done} de ${m.mate.total}. ¡${him ? 'Alcánzalo' : 'Alcánzala'}!`;
  if (m.mate.done === m.done) return `Van parejos, ${m.done} y ${m.mate.done}. Así se entrena en equipo.`;
  return `Le llevas ventaja a ${o}. ${him ? 'Anímalo' : 'Anímala'} a alcanzarte.`;
}

export const cheerAgain = (seed: number): number => seed;
export const helloText = (v: Voice, seed: number): string => pick(HELLO[v.p], seed)(v);
export const starAnswer = (stars: number): string => ANSWERS[stars - 1] ?? '';

/** Aviso en vivo cuando la otra persona termina un ejercicio. */
const NEWS: ((v: Voice, ex: string) => string)[] = [
  (v, ex) => `${v.other} terminó ${ex}. Mándale un ¡vamos! desde tu máquina.`,
  (v, ex) => `${v.other} acaba de cerrar ${ex}. Te toca lucirte.`,
  (v, ex) => `Atención: ${v.other} va con todo. ${ex}, listo.`,
  (v, ex) => `${v.other} completó ${ex}. El equipo avanza.`,
  (v, ex) => `${v.other} ya hizo ${ex}. Un guiño de ánimo no sobra.`
];
export const newsText = (v: Voice, ex: string, seed: number): string => pick(NEWS, seed)(v, ex.toLowerCase());
