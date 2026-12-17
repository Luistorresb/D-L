import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { isShared, rxText } from '../core/format';
import { GymStore } from '../core/gym-store';
import { MUSCLES } from '../core/library';
import { PROFILES, ProfileId, Rx } from '../core/models';
import { WEEKDAYS } from '../core/plan';
import { ExerciseMediaComponent } from '../ui/exercise-media.component';
import { IconComponent } from '../ui/icon.component';

type Field = 'sets' | 'min' | 'max' | 'kg' | 'rest';

@Component({
  selector: 'app-week', standalone: true, imports: [ExerciseMediaComponent, IconComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './week.component.html', styleUrl: './week.component.scss'
})
export class WeekComponent {
  readonly store = inject(GymStore);
  readonly profiles = PROFILES;
  readonly weekdays = WEEKDAYS;
  readonly isShared = isShared;
  readonly index = signal(this.store.todayIndex());
  readonly day = computed(() => this.store.days()[this.index()]);
  /** Estación abierta para editar. */
  readonly editing = signal<string | null>(null);
  readonly groups = computed(() => MUSCLES.map(m => ({ name: m, items: this.store.library().filter(e => e.muscle === m) })));

  pick(i: number): void { this.index.set(i); this.editing.set(null); }
  text(rx: Rx): string { return rxText(rx, this.store.exercise(rx.ex)); }
  muscles(i: number): string[] {
    return [...new Set(this.store.days()[i].stations.filter(s => !s.kind).flatMap(s => PROFILES.flatMap(p => s[p] ? [this.store.exercise(s[p]!.ex).muscle] : [])))].slice(0, 3);
  }
  fields(rx: Rx): { key: Field; label: string; step: number }[] {
    const ex = this.store.exercise(rx.ex), unit = { reps: 'Reps', seg: 'Segundos', min: 'Minutos' }[ex.unit];
    const step = ex.unit === 'seg' ? 5 : 1;
    return [
      { key: 'sets', label: 'Series', step: 1 }, { key: 'min', label: `${unit}, mínimo`, step }, { key: 'max', label: `${unit}, máximo`, step },
      ...(ex.step ? [{ key: 'kg' as const, label: 'Kilos para empezar', step: ex.step }] : []), { key: 'rest', label: 'Descanso (s)', step: 5 }
    ];
  }

  set(i: number, p: ProfileId, field: Field, raw: string | number): void {
    this.store.updateDays(days => {
      const rx = days[this.index()].stations[i][p]!;
      const floor = field === 'kg' || field === 'rest' ? 0 : 1, cap = field === 'sets' ? 10 : 600;
      rx[field] = Math.min(cap, Math.max(floor, Number(raw) || 0));
      if (field !== 'kg') rx[field] = Math.round(rx[field]);
      if (field === 'min' && rx.max < rx.min) rx.max = rx.min;
      if (field === 'max' && rx.min > rx.max) rx.min = rx.max;
    });
  }
  /** Cambia el ejercicio de una persona, o la saca de la estación si elige "No participa". */
  change(i: number, p: ProfileId, id: string): void {
    this.store.updateDays(days => {
      const station = days[this.index()].stations[i];
      if (id) station[p] = this.rxFor(id, station[p]);
      else if (station[p === 'mujer' ? 'hombre' : 'mujer']) delete station[p];
    });
  }
  private rxFor(id: string, base?: Rx): Rx {
    const next = this.store.exercise(id), same = base && this.store.exercise(base.ex).unit === next.unit;
    if (same) return { ...base, ex: id, kg: 0 };
    if (next.unit === 'min') return { ex: id, sets: 1, min: 12, max: 12, kg: 0, rest: 60 };
    return next.unit === 'seg' ? { ex: id, sets: 3, min: 30, max: 40, kg: 0, rest: 40 } : { ex: id, sets: 3, min: 10, max: 12, kg: 0, rest: 60 };
  }
  move(i: number, by: number): void {
    this.store.updateDays(days => { const list = days[this.index()].stations; [list[i], list[i + by]] = [list[i + by], list[i]]; });
  }
  remove(i: number): void {
    this.store.updateDays(days => days[this.index()].stations.splice(i, 1));
    this.editing.set(null);
  }
  add(select: HTMLSelectElement): void {
    const ex = select.value;
    if (!ex) return;
    const id = `e${Date.now()}`;
    this.store.updateDays(days => {
      const day = days[this.index()];
      if (!day.stations.length && day.title === 'Descanso') { day.title = 'Sesión extra'; day.focus = { mujer: 'Sesión extra', hombre: 'Sesión extra' }; }
      day.stations.push({ id, mujer: this.rxFor(ex), hombre: this.rxFor(ex) });
    });
    select.value = '';
    this.editing.set(id);
  }
  swap(select: HTMLSelectElement): void {
    const other = Number(select.value), from = this.index();
    if (select.value === '' || other === from) return;
    select.value = '';
    // Mover el descanso es elegir otro día de descanso: las sesiones se reacomodan en orden.
    const rest = this.store.restDay();
    if (from === rest || other === rest) { this.store.setRest(from === rest ? other : from); this.pick(other); return; }
    this.store.updateDays(days => { [days[from], days[other]] = [days[other], days[from]]; });
    select.value = '';
    this.store.notify(`${WEEKDAYS[from]} y ${WEEKDAYS[other].toLowerCase()} intercambiados`);
    this.pick(other);
  }
}
