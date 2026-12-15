import { Injectable, computed, inject, signal } from '@angular/core';
import { Voice, newsText } from './cheers';
import { customExercise } from './custom';
import { LIBRARY } from './library';
import { AppState, BodyLog, Day, Exercise, PROFILES, ProfileId, Rx, SetLog, Team } from './models';
import { defaultPlan } from './plan';
import { ahead, dayKey, emptyState, markKey, merge, migrate, setKey } from './state';
import { tripInfo } from './trip';
import { SupabaseService } from './supabase.service';

const LEGACY_KEY = 'gymduo-v1';
const POLL_MS = 6000;
const OWNER_KEY = 'gymdl-registered-email';

/** Quién usa este celular: una persona o los dos juntos. */
export type Me = ProfileId | 'duo';

export interface Suggestion { kg: number; raised: number; last?: { kg: number; value: number }; }

@Injectable({ providedIn: 'root' })
export class GymStore {
  private readonly supabase = inject(SupabaseService);
  private readonly state = signal<AppState>(emptyState());
  private userId: string | null = null;
  private syncTimer?: ReturnType<typeof setTimeout>;
  private syncing = false;
  private pending = false;
  /** Versión de la nube que ya está en pantalla. */
  private seen: string | null = null;

  readonly ready = signal(false);
  readonly loggedIn = signal(false);
  readonly me = signal<Me | null>(null);
  /** Lo último que terminó la otra persona en su celular. */
  readonly news = signal<{ p: ProfileId; text: string } | null>(null);
  readonly toast = signal('');
  readonly offline = signal(false);
  readonly today = signal(new Date());
  /** Ejercicio abierto en la ficha con la demostración. */
  readonly detail = signal<Exercise | null>(null);

  readonly days = computed(() => this.state().days);
  readonly team = computed(() => this.state().team);
  readonly body = computed(() => this.state().body);
  readonly trip = computed(() => this.state().trip);
  readonly tripInfo = computed(() => tripInfo(this.trip().date, dayKey(this.today())));
  readonly library = computed(() => [...this.state().custom, ...LIBRARY]);
  readonly sessions = computed(() => this.state().sessions.filter(s => s.done));
  readonly todayIndex = computed(() => (this.today().getDay() + 6) % 7);
  readonly needsSetup = computed(() => this.loggedIn() && !(this.team().names.mujer && this.team().names.hombre));

  private readonly byId = computed(() => new Map(this.library().map(e => [e.id, e])));
  private readonly byName = computed(() => new Map(this.library().map(e => [e.name, e])));
  private readonly doneKeys = computed(() => new Map(this.sessions().map(s => [setKey(s), s])));
  private readonly markMap = computed(() => new Map(this.state().marks.map(m => [markKey(m), m.stars])));
  private readonly activeDays = computed(() => new Set(this.sessions().map(s => `${dayKey(s.date)}|${s.profile}`)));

  constructor() {
    setInterval(() => this.refreshToday(), 20_000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.refreshToday();
      void this.sync();
    });
    window.addEventListener('online', () => void this.sync());
    setInterval(() => void this.poll(), POLL_MS);
    void this.restore();
  }

  private refreshToday(): void { if (dayKey(new Date()) !== dayKey(this.today())) this.today.set(new Date()); }

  // --- Consultas -----------------------------------------------------------
  name(p: ProfileId): string { return this.team().names[p] || (p === 'mujer' ? 'Ella' : 'Él'); }
  voice(p: ProfileId): Voice { return { p, name: this.name(p), other: this.name(p === 'mujer' ? 'hombre' : 'mujer') }; }
  exercise(id: string): Exercise { return this.byId().get(id) ?? { ...customExercise(id), id }; }
  exerciseByName(name: string): Exercise | undefined { return this.byName().get(name); }

  dateOf(dayIndex: number): Date {
    const d = new Date(this.today());
    d.setDate(d.getDate() + dayIndex - this.todayIndex());
    return d;
  }
  log(p: ProfileId, rx: Rx, set: number, date: Date): SetLog | undefined {
    return this.doneKeys().get(`${dayKey(date)}|${p}|${this.exercise(rx.ex).name}|${set}`);
  }
  doneSets(p: ProfileId, rx: Rx | undefined, date: Date): number {
    let n = 0;
    for (let i = 1; i <= (rx?.sets ?? 0); i++) if (this.log(p, rx!, i, date)) n++;
    return n;
  }
  progress(p: ProfileId, day: Day, date: Date): number {
    let done = 0, total = 0;
    for (const s of day.stations) { const rx = s[p]; if (rx) { total += rx.sets; done += this.doneSets(p, rx, date); } }
    return total ? Math.round(done / total * 100) : 0;
  }
  /** Un valor por ejercicio de esa persona: terminado o no. */
  steps(p: ProfileId, day: Day, date: Date): boolean[] {
    return day.stations.flatMap(s => { const rx = s[p]; return rx ? [this.doneSets(p, rx, date) === rx.sets] : []; });
  }
  /** Qué tan cerca están hoy los dos flotadores: lo que llevan hecho entre ambos, de 0 a 1. */
  readonly closeness = computed(() => {
    const day = this.days()[this.todayIndex()], all = PROFILES.flatMap(p => this.steps(p, day, this.today()));
    return all.length ? all.filter(Boolean).length / all.length : 1;
  });
  stars(p: ProfileId, rx: Rx, date: Date): number {
    return this.markMap().get(markKey({ day: dayKey(date), profile: p, exercise: this.exercise(rx.ex).name })) ?? 0;
  }
  trained(p: ProfileId, date: Date): boolean { return this.activeDays().has(`${dayKey(date)}|${p}`); }

  /** Peso para hoy según lo que esa persona hizo la última vez. */
  suggest(p: ProfileId, rx: Rx): Suggestion {
    const ex = this.exercise(rx.ex), today = dayKey(this.today());
    const past = this.sessions().filter(s => s.profile === p && s.exercise === ex.name && dayKey(s.date) < today);
    const lastDay = past.map(s => dayKey(s.date)).sort().pop();
    if (!lastDay) return { kg: rx.kg, raised: 0 };
    const sets = past.filter(s => dayKey(s.date) === lastDay);
    const last = { kg: Math.max(...sets.map(s => s.weight)), value: Math.max(...sets.map(s => s.reps)) };
    const allTop = ex.unit === 'reps' && sets.length >= rx.sets && sets.every(s => s.reps >= rx.max && s.weight === last.kg);
    const raised = allTop ? ex.step : 0;
    return { kg: last.kg + raised, raised, last };
  }

  /** Repeticiones y peso con los que arranca la siguiente serie de hoy. */
  planned(p: ProfileId, rx: Rx): { value: number; kg: number } {
    for (let i = rx.sets; i >= 1; i--) {
      const log = this.log(p, rx, i, this.today());
      if (log) return { value: log.reps, kg: log.weight };
    }
    const s = this.suggest(p, rx);
    const value = s.last && !s.raised && this.exercise(rx.ex).unit === 'reps' ? Math.min(rx.max, Math.max(rx.min, s.last.value)) : rx.min;
    return { value, kg: s.kg };
  }

  /** Días con entrenamiento seguidos, sin contar los descansos planeados. */
  readonly streak = computed(() => {
    const active = this.activeDays();
    if (!active.size) return 0;
    const first = [...active].sort()[0].slice(0, 10);
    let streak = 0;
    for (let i = 0; i < 1000; i++) {
      const d = new Date(this.today());
      d.setDate(d.getDate() - i);
      if (dayKey(d) < first) break;
      if (PROFILES.some(p => active.has(`${dayKey(d)}|${p}`))) streak++;
      else if (i > 0 && this.days()[(d.getDay() + 6) % 7].stations.length) break;
    }
    return streak;
  });

  // --- Cambios -------------------------------------------------------------
  saveSet(p: ProfileId, rx: Rx, set: number, reps: number, weight: number): void {
    this.refreshToday();
    this.putLog({ date: new Date().toISOString(), profile: p, exercise: this.exercise(rx.ex).name, set, reps, weight, done: true, at: Date.now() });
  }
  /** Da por hecho lo que falte del ejercicio y devuelve las series que anotó. */
  finish(p: ProfileId, rx: Rx, value: number, weight: number): number[] {
    const left = Array.from({ length: rx.sets }, (_, i) => i + 1).filter(set => !this.log(p, rx, set, this.today()));
    for (const set of left) this.saveSet(p, rx, set, value, weight);
    return left;
  }
  undoSets(p: ProfileId, rx: Rx, sets: number[]): void {
    for (const set of sets) {
      const log = this.log(p, rx, set, this.today());
      if (log) this.undoSet(log);
    }
    if (this.stars(p, rx, this.today())) this.rate(p, rx, 0);
  }
  rate(p: ProfileId, rx: Rx, stars: number): void {
    const mark = { day: dayKey(this.today()), profile: p, exercise: this.exercise(rx.ex).name, stars, at: Date.now() };
    this.patch(s => ({ marks: [mark, ...s.marks.filter(m => markKey(m) !== markKey(mark))] }));
  }
  /** Se recuerda en este celular hasta que lo cambien o cierren sesión. */
  setMe(me: Me | null): void {
    this.me.set(me);
    try {
      if (me) localStorage.setItem(`dl-soy-${this.userId}`, me);
      else localStorage.removeItem(`dl-soy-${this.userId}`);
    } catch { /* Se vuelve a preguntar la próxima vez. */ }
  }
  undoSet(log: SetLog): void { this.putLog({ ...log, done: false, at: Date.now() }); }
  private putLog(log: SetLog): void {
    const key = setKey(log);
    this.patch(s => ({ sessions: [log, ...s.sessions.filter(x => setKey(x) !== key)] }));
  }
  updateDays(fn: (days: Day[]) => void): void {
    this.patch(s => { const days = structuredClone(s.days); fn(days); return { days, daysAt: Date.now() }; });
  }
  restorePlan(): void { this.patch(s => ({ days: defaultPlan(s.legacy), daysAt: Date.now() })); this.notify('Rutinas originales restauradas'); }
  dareDone(day: string): boolean { return !!this.state().dares.find(d => d.day === day)?.done; }
  saveDare(day: string, done: boolean): void {
    this.patch(s => ({ dares: [{ day, done, at: Date.now() }, ...s.dares.filter(d => d.day !== day)] }));
  }
  saveTrip(date: string): void { this.patch(() => ({ trip: { date }, tripAt: Date.now() })); }
  saveTeam(team: Team): void { this.patch(() => ({ team, teamAt: Date.now() })); }
  saveBody(entry: Omit<BodyLog, 'at'>): void {
    const same = (b: BodyLog) => b.day === entry.day && b.profile === entry.profile;
    this.patch(s => ({
      body: [...s.body.filter(b => !same(b)), { ...s.body.find(same), ...entry, at: Date.now() }].sort((a, b) => a.day.localeCompare(b.day))
    }));
  }
  addExercise(name: string, muscle: string): boolean {
    if (this.exerciseByName(name)) return false;
    this.patch(s => ({ custom: [customExercise(name, muscle), ...s.custom], customAt: Date.now() }));
    return true;
  }
  removeExercise(id: string): void {
    this.patch(s => ({
      custom: s.custom.filter(e => e.id !== id), customAt: Date.now(),
      days: s.days.map(d => ({
        ...d, stations: d.stations
          .map(x => ({ ...x, mujer: x.mujer?.ex === id ? undefined : x.mujer, hombre: x.hombre?.ex === id ? undefined : x.hombre }))
          .filter(x => x.mujer || x.hombre)
      })),
      daysAt: Date.now()
    }));
  }
  notify(message: string): void {
    this.toast.set(message);
    setTimeout(() => { if (this.toast() === message) this.toast.set(''); }, 2800);
  }

  private patch(fn: (s: AppState) => Partial<AppState>): void {
    this.state.update(s => ({ ...s, ...fn(s) }));
    this.saveLocal();
    clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => void this.sync(), 700);
  }

  // --- Cuenta y sincronización ----------------------------------------------
  private saveLocal(): void {
    try { localStorage.setItem(`dl-v2-${this.userId}`, JSON.stringify(this.state())); } catch { /* La nube sigue siendo la copia principal. */ }
  }

  private async restore(): Promise<void> {
    try { const user = await this.supabase.currentUser(); if (user) await this.activate(user.id, user.email ?? ''); }
    catch { this.notify('No se pudo comprobar la sesión. Inicia sesión de nuevo.'); }
    finally { this.ready.set(true); }
  }

  async activate(userId: string, email: string): Promise<void> {
    this.userId = userId;
    this.state.set(this.readLocal(email));
    const me = localStorage.getItem(`dl-soy-${userId}`);
    this.me.set(me === 'mujer' || me === 'hombre' || me === 'duo' ? me : null);
    const loaded = await this.sync();
    if (loaded) localStorage.removeItem(LEGACY_KEY);
    if (email) localStorage.setItem(OWNER_KEY, email);
    this.loggedIn.set(true);
  }

  /** Cada cuenta tiene su copia. Los datos de la versión anterior solo se heredan si eran de este mismo correo. */
  private readLocal(email: string): AppState {
    try {
      const own = localStorage.getItem(`dl-v2-${this.userId}`);
      if (own) return migrate(JSON.parse(own));
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy && email && localStorage.getItem(OWNER_KEY) === email) return migrate(JSON.parse(legacy));
    } catch { /* Copia local dañada: se usa la de la nube. */ }
    return emptyState();
  }

  /** Lee la nube, une y guarda solo si este celular tiene algo nuevo. Así ninguno pisa al otro. */
  async sync(): Promise<boolean> {
    const user = this.userId;
    if (!user) return false;
    if (this.syncing) { this.pending = true; return false; }
    this.syncing = true;
    try {
      const row = await this.supabase.loadState(user);
      if (this.userId !== user) return false;
      const remote = row && migrate(row.payload);
      const before = this.mateSteps();
      if (remote) this.state.set(merge(this.state(), remote));
      this.announce(before);
      this.saveLocal();
      const old = (row?.payload as { version?: number } | undefined)?.version !== 2;
      this.seen = row?.stamp ?? null;
      if (!remote || old || ahead(this.state(), remote)) {
        this.seen = await this.supabase.saveState(user, this.state(), this.seen);
        // El otro celular guardó justo antes: se vuelve a leer y unir.
        if (!this.seen) this.pending = true;
      }
      this.offline.set(false);
      return true;
    } catch {
      if (!this.offline()) this.notify('Sin conexión. Se guarda en la nube apenas vuelva la señal.');
      this.offline.set(true);
      return false;
    } finally {
      this.syncing = false;
      if (this.pending) { this.pending = false; void this.sync(); }
    }
  }

  /** Ejercicios de hoy de la otra persona, si este celular es de uno solo. */
  private mateSteps(): { p: ProfileId; done: boolean[] } | null {
    const me = this.me();
    if (me !== 'mujer' && me !== 'hombre') return null;
    const p: ProfileId = me === 'mujer' ? 'hombre' : 'mujer';
    return { p, done: this.steps(p, this.days()[this.todayIndex()], this.today()) };
  }
  private announce(before: { p: ProfileId; done: boolean[] } | null): void {
    const after = this.mateSteps();
    if (!before || !after || before.p !== after.p || before.done.length !== after.done.length) return;
    const i = after.done.findIndex((d, k) => d && !before.done[k]);
    if (i < 0) return;
    const rx = this.days()[this.todayIndex()].stations.flatMap(s => s[after.p] ? [s[after.p]!] : [])[i];
    const me: ProfileId = after.p === 'mujer' ? 'hombre' : 'mujer';
    this.news.set({ p: after.p, text: newsText(this.voice(me), this.exercise(rx.ex).name, Date.now() >> 10) });
  }

  /** Con la app abierta, trae a los pocos segundos lo que marcó la otra persona. */
  private async poll(): Promise<void> {
    const user = this.userId;
    if (!user || !this.loggedIn() || this.syncing || document.visibilityState !== 'visible') return;
    if (this.offline()) { await this.sync(); return; }
    try { if (await this.supabase.stateStamp(user) !== this.seen) await this.sync(); }
    catch { await this.sync(); }
  }

  async logout(): Promise<void> {
    clearTimeout(this.syncTimer);
    await this.sync();
    try { await this.supabase.signOut(); } catch { this.notify('No se pudo cerrar la sesión en la nube.'); }
    this.setMe(null);
    this.userId = null;
    this.loggedIn.set(false);
    this.state.set(emptyState());
  }
}
