import { CountDirective } from './count.directive';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { num } from '../core/format';
import { PUNISHMENTS, pickBy } from '../core/fun';
import { GymStore } from '../core/gym-store';
import { PROFILES } from '../core/models';

/** Resumen de la semana con el duelo semanal: quien hace menos series cumple un castigo divertido. */
@Component({
  selector: 'app-week-card', standalone: true, imports: [CountDirective], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="wk hud" aria-labelledby="wk-title">
      <h2 class="tag" id="wk-title">Esta semana</h2>
      <div class="cols">
        @for (p of profiles; track p) {
          @if (store.week()[p]; as w) {
            <div [attr.data-p]="p" [class.lead]="leader() === p">
              <p class="who"><i class="dot"></i>{{ store.name(p) }} @if (leader() === p) { <span aria-label="va ganando">👑</span> }</p>
              <p><b class="num" [count]="w.days"></b> días</p>
              <p><b class="num" [count]="w.sets"></b> series</p>
              <p><b class="num">{{ num(w.kilos) }}</b> kg movidos</p>
              @if (w.best) { <p class="best">Mejor: {{ w.best.name }}, {{ num(w.best.kg) }} kg × {{ w.best.reps }}</p> }
            </div>
          }
        }
      </div>
      <p class="duel"><b>⚔️ Duelo semanal:</b> {{ verdict() }}</p>
    </section>`,
  styles: `
    .wk { display: grid; gap: 10px; align-content: start; padding: 16px; border-radius: 26px; background: var(--paper); box-shadow: var(--lift) }
    .kicker { font-weight: 700; font-size: .85rem; text-transform: uppercase; letter-spacing: .06em; color: var(--ink-2) }
    .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 10px }
    .cols > div { display: grid; gap: 0; padding: 10px 12px; border-radius: 16px; font-size: .9rem; background: var(--ground); transition: box-shadow .3s }
    .cols > div.lead { box-shadow: inset 0 0 0 2px var(--c) }
    .who { display: flex; align-items: center; gap: 6px; font-weight: 700; margin-bottom: 4px }
    b.num { font-size: 1.15rem }
    .best { margin-top: 4px; font-size: .82rem; color: var(--ink-2); line-height: 1.3 }
    .duel { font-size: .88rem; line-height: 1.35 }`
})
export class WeekCardComponent {
  readonly store = inject(GymStore);
  readonly profiles = PROFILES;
  readonly num = num;
  readonly leader = computed(() => { const w = this.store.week(); return w.mujer.sets === w.hombre.sets ? null : w.mujer.sets > w.hombre.sets ? 'mujer' : 'hombre'; });
  readonly verdict = computed(() => {
    const lead = this.leader(), w = this.store.week(), punish = pickBy(PUNISHMENTS, w.seed);
    if (!lead) return w.mujer.sets ? `Van empatados. Si sigue así, nadie paga castigo… por ahora. En juego: "${punish}"` : `Arranca la semana. El castigo en juego: "${punish}"`;
    const lose = lead === 'mujer' ? 'hombre' : 'mujer';
    return `${this.store.name(lead)} va ganando por ${Math.abs(w.mujer.sets - w.hombre.sets)} series. Si termina así, ${this.store.name(lose)}: "${punish}"`;
  });
}
