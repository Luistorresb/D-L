import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ACHIEVEMENTS, Achievement } from '../core/fun';
import { GymStore } from '../core/gym-store';
import { play } from '../core/sound';
import { ConfettiComponent } from './confetti.component';

const KEY = 'dl-logros';

/** Logros del equipo. Al desbloquear uno nuevo, aparece en grande con confeti. */
@Component({
  selector: 'app-medals', standalone: true, imports: [ConfettiComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="medals" aria-labelledby="medals-title">
      <div class="head"><h2 class="tag" id="medals-title">Logros</h2><p class="num">{{ won().length }} de {{ all.length }}</p></div>
      <ul>
        @for (a of all; track a.id) {
          <li [class.on]="has(a)"><button (click)="show.set(a)" [attr.aria-label]="a.title + (has(a) ? ', ganado' : ', por ganar')">
            <span class="i" aria-hidden="true">{{ has(a) ? a.icon : '🔒' }}</span><span class="t">{{ a.title }}</span>
          </button></li>
        }
      </ul>
    </section>
    @if (show(); as a) {
      <div class="pop" role="dialog" aria-modal="true" [attr.aria-label]="a.title" (click)="show.set(null)">
        @if (fresh()) { <app-confetti /> }
        <div class="card" [class.locked]="!has(a)">
          <p class="kicker">{{ fresh() ? '¡Logro desbloqueado!' : has(a) ? 'Logro ganado' : 'Por desbloquear' }}</p>
          <p class="medal" aria-hidden="true">{{ has(a) ? a.icon : '🔒' }}</p>
          <h3 class="display">{{ a.title }}</h3>
          <p>{{ a.text }}</p>
          <button class="btn">¡Genial!</button>
        </div>
      </div>
    }`,
  styles: `
    .medals { display: grid; gap: 8px }
    .head { display: flex; align-items: baseline; justify-content: space-between }
    .kicker { font-weight: 700; font-size: .85rem; text-transform: uppercase; letter-spacing: .06em; color: var(--ink-2) }
    ul { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 4px 16px 8px; list-style: none; scroll-snap-type: x proximity }
    li { scroll-snap-align: start }
    li.on button { box-shadow: var(--lift), 0 0 18px -8px #ffcf3f }
    li button { display: grid; justify-items: center; gap: 4px; width: 74px; padding: 9px 4px; border-radius: 18px; background: var(--paper); box-shadow: var(--lift); opacity: .5; transition: transform .2s var(--out) }
    li.on button { opacity: 1; background: linear-gradient(160deg, color-mix(in srgb, #ffcf3f 22%, var(--paper)), var(--paper)) }
    li button:active { transform: scale(.94) }
    .i { font-size: 1.6rem }
    .t { font-size: .68rem; font-weight: 700; line-height: 1.15; text-align: center }
    .pop { position: fixed; inset: 0; z-index: 88; display: grid; place-items: center; padding: 24px; background: rgba(5, 6, 8, .75); animation: fade .3s both }
    @keyframes fade { from { opacity: 0 } }
    .card { display: grid; justify-items: center; gap: 10px; width: min(100%, 360px); padding: 28px 22px; border-radius: 32px; background: linear-gradient(160deg, color-mix(in srgb, #ffcf3f 26%, var(--paper)), var(--paper) 60%); text-align: center; animation: medal .8s var(--out) both }
    .card.locked { background: var(--paper); box-shadow: var(--lift) }
    @keyframes medal { 0% { transform: scale(.3) rotate(-20deg); opacity: 0 } 60% { transform: scale(1.08) rotate(4deg); opacity: 1 } }
    .medal { font-size: 5.5rem; line-height: 1; animation: spin 1.2s var(--out) both }
    @keyframes spin { from { transform: rotateY(540deg) } }
    h3 { font-size: 2rem }
    .btn { margin-top: 6px }`
})
export class MedalsComponent {
  readonly store = inject(GymStore);
  readonly all = ACHIEVEMENTS;
  readonly show = signal<Achievement | null>(null);
  readonly fresh = signal(false);
  readonly won = computed(() => { const s = this.store.stats(); return this.all.filter(a => a.test(s)); });
  private readonly wonIds = computed(() => new Set(this.won().map(a => a.id)));
  has(a: Achievement): boolean { return this.wonIds().has(a.id); }

  constructor() {
    // Lo ganado antes de abrir esta versión no se celebra: solo lo que se gane de aquí en adelante en este celular.
    effect(() => {
      const ids = [...this.wonIds()];
      if (!this.store.loggedIn() || !this.store.ready()) return;
      untracked(() => {
        const raw = localStorage.getItem(KEY), seen = new Set<string>(raw ? JSON.parse(raw) : ids);
        const fresh = this.all.find(a => ids.includes(a.id) && !seen.has(a.id));
        localStorage.setItem(KEY, JSON.stringify([...new Set([...seen, ...ids])]));
        if (fresh) { this.fresh.set(true); this.show.set(fresh); play('fanfare'); navigator.vibrate?.([60, 40, 120]); }
      });
    });
    effect(() => { if (!this.show()) untracked(() => this.fresh.set(false)); });
  }
}
