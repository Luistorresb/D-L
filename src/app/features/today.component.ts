import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { isShared, rxText } from '../core/format';
import { GymStore } from '../core/gym-store';
import { Exercise, PROFILES, ProfileId, Rx } from '../core/models';
import { WEEKDAYS } from '../core/plan';
import { ExerciseMediaComponent } from '../ui/exercise-media.component';
import { IconComponent } from '../ui/icon.component';

@Component({
  selector: 'app-today', standalone: true, imports: [ExerciseMediaComponent, IconComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './today.component.html', styleUrl: './today.component.scss'
})
export class TodayComponent {
  readonly store = inject(GymStore);
  readonly train = output<number>();
  readonly edit = output();
  readonly progress = output();
  readonly profiles = PROFILES;
  readonly weekdays = WEEKDAYS;
  readonly isShared = isShared;

  readonly picked = signal<number | null>(null);
  readonly index = computed(() => this.picked() ?? this.store.todayIndex());
  readonly day = computed(() => this.store.days()[this.index()]);
  readonly date = computed(() => this.store.dateOf(this.index()));
  readonly isToday = computed(() => this.index() === this.store.todayIndex());
  readonly shared = computed(() => this.day().stations.filter(isShared).length);
  /** Mitad abierta del panel doble. */
  readonly open = signal<ProfileId | null>(null);
  readonly focus = signal<Record<ProfileId, number>>({ mujer: 0, hombre: 0 });

  readonly started = computed(() => PROFILES.some(p => this.store.progress(p, this.day(), this.date()) > 0));
  readonly finished = computed(() => PROFILES.every(p => this.store.progress(p, this.day(), this.date()) === 100));
  readonly next = computed(() => {
    for (let i = 1; i <= 7; i++) {
      const at = (this.index() + i) % 7;
      if (this.store.days()[at].stations.length) return at;
    }
    return null;
  });

  pick(i: number): void { this.picked.set(i); this.open.set(null); this.focus.set({ mujer: 0, hombre: 0 }); }
  toggle(p: ProfileId): void { this.open.update(o => o === p ? null : p); }
  show(p: ProfileId, i: number): void { this.focus.update(f => ({ ...f, [p]: i })); }

  list(p: ProfileId): { ex: Exercise; rx: Rx; done: number }[] {
    return this.day().stations.flatMap(s => {
      const rx = s[p];
      return rx ? [{ ex: this.store.exercise(rx.ex), rx, done: this.store.doneSets(p, rx, this.date()) }] : [];
    });
  }
  hero(p: ProfileId): Exercise | undefined {
    const list = this.list(p);
    // Él arranca mostrando otro ejercicio, para que las dos mitades no se vean iguales.
    const start = p === 'hombre' ? list.findIndex((item, i) => item.ex.id !== this.list('mujer')[i]?.ex.id) : 0;
    const at = this.focus()[p] || (this.open() === p ? 0 : Math.max(0, start));
    return (list[at] ?? list[0])?.ex;
  }
  text(p: ProfileId, rx: Rx): string { return rxText(rx, this.store.exercise(rx.ex), this.store.suggest(p, rx).kg); }
  raised(p: ProfileId, rx: Rx): number { return this.store.suggest(p, rx).raised; }
}
