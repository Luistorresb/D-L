import { customExercise } from './custom';
import { LIBRARY } from './library';
import { Day, ProfileId, PROFILES, Rx, Station } from './models';

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
/** Viaja dentro de cada día: un plan guardado sin esta marca se reemplaza por las rutinas originales reforzadas. */
export const PLAN_REV = 2;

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

const rx = (ex: string, sets: number, min: number, max: number, kg = 0, rest = 60): Rx => ({ ex, sets, min, max, kg, rest });

/** Cinco minutos suaves antes de cada rutina, cada uno en su máquina. */
const WARM: Record<ProfileId, Rx> = { mujer: rx('eliptica', 1, 5, 5), hombre: rx('bicicleta', 1, 5, 5) };

/** Ella: más glúteo, pierna y abdomen para definir. Él: abdomen y cardio para bajar de peso. */
const PLUS: Record<ProfileId, Record<string, Rx[]>> = {
  mujer: {
    'Cuádriceps y glúteos': [rx('abduccion', 3, 15, 20, 25, 60), rx('plancha', 3, 20, 40, 0, 45)],
    'Pecho, hombros y tríceps': [rx('crunch-inverso', 3, 12, 15, 0, 45), rx('escaladora', 1, 10, 10)],
    'Femorales y glúteos': [rx('puente', 3, 10, 15, 0, 60), rx('elevacion-piernas', 3, 10, 15, 0, 45)],
    'Espalda, hombros y brazos': [rx('curl-biceps', 3, 10, 12, 5, 60), rx('escaladora', 1, 10, 10)],
    'Glúteos y cuádriceps': [rx('sumo', 3, 12, 15, 12, 60), rx('escaladora', 1, 10, 10)]
  },
  hombre: {
    'Cuádriceps y glúteos': [rx('plancha', 3, 20, 40, 0, 45), rx('caminadora', 1, 15, 15)],
    'Pecho, hombros y tríceps': [rx('crunch-inverso', 3, 12, 15, 0, 45), rx('caminadora', 1, 20, 20)],
    'Espalda y bíceps': [rx('plancha', 3, 20, 40, 0, 45), rx('caminadora', 1, 20, 20)],
    'Espalda, hombros y brazos': [rx('curl-biceps', 3, 10, 12, 8, 60), rx('caminadora', 1, 20, 20)],
    'Femorales y pierna': [rx('elevacion-piernas', 3, 10, 15, 0, 45), rx('caminadora', 1, 20, 20)]
  }
};
const PLUS_ANY: Record<ProfileId, Rx[]> = { mujer: [rx('crunch-inverso', 3, 12, 15, 0, 45)], hombre: [rx('caminadora', 1, 20, 20)] };

function fromOld(e: OldExercise): Rx {
  const name = RENAMED[e.name] ?? e.name, reps = (String(e.reps).match(/\d+/g) ?? ['10']).map(Number);
  return {
    ex: LIBRARY.find(x => x.name === name)?.id ?? customExercise(name).id,
    sets: Number(e.sets) || 3, min: reps[0], max: reps[1] ?? reps[0], rest: Number(e.rest) || 60,
    kg: Number(String(e.weight).replace(',', '.').match(/[\d.]+/)?.[0] ?? 0)
  };
}

const pair = (prefix: string, a: Rx[], b: Rx[], kind?: Station['kind']): Station[] =>
  Array.from({ length: Math.max(a.length, b.length) }, (_, i) => ({ id: `${prefix}${i}`, ...(a[i] && { mujer: a[i] }), ...(b[i] && { hombre: b[i] }), ...(kind && { kind }) }));

function title(day: Record<ProfileId, string>): string {
  const names = [...new Set(PROFILES.map(p => day[p]).filter(n => n && n !== 'Descanso'))];
  if (names.length < 2) return names[0] ?? 'Descanso';
  const [a, b] = names.map(n => n.split(/,| y /)[0]);
  return a === b ? a : `${a} y ${b.toLowerCase()}`;
}

/** Las rutinas que tenían guardadas (o las originales), intactas, entre un calentamiento y el refuerzo de cada uno. */
export function defaultPlan(saved?: unknown): Day[] {
  const mine = saved as OldPlan | undefined;
  const plans = Array.isArray(mine?.plans) && mine.plans.length === 7 ? mine.plans : ORIGINAL.plans;
  const exercises = mine?.exercises ?? ORIGINAL.exercises;
  return plans.map((day, d): Day => {
    const main = (p: ProfileId) => (exercises[day[p]] ?? []).map(fromOld);
    const a = main('mujer'), b = main('hombre');
    const plus = (p: ProfileId, list: Rx[]) => list.length ? (PLUS[p][day[p]] ?? PLUS_ANY[p]).filter(x => !list.some(y => y.ex === x.ex)).map(x => ({ ...x })) : [];
    const warm = (p: ProfileId, list: Rx[]) => list.length ? [{ ...WARM[p] }] : [];
    const focus = (p: ProfileId, list: Rx[]) => list.length ? day[p] : 'Descanso';
    return {
      rev: PLAN_REV, title: title({ mujer: focus('mujer', a), hombre: focus('hombre', b) }),
      focus: { mujer: focus('mujer', a), hombre: focus('hombre', b) },
      stations: [
        ...pair(`c${d}-`, warm('mujer', a), warm('hombre', b), 'warm'),
        ...pair(`r${d}-`, a, b),
        ...pair(`p${d}-`, plus('mujer', a), plus('hombre', b), 'plus')
      ]
    };
  });
}
