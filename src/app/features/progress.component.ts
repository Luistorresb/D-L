import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { num } from '../core/format';
import { GymStore } from '../core/gym-store';
import { BodyMetric, PROFILES, ProfileId, SetLog } from '../core/models';
import { dayKey } from '../core/state';
import { IconComponent } from '../ui/icon.component';

interface Point { day: string; value: number; x: number; y: number; }
const WEEKS = 8;

@Component({
  selector: 'app-progress', standalone: true, imports: [IconComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './progress.component.html', styleUrl: './progress.component.scss'
})
export class ProgressComponent {
  readonly store = inject(GymStore);
  readonly train = output();
  readonly profiles = PROFILES;
  readonly num = num;
  readonly who = signal<ProfileId>(this.store.me() === 'hombre' ? 'hombre' : 'mujer');
  readonly metric = signal<BodyMetric>('kg');
  readonly hover = signal<Point | null>(null);
  readonly shown = signal(6);
  readonly metrics: { id: BodyMetric; label: string; unit: string }[] = [
    { id: 'kg', label: 'Peso', unit: 'kg' }, { id: 'waist', label: 'Cintura', unit: 'cm' }, { id: 'hip', label: 'Cadera', unit: 'cm' }
  ];
  readonly current = computed(() => this.metrics.find(m => m.id === this.metric())!);

  // --- Constancia -----------------------------------------------------------
  readonly weeks = computed(() => Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const date = new Date(this.store.dateOf(d));
    date.setDate(date.getDate() - (WEEKS - 1 - w) * 7);
    const mujer = this.store.trained('mujer', date), hombre = this.store.trained('hombre', date);
    const who = mujer && hombre ? 'entrenaron los dos' : mujer ? `entrenó ${this.store.name('mujer')}` : hombre ? `entrenó ${this.store.name('hombre')}` : 'sin registro';
    return { key: dayKey(date), mujer, hombre, future: date > this.store.today(), label: `${this.long(date)}: ${who}` };
  })));
  readonly together = computed(() => this.weeks().flat().filter(d => d.mujer && d.hombre).length);

  // --- Esta semana ----------------------------------------------------------
  private readonly weekLogs = computed(() => {
    const from = dayKey(this.store.dateOf(0)), to = dayKey(this.store.dateOf(6));
    return this.store.sessions().filter(s => s.profile === this.who() && dayKey(s.date) >= from && dayKey(s.date) <= to);
  });
  readonly totals = computed(() => {
    let kilos = 0, cardio = 0;
    for (const s of this.weekLogs()) {
      const unit = this.store.exerciseByName(s.exercise)?.unit ?? 'reps';
      if (unit === 'reps') kilos += s.reps * s.weight;
      if (unit === 'min') cardio += s.reps;
    }
    return { sets: this.weekLogs().length, kilos, cardio };
  });
  readonly muscles = computed(() => {
    const map = new Map<string, { done: number; plan: number }>();
    const add = (muscle: string, key: 'done' | 'plan', n: number) => {
      const row = map.get(muscle) ?? { done: 0, plan: 0 };
      row[key] += n;
      map.set(muscle, row);
    };
    for (const day of this.store.days()) for (const s of day.stations) { const rx = s[this.who()]; if (rx) add(this.store.exercise(rx.ex).muscle, 'plan', rx.sets); }
    for (const s of this.weekLogs()) add(this.store.exerciseByName(s.exercise)?.muscle ?? 'Otros', 'done', 1);
    const rows = [...map].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.plan - a.plan);
    const max = Math.max(1, ...rows.map(r => Math.max(r.plan, r.done)));
    return rows.map(r => ({ ...r, planWidth: r.plan / max * 100, doneWidth: r.done / max * 100 }));
  });

  // --- Medidas --------------------------------------------------------------
  readonly entries = computed(() => this.store.body().filter(b => b.profile === this.who() && b[this.metric()] != null));
  readonly chart = computed(() => {
    const rows = this.entries().map(b => ({ day: b.day, value: b[this.metric()]! }));
    if (!rows.length) return null;
    const values = rows.map(r => r.value);
    const step = Math.max(1, Math.ceil((Math.max(...values) - Math.min(...values)) / 3));
    const low = Math.floor(Math.min(...values) / step) * step - (Math.max(...values) === Math.min(...values) ? step : 0);
    let high = low + step;
    while (high < Math.max(...values)) high += step;
    const t = (d: string) => new Date(`${d}T12:00`).getTime();
    const first = t(rows[0].day), span = t(rows[rows.length - 1].day) - first;
    const points: Point[] = rows.map(r => ({ ...r, x: span ? (t(r.day) - first) / span * 100 : 50, y: 100 - (r.value - low) / (high - low) * 100 }));
    const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => ({ value: low + i * step, y: 100 - i * step / (high - low) * 100 }));
    return { points, ticks, path: 'M' + points.map(p => `${p.x} ${p.y}`).join('L'), last: points[points.length - 1], delta: values[values.length - 1] - values[0] };
  });
  signed(n: number): string { return `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`; }
  move(event: PointerEvent): void {
    const chart = this.chart();
    if (!chart) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect(), x = (event.clientX - box.left) / box.width * 100;
    this.hover.set(chart.points.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  }
  save(input: HTMLInputElement): void {
    const value = Number(input.value.replace(',', '.'));
    if (!(value >= 20 && value <= 300)) { this.store.notify('Escribe un número entre 20 y 300'); return; }
    this.store.saveBody({ day: dayKey(new Date()), profile: this.who(), [this.metric()]: value });
    input.value = '';
    this.store.notify(`${this.current().label} de hoy guardado`);
  }

  // --- Marcas e historial ----------------------------------------------------
  readonly records = computed(() => {
    const best = new Map<string, { name: string; first: SetLog; top: SetLog }>();
    for (const s of [...this.store.sessions()].reverse()) {
      if (s.profile !== this.who() || !s.weight || (this.store.exerciseByName(s.exercise)?.unit ?? 'reps') !== 'reps') continue;
      const row = best.get(s.exercise);
      if (!row) best.set(s.exercise, { name: s.exercise, first: s, top: s });
      else if (s.weight > row.top.weight) row.top = s;
    }
    return [...best.values()].map(r => ({ name: r.name, kg: r.top.weight, reps: r.top.reps, gain: r.top.weight - r.first.weight }))
      .sort((a, b) => b.gain - a.gain || b.kg - a.kg).slice(0, 6);
  });
  readonly history = computed(() => {
    const days = new Map<string, Map<string, SetLog[]>>();
    for (const s of this.store.sessions()) {
      if (s.profile !== this.who()) continue;
      const key = dayKey(s.date), day = days.get(key) ?? new Map<string, SetLog[]>();
      day.set(s.exercise, [...(day.get(s.exercise) ?? []), s]);
      days.set(key, day);
    }
    return [...days].sort((a, b) => b[0].localeCompare(a[0])).map(([key, map]) => ({
      key, label: this.long(new Date(`${key}T12:00`)), sets: [...map.values()].reduce((n, l) => n + l.length, 0),
      rows: [...map].map(([name, logs]) => ({ name, detail: this.detail(name, logs.sort((a, b) => a.set - b.set)) }))
    }));
  });
  private detail(name: string, logs: SetLog[]): string {
    const unit = this.store.exerciseByName(name)?.unit ?? 'reps';
    return logs.map(l => unit === 'reps' ? (l.weight ? `${num(l.weight)} kg × ${l.reps}` : `${l.reps}`) : `${l.reps} ${unit}`).join(', ');
  }
  long(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(`${date}T12:00`) : date;
    return new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(d).replace(/^./, c => c.toUpperCase());
  }
  short(day: string): string { return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(new Date(`${day}T12:00`)); }
  choose(p: ProfileId): void { this.who.set(p); this.hover.set(null); this.shown.set(6); }
}
