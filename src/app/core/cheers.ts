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
  mujer: [v => `¡Qué reina, ${v.name}!`, v => `¡Así se hace, ${v.name}!`, v => `¡Eres fuego, ${v.name}!`, v => `¡Imparable, ${v.name}!`,
    v => `¡Qué fuerza, ${v.name}!`, v => `¡Divina, ${v.name}!`, v => `¡Lo hiciste, ${v.name}!`, v => `¡Brutal, ${v.name}!`, v => `¡Esa es, ${v.name}!`],
  hombre: [v => `¡Qué máquina, ${v.name}!`, v => `¡Así se hace, ${v.name}!`, v => `¡Eres fuego, ${v.name}!`, v => `¡Imparable, ${v.name}!`,
    v => `¡Qué fuerza, ${v.name}!`, v => `¡Bestia, ${v.name}!`, v => `¡Lo hiciste, ${v.name}!`, v => `¡Brutal, ${v.name}!`, v => `¡Ese es, ${v.name}!`]
};

/** Mensajes según lo que se entrenó y la meta de cada uno. */
const BY_GOAL: Record<ProfileId, Record<'legs' | 'upper' | 'core' | 'cardio', Line[]>> = {
  mujer: {
    legs: [
      v => `Ese glúteo va a llegar firme a la arena. ${v.other} ya está avisado.`,
      () => 'Piernas de playa en construcción, y van quedando divinas.',
      () => 'Cada repetición marca un poquito más. Así es como se define.',
      v => `${v.other} va a tener que concentrarse mucho en San Andrés.`,
      () => 'Fuerza en la pierna y coquetería en la mirada: combinación peligrosa.',
      v => `Con esas piernas, la arena de San Andrés no está lista. ${v.other} tampoco.`
    ],
    upper: [
      () => 'Espalda y hombros marcados para lucir ese vestido de baño.',
      v => `Brazos firmes para abrazar a ${v.other} en el mar.`,
      () => 'Postura de reina: hombros atrás y mirada al frente.'
    ],
    core: [() => 'Cintura marcada en camino. Ese abdomen va a brillar al sol.', () => 'Centro firme, postura de modelo en la arena.'],
    cardio: [() => 'Este cardio deja la definición a la vista.', v => `Cada minuto quema y marca. ${v.other} te admira.`]
  },
  hombre: {
    legs: [
      () => 'Las piernas grandes queman más. Eso es grasa despidiéndose.',
      v => `Piernas fuertes para cargar a ${v.other} por la playa.`,
      () => 'Músculo que construyes, caloría que se va sola.',
      () => 'Pierna hecha, metabolismo encendido por horas.'
    ],
    upper: [
      () => 'Espalda ancha y cintura que baja. Vas por buen camino.',
      v => `Con esos brazos, ${v.other} se va a sentir protegida en el mar.`,
      () => 'Fuerza arriba, kilos abajo. Así se transforma uno.'
    ],
    core: [() => 'Abdomen de playa en construcción. Cada día menos panza, más actitud.', () => 'Centro firme: te paras distinto y se nota.'],
    cardio: [
      () => 'Cada minuto de cardio es un poquito menos de equipaje en enero.',
      () => 'Sudar así es bajar de peso de verdad. Lo estás logrando.',
      v => `Ese corazón trabajó duro. Y sigue latiendo por ${v.other}.`
    ]
  }
};

const LOVE: Line[] = [
  v => `Eres lo más increíble, y siempre tendrás a ${mate(v)} ${v.other} ahí.`,
  v => `A ${v.other} le encanta entrenar contigo. Vamos por el siguiente.`,
  v => `Cuando sientas que no puedes más, acuérdate: ${v.other} está contigo.`,
  v => `Tú y ${v.other} hacen el mejor equipo de este gimnasio.`,
  v => `Nadie entrena como tú, y ${mate(v)} ${v.other} lo sabe.`,
  () => 'Viniste, lo intentaste y lo terminaste. Tienes más fuerza de la que crees.'
];

const WARM: Line[] = [() => 'Calentamiento listo. Ahora sí, a lo que vinimos.', v => `Cuerpo despierto. ${v.other} y tú, a darlo todo.`];

/** Cuando falta poco. Alanita, la gata de ella, espera en casa. */
const ALMOST: Record<ProfileId, Line[]> = {
  mujer: [
    () => 'Ya casi. Alanita te espera en casa, y tú vas a llegar sintiéndote la mejor.',
    v => `Último empujón. ${v.other}, la ducha calientita y los mimos de Alanita te esperan.`,
    () => 'Falta poquito. Alanita ya debe estar en la puerta preguntando por ti.',
    v => `Un esfuerzo más y a casa con ${v.other}. Alanita merece que le cuentes lo bien que entrenaste.`
  ],
  hombre: [
    v => `Ya casi. Alanita espera en casa, y ${v.other} también quiere irse contigo.`,
    () => 'Último empujón. Esa gata te va a recibir como a un campeón.',
    v => `Falta poquito. Termina fuerte y ve con ${v.other}: Alanita los espera.`,
    () => 'Un esfuerzo más. Alanita ya está calentando el sofá para el descanso.'
  ]
};

const FINAL: Line[] = [
  () => 'Rutina completa. Corre a casa, que Alanita te tiene ronroneos guardados.',
  v => `Todo hecho. Ahora sí: casa, comida rica, ${v.other} y Alanita. El plan perfecto.`,
  v => `Terminaste todo. ${v.other} no podría sentir más orgullo de ti.`,
  v => `Eres increíble, y ${mate(v)} ${v.other} va a estar siempre a tu lado.`,
  v => `Hoy ganaste tú. Descansa, come rico y celébralo con ${v.other}.`,
  () => 'Rutina completa. San Andrés se acerca, y tú llegas cada día más firme.'
];

const HELLO: Record<ProfileId, Line[]> = {
  mujer: [
    v => `Qué bueno verte. ${v.other} cuenta contigo hoy.`, () => 'Hoy es un gran día para sentirte orgullosa de ti.',
    () => 'Piernas firmes, glúteo de playa y esa sonrisa: vamos por todo.', v => `Eres lo mejor de este equipo. No le digas a ${v.other}.`,
    () => 'Cada día más definida. El espejo y San Andrés lo van a notar.',
    () => 'Alanita ya sabe que hoy vuelves más fuerte. No la decepciones.',
    v => `Un día más juntos con ${v.other}. Eso ya es ganar.`
  ],
  hombre: [
    v => `Qué bueno verte. ${v.other} cuenta contigo hoy.`, () => 'Hoy es un gran día para sentirte orgulloso de ti.',
    () => 'Cada entrenamiento son gramos menos y ganas más. Vamos.', v => `Eres lo mejor de este equipo. No le digas a ${v.other}.`,
    () => 'Paso a paso se baja de peso. Y vas con todo.',
    () => 'Alanita cree en ti. Bueno, cree en su comida, pero también en ti.',
    v => `Un día más juntos con ${v.other}. Eso ya es ganar.`
  ]
};

/** Un empujón distinto según el día de la semana (lunes = 0). */
const WEEKDAY: string[] = [
  'Lunes: el que empieza la semana entrenando la termina ganando.',
  'Martes de torso: hombros atrás y a brillar.',
  'Miércoles: mitad de semana, y ustedes ni se cansan.',
  'Jueves de descanso: el músculo crece mientras ustedes se miman.',
  'Viernes: se entrena primero y se celebra después.',
  'Sábado de pierna: el día más duro, y por eso el que más se nota.',
  'Domingo: descansen, coman rico y abracen a Alanita.'
];
export const weekdayLine = (date: Date): string => WEEKDAY[(date.getDay() + 6) % 7];

/** Un reto en pareja distinto cada día. */
const DARES = [
  'Choquen los cinco después de cada ejercicio.',
  'Díganse un piropo entre series. Uno nuevo cada vez.',
  'Abrazo sudado de 10 segundos al terminar la rutina.',
  'Foto juntos en el espejo del gimnasio para el álbum de San Andrés.',
  'El que termine primero le lleva agua al otro.',
  'Cuenten en voz alta las repeticiones del otro en una serie.',
  'Elijan entre los dos la canción para la última serie.',
  'Un beso a la mitad de la rutina. Discreto o no, ustedes deciden.',
  'Digan en voz alta una cosa que admiran del otro.',
  'Mientras caminan, escojan juntos el primer plan que harán en San Andrés.',
  'Cero celular entre series por 20 minutos, salvo esta app.',
  'Al llegar a casa, 5 minutos de estiramiento juntos y mimos para Alanita.',
  'El que tenga más estrellas hoy elige la película de la noche.',
  'Pónganse de acuerdo en una frase de equipo y grítenla, bajito, antes de empezar.'
];
const REST_DARES = [
  'Hoy es descanso: salgan a caminar 30 minutos de la mano.',
  'Descanso con mimos: estírense juntos y que Alanita supervise.',
  'Planeen juntos un día completo en San Andrés, de la mañana a la noche.',
  'Preparen juntos una comida rica y saludable.'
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
  () => 'Mírate al espejo y guiña. Nadie está mirando... o sí.',
  () => 'Sacude los brazos como pingüino feliz. Es por ciencia.',
  v => `Busca a ${v.other} con la mirada y sonríe. Ya.`,
  () => 'Haz tu mejor cara de modelo de bloqueador solar.',
  () => 'Respira hondo: huele a San Andrés... bueno, a gimnasio. Casi.',
  v => `Dile a ${v.other} "te ves bien" con los ojos. Sin hablar.`,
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

/** Alterna mensajes de la meta de cada uno con mensajes de pareja, para que no se repitan en el día. */
export function cheerText(m: Moment): string {
  if (m.final) return pick(FINAL, m.seed)(m.v);
  if (m.warm) return pick(WARM, m.seed)(m.v);
  if (m.total > 3 && m.total - m.done <= 2) return pick(ALMOST[m.v.p], m.seed)(m.v);
  const goal = BY_GOAL[m.v.p][GROUP[m.muscle] ?? (m.unit === 'min' ? 'cardio' : 'legs')];
  return m.seed % 2 ? pick(LOVE, m.seed >> 1)(m.v) : pick(goal, m.seed >> 1)(m.v);
}

/** Cómo va la otra persona: un poquito de competencia sana. */
export function mateLine(m: Moment): string {
  if (!m.mate?.total) return '';
  const o = m.v.other, him = ella(m.v);
  if (m.done === m.total && m.mate.done < m.mate.total) return `Terminaste antes que ${o}. Ve y dale ánimo, que van juntos.`;
  if (m.mate.done === m.mate.total) return `${o} ya terminó todo y te está esperando con una sonrisa.`;
  if (m.mate.done > m.done) return `${o} va en ${m.mate.done} de ${m.mate.total}. ¡${him ? 'Alcánzalo' : 'Alcánzala'}!`;
  if (m.mate.done === m.done) return `Van parejos, ${m.done} y ${m.mate.done}. Así se entrena en equipo.`;
  return `Le llevas ventaja a ${o}. ${him ? 'Espéralo' : 'Espérala'} con un guiño.`;
}

export const cheerAgain = (seed: number): number => seed;
export const helloText = (v: Voice, seed: number): string => pick(HELLO[v.p], seed)(v);
export const starAnswer = (stars: number): string => ANSWERS[stars - 1] ?? '';

/** Aviso en vivo cuando la otra persona termina un ejercicio. */
const NEWS: ((v: Voice, ex: string) => string)[] = [
  (v, ex) => `${v.other} terminó ${ex}. Mándale un beso desde tu máquina.`,
  (v, ex) => `${v.other} acaba de cerrar ${ex}. Te toca lucirte.`,
  (v, ex) => `Atención: ${v.other} va con todo. ${ex}, listo.`,
  (v, ex) => `${v.other} completó ${ex} y seguro pensó en ti.`,
  (v, ex) => `${v.other} ya hizo ${ex}. Un guiño de ánimo no sobra.`
];
export const newsText = (v: Voice, ex: string, seed: number): string => pick(NEWS, seed)(v, ex.toLowerCase());
