import { customExercise } from './custom';
import { LIBRARY } from './library';
import { STRETCH_MIN, isStretch } from './stretch';
import { Day, ProfileId, PROFILES, Rx, Station } from './models';

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
/** Viaja dentro de cada día: un plan guardado sin esta marca se reemplaza por las rutinas originales reforzadas. */
export const PLAN_REV = 4;

interface OldExercise { name: string; sets: number; reps: string; weight: string; rest: number; }
export interface OldPlan { plans?: Record<ProfileId, string>[]; exercises?: Record<string, OldExercise[]>; }

const old = (name: string, sets: number, reps: string, weight: string, rest: number): OldExercise => ({ name, sets, reps, weight, rest });
const both = (routine: string): Record<ProfileId, string> => ({ mujer: routine, hombre: routine });

/** Rutinas con las que nació la app. No se cambian: el refuerzo se suma aparte. */
export const ORIGINAL: Required<OldPlan> = {
  plans: [
    both('Cuádriceps y glúteos'), both('Pecho, hombros y tríceps'), { mujer: 'Femorales y glúteos', hombre: 'Espalda y bíceps' }, both('Descanso'),
    both('Espalda, hombros y brazos'), { mujer: 'Glúteos y cuádriceps', hombre: 'Femorales y pierna' }, both('Descanso')
  ],
  exercises: {
    'Cuádriceps y glúteos': [old('Sentadilla con barra', 4, '8–10', '40 kg', 90), old('Prensa inclinada', 4, '10–12', '80 kg', 75), old('Hip thrust', 4, '10–12', '50 kg', 90), old('Extensión de piernas', 3, '12–15', '25 kg', 60)],
    'Pecho, hombros y tríceps': [old('Press de banca', 4, '8–10', '30 kg', 90), old('Press militar', 3, '10–12', '15 kg', 75), old('Elevaciones laterales', 3, '12–15', '6 kg', 60), old('Extensión de tríceps', 3, '12', '15 kg', 60)],
    'Femorales y glúteos': [old('Peso muerto rumano', 4, '8–10', '35 kg', 90), old('Curl femoral', 4, '10–12', '25 kg', 75), old('Patada de glúteo', 3, '12–15', '12 kg', 60)],
    'Espalda y bíceps': [old('Jalón al pecho', 4, '8–12', '35 kg', 75), old('Remo sentado', 4, '10–12', '30 kg', 75), old('Curl de bíceps', 3, '10–12', '8 kg', 60)],
    'Espalda, hombros y brazos': [old('Remo con barra', 4, '8–10', '30 kg', 90), old('Jalón al pecho', 3, '10–12', '35 kg', 75), old('Face pull', 3, '12–15', '12 kg', 60)],
    'Glúteos y cuádriceps': [old('Hip thrust', 4, '8–10', '55 kg', 90), old('Sentadilla búlgara', 3, '10 c/p', '8 kg', 75), old('Abducción de cadera', 3, '15', '30 kg', 60)],
    'Femorales y pierna': [old('Peso muerto rumano', 4, '8–10', '45 kg', 90), old('Curl femoral', 4, '10–12', '35 kg', 75), old('Prensa de pierna', 3, '10–12', '100 kg', 90)]
  }
};

/** Nombres que cambiaron entre versiones: se unifican para no partir el historial. */
export const RENAMED: Record<string, string> = { 'Prensa de pierna': 'Prensa inclinada', 'Sentadilla dividida': 'Sentadilla búlgara' };

/** Lo que hace cada uno en un ejercicio compartido: mismo movimiento, dosis según su meta. */
type Dose = { ex: string; mujer: Rx; hombre: Rx };
const dose = (ex: string, a: Omit<Rx, 'ex'>, b: Omit<Rx, 'ex'>): Dose => ({ ex, mujer: { ex, ...a }, hombre: { ex, ...b } });
const r = (sets: number, min: number, max: number, kg = 0, rest = 60): Omit<Rx, 'ex'> => ({ sets, min, max, kg, rest });
const min = (m: number): Omit<Rx, 'ex'> => r(1, m, m);

/** Estiramiento guiado al empezar y al terminar, igual para los dos. */
const BEFORE = dose('estira-inicio', min(STRETCH_MIN.before), min(STRETCH_MIN.before));
const AFTER = dose('estira-final', min(STRETCH_MIN.after), min(STRETCH_MIN.after));

/** Pone el estiramiento previo y el final a una semana que no los tenga, sin tocar lo demás. */
export function withStretch(days: Day[]): Day[] {
  return days.map((day, d): Day => {
    const who = PROFILES.filter(p => day.stations.some(s => s[p]));
    const station = (id: string, x: Dose, kind: Station['kind']): Station => ({ id, ...Object.fromEntries(who.map(p => [p, { ...x[p] }])), kind });
    const rest = day.stations.filter(s => !isStretch((s.mujer ?? s.hombre)?.ex ?? ''));
    return { ...day, rev: PLAN_REV, stations: who.length ? [station(`e${d}`, BEFORE, 'warm'), ...rest, station(`f${d}`, AFTER, 'cool')] : rest };
  });
}

/** Cinco minutos suaves para arrancar juntos, cada uno en su máquina. */
const WARM = dose('eliptica', min(5), min(5));

/**
 * Refuerzo del final, igual para los dos. Ella suma series de glúteo y abdomen para definir;
 * él suma minutos de cardio para bajar de peso.
 */
const PLUS: Record<string, Dose[]> = {
  'Cuádriceps y glúteos': [dose('abduccion', r(4, 15, 20, 25, 45), r(2, 15, 20, 30, 45)), dose('caminadora', min(10), min(20))],
  'Pecho, hombros y tríceps': [dose('crunch-inverso', r(3, 12, 15, 0, 45), r(3, 12, 15, 0, 45)), dose('escaladora', min(10), min(15))],
  'Femorales y glúteos': [dose('caminadora', min(10), min(20))],
  'Espalda, hombros y brazos': [dose('curl-biceps', r(3, 10, 12, 5, 60), r(3, 10, 12, 8, 60)), dose('escaladora', min(10), min(15))],
  'Glúteos y cuádriceps': [dose('caminadora', min(10), min(20))]
};
const PLUS_ANY: Dose[] = [dose('crunch-inverso', r(3, 12, 15, 0, 45), r(3, 12, 15, 0, 45)), dose('caminadora', min(10), min(20))];

function fromOld(e: OldExercise): Rx {
  const name = RENAMED[e.name] ?? e.name, reps = (String(e.reps).match(/\d+/g) ?? ['10']).map(Number);
  return {
    ex: LIBRARY.find(x => x.name === name)?.id ?? customExercise(name).id,
    sets: Number(e.sets) || 3, min: reps[0], max: reps[1] ?? reps[0], rest: Number(e.rest) || 60,
    kg: Number(String(e.weight).replace(',', '.').match(/[\d.]+/)?.[0] ?? 0)
  };
}

function title(names: string[]): string {
  if (names.length < 2) return names[0] ?? 'Descanso';
  const [a, b] = names.map(n => n.split(/,| y /)[0]);
  return a === b ? a : `${a} y ${b.toLowerCase()}`;
}

/**
 * Las rutinas que tenían guardadas (o las originales), con los mismos ejercicios para los dos cada día.
 * Si ese día cada uno tenía una rutina distinta, se juntan las dos, intercaladas.
 * Cada persona conserva sus series y pesos; si un ejercicio no era suyo, usa lo que tenga de ese ejercicio otro día.
 */
export function defaultPlan(saved?: unknown): Day[] {
  const mine = saved as OldPlan | undefined;
  const plans = Array.isArray(mine?.plans) && mine.plans.length === 7 ? mine.plans : ORIGINAL.plans;
  const exercises = mine?.exercises ?? ORIGINAL.exercises;
  const routine = (name: string): Rx[] => name && name !== 'Descanso' ? (exercises[name] ?? []).map(fromOld) : [];
  /** Lo que esa persona tiene de un ejercicio en cualquier día de su semana. */
  const own = (p: ProfileId, ex: string): Rx | undefined => plans.flatMap(day => routine(day[p])).find(x => x.ex === ex);

  return withStretch(plans.map((day, d): Day => {
    const lists = PROFILES.map(p => routine(day[p]));
    const who = PROFILES.filter((_, i) => lists[i].length);
    if (!who.length) return { rev: PLAN_REV, title: 'Descanso', focus: { mujer: 'Descanso', hombre: 'Descanso' }, stations: [] };

    const order: string[] = [];
    for (let i = 0; i < Math.max(...lists.map(l => l.length)); i++) for (const l of lists) if (l[i] && !order.includes(l[i].ex)) order.push(l[i].ex);
    const pick = (p: ProfileId, ex: string): Rx => ({ ...(lists[PROFILES.indexOf(p)].find(x => x.ex === ex) ?? own(p, ex) ?? lists.flat().find(x => x.ex === ex)!) });
    const station = (id: string, make: (p: ProfileId) => Rx, kind?: Station['kind']): Station =>
      ({ id, ...Object.fromEntries(who.map(p => [p, make(p)])), ...(kind && { kind }) });

    const names = [...new Set(who.map(p => day[p]))];
    const plus = (names.map(n => PLUS[n]).find(Boolean) ?? PLUS_ANY).filter(x => !order.includes(x.ex));
    const name = title(names);
    return {
      rev: PLAN_REV, title: name,
      focus: { mujer: who.includes('mujer') ? name : 'Descanso', hombre: who.includes('hombre') ? name : 'Descanso' },
      stations: [
        station(`c${d}`, p => ({ ...WARM[p] }), 'warm'),
        ...order.map((ex, i) => station(`r${d}-${i}`, p => pick(p, ex))),
        ...plus.map((x, i) => station(`p${d}-${i}`, p => ({ ...x[p] }), 'plus'))
      ]
    };
  }));
}
