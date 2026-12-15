import { ChangeDetectionStrategy, Component, HostListener, OnDestroy, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { BANGS, cheerText, restLine, wakeLine } from '../core/cheers';
import { clock, kindText, num, takesTurns } from '../core/format';
import { GymStore } from '../core/gym-store';
import { Exercise, PROFILES, ProfileId, Rx, Station } from '../core/models';
import { CelebrationComponent, Finished } from '../ui/celebration.component';
import { CatComponent } from '../ui/cat.component';
import { ConfettiComponent } from '../ui/confetti.component';
import { ExerciseMediaComponent } from '../ui/exercise-media.component';
import { StretchComponent } from '../ui/stretch.component';
import { isStretch } from '../core/stretch';
import { play } from '../core/sound';
import { IconComponent } from '../ui/icon.component';

type Who = 'duo' | ProfileId;
type PanelState = 'active' | 'waiting' | 'done';
interface Draft { value: number; kg: number; }

/** Entrenamiento a pantalla completa: el color dominante dice de quién es el turno. */
@Component({
  selector: 'app-player', standalone: true, imports: [CelebrationComponent, CatComponent, ConfettiComponent, ExerciseMediaComponent, IconComponent, StretchComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './player.component.html', styleUrl: './player.component.scss'
})
export class PlayerComponent implements OnInit, OnDestroy {
  readonly store = inject(GymStore);
  readonly dayIndex = input.required<number>();
  readonly closed = output();
  readonly profiles = PROFILES;
  readonly clock = clock;
  readonly num = num;
  readonly kindText = kindText;

  readonly who = signal<Who>(this.store.me() ?? 'duo');
  /** Ejercicios recién terminados, en espera de su celebración. */
  readonly party = signal<Finished[]>([]);
  /** Palabra que salta al guardar una serie, y el combo de series seguidas de cada uno. */
  readonly bang = signal<Partial<Record<ProfileId, { word: string; combo: number; key: number }>>>({});
  /** Número de ocurrencia de descanso que se muestra; cambia con cada descanso o al tocarla. */
  readonly joke = signal<Partial<Record<ProfileId, number>>>({});
  readonly at = signal(0);
  readonly summary = signal(false);
  private readonly forced = signal<ProfileId | null>(null);
  private readonly drafts = signal<Record<string, Draft>>({});
  private readonly now = signal(Date.now());
  private readonly restUntil = signal<Partial<Record<ProfileId, number>>>({});
  private readonly work = signal<Partial<Record<ProfileId, { start: number; seconds: number }>>>({});
  private readonly startedAt = Date.now();
  private ticker?: ReturnType<typeof setInterval>;
  private lock?: { release(): Promise<void> };
  private audio?: AudioContext;

  readonly day = computed(() => this.store.days()[this.dayIndex()]);
  readonly stations = computed(() => {
    const who = this.who();
    return this.day().stations.filter(s => who === 'duo' || s[who]);
  });
  readonly station = computed<Station | undefined>(() => this.stations()[this.at()]);
  readonly people = computed(() => {
    const s = this.station(), who = this.who();
    return PROFILES.filter(p => s?.[p] && (who === 'duo' || who === p));
  });
  readonly turns = computed(() => this.people().length === 2 && takesTurns(this.station()!, this.store.exercise(this.station()!.mujer!.ex)));
  readonly turn = computed<ProfileId | null>(() => {
    if (!this.turns()) return null;
    const left = this.people().filter(p => this.nextSet(p) > 0), forced = this.forced();
    if (!left.length) return null;
    if (forced && left.includes(forced)) return forced;
    return left.reduce((a, b) => this.done(b) < this.done(a) ? b : a);
  });
  readonly stationDone = computed(() => this.people().every(p => this.nextSet(p) === 0));
  /** Estiramiento guiado: una sola guía para los que estén en la estación. */
  readonly stretch = computed(() => { const s = this.station(), rx = s?.mujer ?? s?.hombre; return rx && isStretch(rx.ex) && this.people().some(p => this.nextSet(p) > 0) ? rx.ex : null; });
  stretchDone(): void { for (const p of this.people()) if (this.nextSet(p)) this.finish(p); }
  readonly isLast = computed(() => this.at() >= this.stations().length - 1);

  ngOnInit(): void {
    document.documentElement.style.overflow = 'hidden';
    this.jumpToPending();
    this.ticker = setInterval(() => this.tick(), 250);
    void this.keepAwake();
  }
  ngOnDestroy(): void {
    document.documentElement.style.overflow = '';
    clearInterval(this.ticker);
    void this.lock?.release().catch(() => undefined);
    void this.audio?.close();
  }

  @HostListener('document:visibilitychange') onVisible(): void { if (document.visibilityState === 'visible') void this.keepAwake(); }
  @HostListener('document:keydown.escape') onEscape(): void { if (!this.store.detail() && !this.party().length) this.closed.emit(); }

  private async keepAwake(): Promise<void> {
    try { this.lock = await (navigator as any).wakeLock?.request('screen'); } catch { /* Sin permiso: la pantalla se apaga como siempre. */ }
  }

  // --- Estado de cada panel -------------------------------------------------
  rx(p: ProfileId): Rx { return this.station()![p]!; }
  ex(p: ProfileId): Exercise { return this.store.exercise(this.rx(p).ex); }
  done(p: ProfileId): number { return this.store.doneSets(p, this.rx(p), this.store.today()); }
  nextSet(p: ProfileId): number {
    const rx = this.rx(p);
    for (let i = 1; i <= rx.sets; i++) if (!this.store.log(p, rx, i, this.store.today())) return i;
    return 0;
  }
  state(p: ProfileId): PanelState {
    if (this.nextSet(p) === 0) return 'done';
    return this.turns() && this.turn() !== p ? 'waiting' : 'active';
  }
  sets(p: ProfileId): { set: number; done: boolean; current: boolean }[] {
    const rx = this.rx(p), next = this.nextSet(p);
    return Array.from({ length: rx.sets }, (_, i) => ({ set: i + 1, done: !!this.store.log(p, rx, i + 1, this.store.today()), current: next === i + 1 }));
  }
  restLeft(p: ProfileId): number { return Math.max(0, Math.ceil(((this.restUntil()[p] ?? 0) - this.now()) / 1000)); }
  workLeft(p: ProfileId): number | null {
    const w = this.work()[p];
    return w ? Math.max(0, Math.ceil(w.seconds - (this.now() - w.start) / 1000)) : null;
  }
  stationProgress(s: Station, p: ProfileId): number {
    const rx = s[p];
    return rx ? this.store.doneSets(p, rx, this.store.today()) / rx.sets * 100 : 0;
  }

  // --- Peso y repeticiones --------------------------------------------------
  private key(p: ProfileId): string { return `${this.station()!.id}|${p}`; }
  draft(p: ProfileId): Draft {
    const saved = this.drafts()[this.key(p)];
    if (saved) return saved;
    return this.store.planned(p, this.rx(p));
  }
  change(p: ProfileId, field: keyof Draft, value: number): void {
    const clean = Math.max(field === 'value' ? 1 : 0, Math.round((Number(value) || 0) * 100) / 100);
    const next = { ...this.draft(p), [field]: clean };
    this.drafts.update(d => ({ ...d, [this.key(p)]: next }));
  }
  valueStep(p: ProfileId): number { return this.ex(p).unit === 'seg' ? 5 : 1; }
  unitName(p: ProfileId): string { return { reps: 'Repeticiones', seg: 'Segundos', min: 'Minutos' }[this.ex(p).unit]; }
  previous(p: ProfileId): string {
    const s = this.store.suggest(p, this.rx(p)), ex = this.ex(p);
    if (!s.last) return '';
    if (s.raised) return `Sube ${num(s.raised)} kg: la última vez completó todo`;
    return `Última vez: ${s.last.kg ? num(s.last.kg) + ' kg × ' : ''}${num(s.last.value)} ${ex.unit}`;
  }

  // --- Acciones -------------------------------------------------------------
  complete(p: ProfileId, value = this.draft(p).value): void {
    const set = this.nextSet(p);
    if (!set) return;
    const { kg } = this.draft(p), rx = this.rx(p);
    if (!this.drafts()[this.key(p)]) this.change(p, 'kg', kg);
    this.work.update(w => ({ ...w, [p]: undefined }));
    this.store.saveSet(p, rx, set, value, kg);
    const combo = (this.bang()[p]?.combo ?? 0) + 1, key = Date.now();
    this.bang.update(b => ({ ...b, [p]: { word: BANGS[Math.floor(Math.random() * BANGS.length)], combo, key } }));
    this.joke.update(j => ({ ...j, [p]: (j[p] ?? Math.floor(Math.random() * 12)) + 1 }));
    play(combo % 3 === 0 ? 'boom' : 'pop');
    this.restUntil.update(r => ({ ...r, [p]: this.nextSet(p) ? Date.now() + rx.rest * 1000 : undefined }));
    this.now.set(Date.now());
    this.forced.set(null);
    navigator.vibrate?.(35);
    if (!this.nextSet(p)) this.celebrate({ p, rx, sets: [set] });
  }
  /** Cierra el ejercicio sin pasar por cada serie ni por el cronómetro. */
  finish(p: ProfileId): void {
    const { value, kg } = this.draft(p), rx = this.rx(p);
    this.work.update(w => ({ ...w, [p]: undefined }));
    this.restUntil.update(r => ({ ...r, [p]: undefined }));
    this.forced.set(null);
    this.celebrate({ p, rx, sets: this.store.finish(p, rx, value, kg) });
  }
  private celebrate(item: Finished): void {
    play('chime'); this.party.update(list => [...list, item]); }
  /** Al cerrar la celebración se pasa a la siguiente estación, si ya no falta nadie. */
  endParty(goOn: boolean): void {
    this.party.update(list => list.slice(1));
    if (goOn && !this.party().length && this.stationDone()) this.go(this.at() + 1);
  }
  nextLabel(p: ProfileId): string {
    if (this.party().length > 1) return 'Seguir';
    if (!this.stationDone()) return `Ahora ${this.store.name(p === 'mujer' ? 'hombre' : 'mujer')}`;
    const next = this.stations()[this.at() + 1], rx = next?.[p] ?? next?.mujer ?? next?.hombre;
    return rx ? `Seguir con ${this.store.exercise(rx.ex).name.toLowerCase()}` : 'Ver el resumen';
  }
  undo(p: ProfileId, set: number): void {
    const log = this.store.log(p, this.rx(p), set, this.store.today());
    if (!log) return;
    this.store.undoSet(log);
    this.restUntil.update(r => ({ ...r, [p]: undefined }));
    this.store.notify(`Serie ${set} de ${this.store.name(p)} borrada`);
  }
  startWork(p: ProfileId): void {
    this.audio ??= new AudioContext();
    const seconds = this.draft(p).value * (this.ex(p).unit === 'min' ? 60 : 1);
    this.now.set(Date.now());
    this.work.update(w => ({ ...w, [p]: { start: Date.now(), seconds } }));
  }
  /** Termina antes de tiempo y guarda solo lo que se hizo. */
  stopWork(p: ProfileId): void {
    const w = this.work()[p];
    if (!w) return;
    const spent = (Date.now() - w.start) / (this.ex(p).unit === 'min' ? 60_000 : 1000);
    this.complete(p, Math.max(1, Math.round(spent)));
  }
  cancelWork(p: ProfileId): void { this.work.update(w => ({ ...w, [p]: undefined })); }
  skipRest(p: ProfileId): void { this.restUntil.update(r => ({ ...r, [p]: undefined })); }
  moreRest(p: ProfileId): void { this.restUntil.update(r => ({ ...r, [p]: (r[p] ?? Date.now()) + 30_000 })); }
  restText(p: ProfileId): string { return this.restLeft(p) <= 5 ? wakeLine(this.joke()[p] ?? 0) : restLine(this.store.voice(p), this.joke()[p] ?? 0); }
  nextJoke(p: ProfileId): void { this.joke.update(j => ({ ...j, [p]: (j[p] ?? 0) + 1 })); }
  takeTurn(p: ProfileId): void { if (this.state(p) === 'waiting') this.forced.set(p); }

  go(index: number): void {
    if (index >= this.stations().length) { this.summary.set(true); return; }
    this.at.set(Math.max(0, index));
    this.forced.set(null); this.restUntil.set({}); this.work.set({});
  }
  setWho(who: Who): void {
    this.who.set(who);
    this.forced.set(null); this.work.set({}); this.restUntil.set({});
    this.jumpToPending();
  }
  private jumpToPending(): void {
    const who = this.who(), list = who === 'duo' ? PROFILES : [who];
    const i = this.stations().findIndex(s => list.some(p => s[p] && this.stationProgress(s, p) < 100));
    this.at.set(Math.max(0, i));
  }

  private tick(): void {
    const before = this.now(), now = Date.now();
    const rests = this.restUntil(), work = this.work();
    if (!PROFILES.some(p => rests[p] || work[p])) return;
    this.now.set(now);
    for (const p of PROFILES) {
      const r = rests[p], w = work[p];
      if (r && before < r && now >= r) this.signal(660);
      if (r && before < r - 5000 && now >= r - 5000) play('meow');
      if (w && now >= w.start + w.seconds * 1000) { this.signal(880); this.complete(p); }
    }
  }
  private signal(frequency: number): void {
    navigator.vibrate?.([120, 60, 120]);
    try {
      const ctx = this.audio ??= new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + .5);
    } catch { /* Sin audio disponible. */ }
  }

  // --- Cierre ---------------------------------------------------------------
  readonly minutes = computed(() => this.summary() ? Math.max(1, Math.round((Date.now() - this.startedAt) / 60_000)) : 0);
  readonly team = computed<readonly ProfileId[]>(() => { const who = this.who(); return who === 'duo' ? PROFILES : [who]; });
  readonly heading = computed(() => { const who = this.who(); return who === 'duo' ? 'Hecho, equipo' : `¡Bien hecho, ${this.store.name(who)}!`; });
  farewell(p: ProfileId): string {
    const steps = this.store.steps(p, this.day(), this.store.today()), done = steps.filter(Boolean).length;
    return cheerText({ v: this.store.voice(p), seed: this.store.today().getDate(), final: done === steps.length, muscle: '', unit: 'reps', warm: false, done, total: steps.length });
  }
  totals(p: ProfileId): { sets: number; kilos: number; cardio: number; percent: number; stars: number } {
    let sets = 0, kilos = 0, cardio = 0;
    const marks = this.day().stations.map(s => s[p] ? this.store.stars(p, s[p]!, this.store.today()) : 0).filter(Boolean);
    const stars = marks.length ? Math.round(marks.reduce((a, b) => a + b) / marks.length * 10) / 10 : 0;
    for (const s of this.day().stations) {
      const rx = s[p];
      if (!rx) continue;
      const unit = this.store.exercise(rx.ex).unit;
      for (let i = 1; i <= rx.sets; i++) {
        const log = this.store.log(p, rx, i, this.store.today());
        if (!log) continue;
        sets++;
        if (unit === 'reps') kilos += log.reps * log.weight;
        if (unit === 'min' && !isStretch(rx.ex)) cardio += log.reps;
      }
    }
    return { sets, kilos, cardio, stars, percent: this.store.progress(p, this.day(), this.store.today()) };
  }
}
