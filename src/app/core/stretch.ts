import { Exercise } from './models';

/** Un paso del estiramiento guiado. */
export interface Move { name: string; secs: number; how: string; fun: string; pose: 'arms' | 'hips' | 'legs' | 'squat' | 'twist' | 'floor' | 'side' | 'breathe'; }

/** Antes de entrenar: movilidad en movimiento, para despertar articulaciones (nunca estiramiento largo en frío). */
export const BEFORE: Move[] = [
  { name: 'Círculos de brazos', secs: 30, pose: 'arms', how: 'Brazos estirados a los lados. Diez círculos pequeños hacia adelante y diez hacia atrás, cada vez más grandes.', fun: 'Como helicóptero a punto de despegar a San Andrés.' },
  { name: 'Rotación de cadera', secs: 30, pose: 'hips', how: 'Manos en la cintura y pies al ancho de los hombros. Dibuja círculos grandes con la cadera, a un lado y luego al otro.', fun: 'Modo hula-hula. Prohibido reírse... bueno, permitido.' },
  { name: 'Balanceo de pierna derecha', secs: 30, pose: 'legs', how: 'Apóyate en algo firme. Balancea la pierna adelante y atrás, sin forzar, subiendo poco a poco.', fun: 'Patada de futbolista en cámara lenta.' },
  { name: 'Balanceo de pierna izquierda', secs: 30, pose: 'legs', how: 'Ahora la otra. Mismo movimiento suave, espalda recta.', fun: 'Que no se ponga celosa la otra pierna.' },
  { name: 'Sentadilla con pausa', secs: 40, pose: 'squat', how: 'Sin peso. Baja despacio, quédate dos segundos abajo con el pecho arriba y sube. Diez veces.', fun: 'Abajo, arriba... como el ánimo cuando ves al otro llegar.' },
  { name: 'Zancada con giro', secs: 40, pose: 'twist', how: 'Da un paso largo adelante, baja la rodilla de atrás y gira el tronco hacia la pierna de adelante. Alterna lados.', fun: 'Gira y busca a tu compañero de equipo. Es parte del ejercicio.' },
  { name: 'Puente de glúteo', secs: 30, pose: 'floor', how: 'Boca arriba, rodillas dobladas. Sube la cadera apretando glúteos, aguanta un segundo y baja. Doce veces.', fun: 'Glúteos encendidos: ya pueden empezar los de verdad.' },
  { name: 'Choque de manos', secs: 10, pose: 'breathe', how: 'Párense frente a frente, respiren hondo y choquen las manos. Listos para entrenar.', fun: '¡Equipo GymApp en la cancha!' }
];

/** Al terminar: estiramiento quieto y respiración, para soltar y recuperarse. */
export const AFTER: Move[] = [
  { name: 'Cuádriceps derecho', secs: 30, pose: 'legs', how: 'De pie, toma el empeine derecho y lleva el talón al glúteo. Rodillas juntas y cadera adelante.', fun: 'Equilibrio de flamenco. Si se tambalean, agárrense uno del otro.' },
  { name: 'Cuádriceps izquierdo', secs: 30, pose: 'legs', how: 'Ahora el izquierdo. Respira lento y no rebotes.', fun: 'Flamenco del otro lado. Elegancia caribeña.' },
  { name: 'Femorales sentado', secs: 40, pose: 'floor', how: 'Sentado, piernas estiradas. Lleva el pecho hacia las rodillas con la espalda larga, sin redondearla.', fun: 'No hace falta tocar los pies. Hace falta respirar.' },
  { name: 'Glúteo en figura 4', secs: 40, pose: 'floor', how: 'Boca arriba, cruza el tobillo derecho sobre la rodilla izquierda y acerca las piernas al pecho. 20 s por lado.', fun: 'El glúteo te dice gracias. Con acento isleño.' },
  { name: 'Mariposa', secs: 30, pose: 'floor', how: 'Sentado, junta las plantas de los pies y deja caer las rodillas hacia los lados. Espalda recta.', fun: 'Aletea suave. Alanita haría esto mejor, pero vas bien.' },
  { name: 'Pecho y hombros', secs: 30, pose: 'side', how: 'Entrelaza las manos detrás de la espalda, abre el pecho y lleva los hombros atrás y abajo.', fun: 'Pose de foto en la playa: pecho arriba, mirada al horizonte.' },
  { name: 'Postura del niño', secs: 40, pose: 'breathe', how: 'De rodillas, siéntate en los talones y lleva los brazos estirados al frente, con la frente al piso.', fun: 'Descanso total. Respira como si oyeras el mar.' },
  { name: 'Cierre de equipo', secs: 10, pose: 'breathe', how: 'Respiren hondo tres veces y choquen los puños. Hoy cumplieron juntos.', fun: 'Rutina cerrada: así se termina en equipo.' }
];

const minutes = (moves: Move[]) => Math.max(1, Math.round(moves.reduce((a, m) => a + m.secs, 0) / 60));
const exercise = (id: string, name: string, moves: Move[], avoid: string): Exercise =>
  ({ id, name, muscle: 'Movilidad', equipment: 'Sin equipo', unit: 'min', step: 0, cues: moves.map(m => `${m.name} (${m.secs} s): ${m.how}`), avoid });

export const STRETCHES: Exercise[] = [
  exercise('estira-inicio', 'Estiramiento previo', BEFORE, 'Quedarte quieto mucho rato en frío o rebotar.'),
  exercise('estira-final', 'Estiramiento final', AFTER, 'Rebotar o forzar hasta que duela.')
];
export const STRETCH_MIN = { before: minutes(BEFORE), after: minutes(AFTER) };
export const isStretch = (id: string): boolean => id === 'estira-inicio' || id === 'estira-final';
export const movesOf = (id: string): Move[] => id === 'estira-final' ? AFTER : BEFORE;
