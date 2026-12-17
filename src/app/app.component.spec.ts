import { LIBRARY } from './core/library';
import { Day, PROFILES, SetLog } from './core/models';
import { arrange, defaultPlan, unarrange } from './core/plan';
import { tripInfo } from './core/trip';
import { ahead, emptyState, merge, migrate } from './core/state';

const log = (over: Partial<SetLog>): SetLog => ({ date: '2026-12-14T15:00:00', profile: 'mujer', exercise: 'Hip thrust', set: 1, reps: 10, weight: 40, done: true, at: 1, ...over });

describe('Rutinas', () => {
  const muscle = (id: string) => LIBRARY.find(e => e.id === id)!.muscle;

  it('tiene 6 sesiones y un día de descanso al final', () => {
    const plan = defaultPlan();
    expect(plan.length).toBe(7);
    expect(plan.slice(0, 6).every(d => d.stations.length > 0)).toBeTrue();
    expect(plan[6].stations.length).toBe(0);
  });

  it('pone los mismos ejercicios a los dos, salvo el cardio extra de uno', () => {
    for (const day of defaultPlan()) for (const s of day.stations) {
      if (s.kind === 'plus') continue;
      expect(!!s.mujer).toBe(!!s.hombre);
      if (s.mujer) expect(s.mujer.ex).withContext(day.title).toBe(s.hombre!.ex);
    }
  });

  it('no repite un ejercicio el mismo día para la misma persona', () => {
    for (const day of defaultPlan()) for (const p of PROFILES) {
      const ids = day.stations.flatMap(s => s[p] ? [s[p]!.ex] : []);
      expect(new Set(ids).size).withContext(day.title).toBe(ids.length);
    }
  });

  it('dos sesiones seguidas no comparten músculos grandes ni abdomen, con cualquier día de descanso', () => {
    const big = ['Pecho', 'Espalda', 'Cuádriceps', 'Femorales', 'Glúteos', 'Abdomen'];
    const main = (d: Day) => new Set(d.stations.filter(s => !s.kind).map(s => muscle(s.mujer!.ex)).filter(m => big.includes(m)));
    for (let rest = 0; rest < 7; rest++) {
      const week = arrange(defaultPlan(), rest), training = [...week, ...week].filter(d => d.stations.length);
      for (let i = 0; i < 6; i++) {
        const a = main(training[i]), b = main(training[i + 1]);
        expect([...a].filter(m => b.has(m))).withContext(`${training[i].title} → ${training[i + 1].title}`).toEqual([]);
      }
    }
  });

  it('cada músculo grande se entrena dos veces por semana', () => {
    // La sentadilla y la búlgara también trabajan fuerte el glúteo.
    const hits = (ex: string, m: string) => muscle(ex) === m || (m === 'Glúteos' && ['sentadilla', 'bulgara'].includes(ex));
    for (const m of ['Pecho', 'Espalda', 'Cuádriceps', 'Femorales', 'Glúteos', 'Hombros', 'Brazos', 'Pantorrillas']) {
      const days = defaultPlan().filter(d => d.stations.some(s => !s.kind && hits(s.mujer!.ex, m))).length;
      expect(days).withContext(m).toBeGreaterThanOrEqual(2);
    }
  });

  it('reacomoda las 6 sesiones en orden alrededor del día de descanso, sin perder ninguna', () => {
    const base = defaultPlan();
    for (let rest = 0; rest < 7; rest++) {
      const week = arrange(base, rest);
      expect(week[rest].title).toBe('Descanso');
      expect(week.filter((_, d) => d !== rest).map(d => d.title)).toEqual(base.slice(0, 6).map(d => d.title));
      expect(unarrange(week, rest)).toEqual(base);
    }
  });

  it('reemplaza un plan viejo por el plan nuevo', () => {
    const days = defaultPlan().map(d => ({ ...d, rev: 4 }));
    expect(migrate({ ...emptyState(), days, daysAt: 9 }).daysAt).toBe(0);
  });

  it('respeta los cambios hechos en la semana', () => {
    const days = defaultPlan(); days[0].stations.pop();
    const state = migrate({ ...emptyState(), days, daysAt: 9 });
    expect(merge(emptyState(), state).days[0].stations.length).toBe(days[0].stations.length);
  });

  it('une el día de descanso más reciente entre los dos celulares', () => {
    const remote = { ...emptyState(), rest: 3, restAt: 5 };
    expect(merge(emptyState(), remote).rest).toBe(3);
    expect(ahead({ ...emptyState(), rest: 1, restAt: 9 }, remote)).toBeTrue();
  });

  it('empieza y termina cada día de entreno con estiramiento guiado para los dos', () => {
    for (const day of defaultPlan().filter(d => d.stations.length)) {
      const first = day.stations[0], last = day.stations[day.stations.length - 1];
      expect(first.mujer?.ex ?? first.hombre?.ex).toBe('estira-inicio');
      expect(last.mujer?.ex ?? last.hombre?.ex).toBe('estira-final');
      expect(last.kind).toBe('cool');
    }
  });

  it('solo usa ejercicios que existen en la biblioteca', () => {
    const ids = new Set(LIBRARY.map(e => e.id));
    for (const day of defaultPlan()) for (const s of day.stations) for (const p of PROFILES) if (s[p]) expect(ids.has(s[p]!.ex)).withContext(s[p]!.ex).toBeTrue();
  });
});

describe('Viaje', () => {
  it('cuenta hasta enero y luego hasta la fecha que pongan', () => {
    expect(tripInfo('', '2026-12-15')).toEqual({ active: true, days: 29, there: false, unit: 'días para San Andrés', text: 'Faltan 29 días' });
    expect(tripInfo('2027-01-09', '2027-01-08')).toEqual({ active: true, days: 1, there: false, unit: 'día para San Andrés', text: 'Falta 1 día' });
    expect(tripInfo('2027-01-09', '2027-01-09').there).toBeTrue();
    expect(tripInfo('2027-01-09', '2027-01-20').active).toBeFalse();
    expect(tripInfo('', '2027-01-13').text).toBe('¡Llegó el día!');
    expect(tripInfo('', '2027-01-21').active).toBeFalse();
  });
});

describe('Datos', () => {
  it('une las series registradas en dos celulares', () => {
    const a = { ...emptyState(), sessions: [log({ set: 1 })] };
    const b = { ...emptyState(), sessions: [log({ profile: 'hombre', set: 1 })] };
    expect(merge(a, b).sessions.length).toBe(2);
  });

  it('une las estrellas y deja la calificación más reciente', () => {
    const mark = { day: '2026-12-14', profile: 'hombre' as const, exercise: 'Hip thrust', stars: 2, at: 1 };
    const merged = merge({ ...emptyState(), marks: [mark] }, migrate({ ...emptyState(), marks: [{ ...mark, stars: 5, at: 2 }] }));
    expect(merged.marks.map(m => m.stars)).toEqual([5]);
  });

  it('une los retos de equipo de los dos celulares', () => {
    const a = { ...emptyState(), dares: [{ day: '2026-12-15', done: true, at: 2 }] };
    expect(merge(emptyState(), a).dares.length).toBe(1);
    expect(ahead(a, emptyState())).toBeTrue();
  });

  it('une los mensajes en vivo y respeta cuando el otro los vio', () => {
    const ping = { id: 'a', from: 'mujer' as const, to: 'hombre' as const, kind: 'rosa', text: 'Rosa', sent: 1, at: 1 };
    const mine = { ...emptyState(), pings: [ping] }, his = { ...emptyState(), pings: [{ ...ping, seen: 5, at: 5 }] };
    expect(ahead(mine, emptyState())).toBeTrue();
    expect(merge(mine, his).pings[0].seen).toBe(5);
    expect(ahead(his, mine)).toBeTrue();
  });
  it('une premios y canjes de los dos celulares', () => {
    const a = { ...emptyState(), rewards: [{ id: 'r1', title: 'Pizza', cost: 40, at: 1 }] };
    const b = { ...emptyState(), spends: [{ id: 's1', p: 'mujer' as const, title: 'Helado', cost: 40, at: 2 }] };
    const both = merge(a, b);
    expect(both.rewards.length).toBe(1);
    expect(both.spends.length).toBe(1);
  });
  it('sabe cuándo falta guardar algo en la nube', () => {
    const cloud = { ...emptyState(), sessions: [log({ at: 2 })] };
    expect(ahead(emptyState(), cloud)).toBeFalse();
    expect(ahead(merge(emptyState(), cloud), cloud)).toBeFalse();
    expect(ahead({ ...emptyState(), sessions: [log({ done: false, at: 3 })] }, cloud)).toBeTrue();
    expect(ahead({ ...emptyState(), marks: [{ day: '2026-12-14', profile: 'mujer', exercise: 'Hip thrust', stars: 4, at: 1 }] }, cloud)).toBeTrue();
  });

  it('respeta la corrección más reciente de una misma serie', () => {
    const a = { ...emptyState(), sessions: [log({ done: false, at: 5 })] };
    const b = { ...emptyState(), sessions: [log({ at: 2 })] };
    const merged = merge(a, b).sessions;
    expect(merged.length).toBe(1);
    expect(merged[0].done).toBeFalse();
  });

  it('conserva historial, nombres y ejercicios propios de la versión anterior', () => {
    const state = migrate({
      plans: [], sessions: [log({ at: undefined })], names: { mujer: 'Ana', hombre: 'Leo' }, goals: { mujer: 'Fuerza & definición', hombre: 'Masa muscular' },
      exercises: { 'Rutina personalizada': [{ name: 'Remo en TRX' }] }, profileSetupDone: true
    });
    expect(state.sessions.length).toBe(1);
    expect(state.team.names).toEqual({ mujer: 'Ana', hombre: 'Leo' });
    expect(state.team.goals.hombre).toBe('Bajar de peso');
    expect(state.custom[0].name).toBe('Remo en TRX');
  });
});
