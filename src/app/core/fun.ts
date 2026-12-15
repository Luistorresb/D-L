import { ProfileId } from './models';

/** Mensajes listos para mandar con un toque. `fx` decide la animación que verá la otra persona. */
export interface Quick { id: string; icon: string; text: string | Record<ProfileId, string>; fx: 'rain' | 'heart' | 'fire' | 'food' | 'sea'; }

/** El texto depende de a quién va: `mujer` es el texto que recibe ella. */
export const QUICK: Quick[] = [
  { id: 'rosa', icon: '🌹', text: 'Te mando una rosa', fx: 'rain' },
  { id: 'linda', icon: '😍', text: { mujer: 'Estás preciosa', hombre: 'Estás guapísimo' }, fx: 'heart' },
  { id: 'bello', icon: '✨', text: 'Eres lo más bello que tengo', fx: 'heart' },
  { id: 'genial', icon: '😎', text: 'Te ves genial hoy', fx: 'fire' },
  { id: 'vamos', icon: '🔥', text: '¡Vamos con todo, tú puedes!', fx: 'fire' },
  { id: 'burger', icon: '🍔', text: '¿Vamos por unas hamburguesitas después?', fx: 'food' },
  { id: 'beso', icon: '😘', text: 'Un beso en plena serie', fx: 'heart' },
  { id: 'amo', icon: '❤️', text: 'Me encantas', fx: 'heart' },
  { id: 'ardes', icon: '💪', text: 'Estás que ardes', fx: 'fire' },
  { id: 'isla', icon: '🏝️', text: 'San Andrés nos espera', fx: 'sea' },
  { id: 'agua', icon: '💧', text: 'Hidrátate, mi amor', fx: 'sea' },
  { id: 'gata', icon: '🐱', text: 'Alanita te manda un miau de ánimo', fx: 'rain' },
  { id: 'cafe', icon: '☕', text: '¿Cafecito al salir?', fx: 'food' },
  { id: 'mira', icon: '👀', text: 'Te estoy mirando... y me encanta', fx: 'heart' }
];
/** Respuestas rápidas al recibir un mensaje. */
export const REPLIES = [
  { icon: '❤️', text: 'Me alegraste el día' }, { icon: '🥰', text: 'Me derrites' }, { icon: '🙌', text: '¡Sí, vamos!' }, { icon: '🔥', text: '¡Con todo!' }
];
export const quickText = (q: Quick, to: ProfileId): string => typeof q.text === 'string' ? q.text : q.text[to];
export const fxOf = (kind: string): Quick['fx'] => QUICK.find(q => q.id === kind)?.fx ?? (kind === 'reward' ? 'food' : kind === 'reply' ? 'heart' : 'rain');

/** Premios que se canjean con cocos. Pueden agregar los suyos. */
export const DEFAULT_REWARDS = [
  { id: 'peli', title: 'Escojo la película', cost: 30 },
  { id: 'helado', title: 'Me invitas un helado', cost: 40 },
  { id: 'platos', title: 'Un día sin lavar platos', cost: 50 },
  { id: 'masaje', title: 'Masaje de 10 minutos', cost: 60 },
  { id: 'desayuno', title: 'Desayuno en la cama', cost: 80 },
  { id: 'burger', title: 'Hamburguesitas en la noche', cost: 100 },
  { id: 'cita', title: 'Cita sorpresa', cost: 150 }
];

/** Castigos divertidos para quien pierde el duelo de la semana. */
export const PUNISHMENTS = [
  'Prepara el batido del otro toda la semana.', 'Canta una canción en el carro, completa.', 'Carga el bolso del gimnasio de los dos.',
  'Hace el baile de la victoria del ganador, con público.', 'Le debe un masaje de pies al ganador.', 'Escoge el ganador la comida del sábado.',
  'Le escribe una carta de amor al ganador. A mano.', 'Lava los platos tres noches.'
];

export interface Stats {
  workouts: number; sets: Record<ProfileId, number>; flame: number; best: number; dares: number;
  stretches: number; pings: number; spends: number; glutes: number; early: number; both: number;
}
export interface Achievement { id: string; icon: string; title: string; text: string; test: (s: Stats) => boolean; }
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primero', icon: '🎉', title: 'Primer día', text: 'Entrenaron por primera vez.', test: s => s.workouts >= 1 },
  { id: 'juntos', icon: '💞', title: 'Equipo D&L', text: 'Un día en que entrenaron los dos.', test: s => s.both >= 1 },
  { id: 'chispa', icon: '🔥', title: 'Chispa', text: 'Llama de 3 días.', test: s => s.best >= 3 },
  { id: 'hoguera', icon: '🌋', title: 'Hoguera', text: 'Llama de 7 días.', test: s => s.best >= 7 },
  { id: 'volcan', icon: '☄️', title: 'Volcán', text: 'Llama de 14 días.', test: s => s.best >= 14 },
  { id: 'semana', icon: '📅', title: 'Constancia', text: '7 días de entreno.', test: s => s.workouts >= 7 },
  { id: 'veinte', icon: '🏅', title: 'Imparables', text: '20 días de entreno.', test: s => s.workouts >= 20 },
  { id: 'cien', icon: '💯', title: '100 series', text: 'Entre los dos, 100 series.', test: s => s.sets.mujer + s.sets.hombre >= 100 },
  { id: 'quinientas', icon: '🏆', title: '500 series', text: 'Entre los dos, 500 series.', test: s => s.sets.mujer + s.sets.hombre >= 500 },
  { id: 'gluteo', icon: '🍑', title: 'Glúteo de acero', text: '60 series de glúteo.', test: s => s.glutes >= 60 },
  { id: 'reto', icon: '🎯', title: 'Retadores', text: 'Primer reto en pareja.', test: s => s.dares >= 1 },
  { id: 'retos', icon: '🥇', title: 'Pareja de retos', text: '10 retos en pareja.', test: s => s.dares >= 10 },
  { id: 'flexibles', icon: '🧘', title: 'Flexibles', text: '10 estiramientos completos.', test: s => s.stretches >= 10 },
  { id: 'cartas', icon: '💌', title: 'Romance en el gym', text: '20 mensajes de amor.', test: s => s.pings >= 20 },
  { id: 'premio', icon: '🎁', title: 'Primer premio', text: 'Canjearon su primer premio.', test: s => s.spends >= 1 },
  { id: 'madrugar', icon: '🌅', title: 'Madrugadores', text: 'Entrenaron antes de las 7 a. m.', test: s => s.early >= 1 }
];

/** Tamaño de la llama según los días seguidos. */
export function flameLevel(days: number): 0 | 1 | 2 | 3 | 4 {
  return days <= 0 ? 0 : days < 3 ? 1 : days < 7 ? 2 : days < 14 ? 3 : 4;
}
export const FLAME_NAME = ['Apagada', 'Chispita', 'Fogata', 'Hoguera', 'Volcán'];
export const CAT_MOOD = [
  'Alanita está triste: la llama se apagó.', 'Alanita está contenta.', 'Alanita estrena moño de lo orgullosa que está.',
  'Alanita sacó sus gafas de playa.', 'Alanita tiene corona: son la realeza del gym.'
];

export const pickBy = <T>(list: T[], seed: number): T => list[Math.abs(seed) % list.length];
