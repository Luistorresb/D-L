import { STRETCH_MIN } from './stretch';
import { Day, ProfileId, Rx, Station } from './models';

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
/** Viaja dentro de cada día: un plan guardado sin esta marca se reemplaza por el plan actual. */
export const PLAN_REV = 5;
/** Día de descanso si no eligen otro (0 = lunes … 6 = domingo). */
export const DEFAULT_REST = 6;

/** Nombres que cambiaron entre versiones: se unifican para no partir el historial. */
export const RENAMED: Record<string, string> = { 'Prensa de pierna': 'Prensa inclinada', 'Sentadilla dividida': 'Sentadilla búlgara' };

/** Lo que hace cada uno en un ejercicio compartido: mismo movimiento, peso de cada uno. */
type Dose = { ex: string; mujer: Rx; hombre: Rx };
type Part = Omit<Rx, 'ex'>;
const r = (sets: number, min: number, max: number, kg = 0, rest = 60): Part => ({ sets, min, max, kg, rest });
const min = (m: number): Part => r(1, m, m);
/** Mismas series y descanso para los dos; solo cambia el peso de arranque. */
const same = (ex: string, sets: number, lo: number, hi: number, rest: number, kgMujer = 0, kgHombre = kgMujer): Dose =>
  ({ ex, mujer: { ex, ...r(sets, lo, hi, kgMujer, rest) }, hombre: { ex, ...r(sets, lo, hi, kgHombre, rest) } });
const dose = (ex: string, a: Part, b: Part): Dose => ({ ex, mujer: { ex, ...a }, hombre: { ex, ...b } });

/** Estiramiento guiado al empezar y al terminar, igual para los dos. */
const BEFORE = dose('estira-inicio', min(STRETCH_MIN.before), min(STRETCH_MIN.before));
const AFTER = dose('estira-final', min(STRETCH_MIN.after), min(STRETCH_MIN.after));
/** Cinco minutos suaves para arrancar juntos. */
const WARM = dose('eliptica', min(5), min(5));
/** Cardio extra de Luis para bajar de peso: solo después de empuje o tracción, nunca antes de pierna. */
const WALK: Partial<Record<ProfileId, Rx>> = { hombre: { ex: 'caminadora', ...min(20) } };

interface Session { title: string; main: Dose[]; walk?: boolean; }

/**
 * Plan de hipertrofia en 6 sesiones: empuje, tracción y pierna, dos veces por semana.
 * Cada músculo se entrena 2 veces con al menos 72 h entre una y otra, y dos sesiones seguidas
 * nunca comparten músculos principales ni secundarios, sin importar qué día se descanse.
 */
export const SESSIONS: Session[] = [
  {
    title: 'Empuje A · Pecho', walk: true, main: [
      same('press-banca', 4, 6, 8, 150, 25, 40),
      same('press-inclinado-mancuernas', 3, 8, 10, 120, 8, 16),
      same('aperturas', 3, 12, 15, 75, 20, 35),
      same('laterales', 4, 12, 15, 60, 5, 8),
      same('triceps-cabeza', 3, 10, 12, 75, 10, 17.5)
    ]
  },
  {
    title: 'Tracción A · Espalda ancha', walk: true, main: [
      same('dominadas', 4, 6, 10, 120),
      same('remo-mancuerna', 3, 8, 10, 90, 10, 20),
      same('pullover-polea', 2, 12, 15, 60, 12.5, 20),
      same('face-pull', 3, 12, 15, 60, 10, 15),
      same('curl-ez', 3, 8, 12, 75, 10, 20),
      same('curl-martillo', 2, 10, 12, 60, 6, 12),
      same('crunch-polea', 3, 10, 15, 60, 15, 25)
    ]
  },
  {
    title: 'Pierna A · Cuádriceps', main: [
      same('sentadilla', 4, 6, 8, 150, 35, 50),
      same('prensa', 3, 10, 12, 120, 80, 120),
      same('bulgara', 3, 8, 10, 90, 8, 12),
      same('extension-pierna', 3, 12, 15, 60, 25, 40),
      same('curl-femoral-sentado', 3, 10, 12, 60, 25, 35),
      same('pantorrilla', 4, 8, 12, 60, 40, 60)
    ]
  },
  {
    title: 'Empuje B · Hombros', walk: true, main: [
      same('press-hombro-mancuernas', 4, 6, 10, 120, 6, 14),
      same('press-inclinado-maquina', 3, 8, 10, 120, 20, 40),
      same('fondos', 3, 8, 12, 90),
      same('laterales-polea', 4, 12, 15, 60, 2.5, 5),
      same('triceps', 3, 12, 15, 60, 12.5, 20),
      same('elevacion-colgado', 3, 10, 15, 60)
    ]
  },
  {
    title: 'Tracción B · Espalda gruesa', main: [
      same('remo-apoyado', 4, 6, 10, 120, 20, 40),
      same('jalon-neutro', 3, 8, 12, 90, 30, 45),
      same('pajaro', 3, 12, 20, 60, 15, 25),
      same('curl-inclinado', 3, 10, 12, 75, 5, 10),
      same('curl-muneca', 2, 15, 20, 45, 10, 20),
      same('curl-muneca-inverso', 2, 15, 20, 45, 5, 10)
    ]
  },
  {
    title: 'Pierna B · Femoral y glúteo', main: [
      same('rumano', 4, 6, 8, 150, 35, 45),
      same('hip-thrust', 4, 8, 10, 120, 55, 60),
      same('curl-femoral', 3, 10, 12, 75, 25, 35),
      same('zancadas', 3, 10, 12, 90, 8, 14),
      dose('abduccion', r(3, 15, 20, 30, 45), r(2, 15, 20, 40, 45)),
      same('pantorrilla-sentado', 4, 12, 15, 45, 20, 30),
      same('pallof', 2, 12, 12, 45, 7.5, 12.5)
    ]
  }
];

const both = (id: string, x: Dose, kind?: Station['kind']): Station => ({ id, mujer: { ...x.mujer }, hombre: { ...x.hombre }, ...(kind && { kind }) });

function session(s: Session, d: number): Day {
  return {
    rev: PLAN_REV, title: s.title, focus: { mujer: s.title, hombre: s.title },
    stations: [
      both(`e${d}`, BEFORE, 'warm'),
      both(`c${d}`, WARM, 'warm'),
      ...s.main.map((x, i) => both(`r${d}-${i}`, x)),
      ...(s.walk ? [{ id: `p${d}`, ...structuredClone(WALK), kind: 'plus' as const }] : []),
      both(`f${d}`, AFTER, 'cool')
    ]
  };
}

const REST_DAY: Day = { rev: PLAN_REV, title: 'Descanso', focus: { mujer: 'Descanso', hombre: 'Descanso' }, stations: [] };

/**
 * La semana base: las 6 sesiones en orden y, al final, el día de descanso.
 * Lo que se ve en cada día lo decide `arrange` según el descanso elegido.
 */
export function defaultPlan(): Day[] {
  return [...SESSIONS.map(session), structuredClone(REST_DAY)];
}

/**
 * Reparte la semana base según el día de descanso: el descanso va en ese día y las 6 sesiones
 * ocupan los demás en el mismo orden. Así ninguna sesión se pierde y el orden de músculos no cambia.
 */
export function arrange(base: Day[], rest: number): Day[] {
  if (base.length !== 7 || rest < 0 || rest > 6) return base;
  let k = 0;
  return WEEKDAYS.map((_, d) => d === rest ? base[6] : base[k++]);
}
/** Lo contrario de `arrange`: vuelve a la semana base después de editar un día. */
export function unarrange(view: Day[], rest: number): Day[] {
  if (view.length !== 7 || rest < 0 || rest > 6) return view;
  const sessions = view.filter((_, d) => d !== rest);
  return [...sessions, view[rest]];
}
