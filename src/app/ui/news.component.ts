import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { GymStore } from '../core/gym-store';

/** Aviso que baja desde arriba cuando la otra persona termina un ejercicio, aunque esté en otro celular. */
@Component({
  selector: 'app-news', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.news(); as n) {
      <button class="news" [attr.data-p]="n.p" role="status" (click)="store.news.set(null)" aria-label="Cerrar aviso">
        <span class="heart" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21s-7.500-4.600-9.600-9.300C1 8.400 3 5 6.400 5c2.100 0 3.600 1.300 4.400 2.700h2.400C14 6.300 15.500 5 17.600 5 21 5 23 8.400 21.600 11.700 19.500 16.400 12 21 12 21z" /></svg></span>
        <span class="words"><b>{{ store.name(n.p) }}</b>{{ n.text }}</span>
        <i class="bar" aria-hidden="true"></i>
      </button>
    }`,
  styles: `
    :host { position: fixed; z-index: 70; top: calc(10px + env(safe-area-inset-top)); left: 50%; width: min(460px, calc(100vw - 20px)); translate: -50% 0; pointer-events: none }
    .news { position: relative; display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 16px 14px 12px; border-radius: 22px; background: var(--c); color: var(--on); text-align: left; overflow: hidden; pointer-events: auto; box-shadow: 0 14px 40px #0008; animation: drop .7s var(--out) both, leave .5s 5.6s ease-in both }
    @keyframes drop { from { transform: translateY(-140%) scale(.9) } }
    @keyframes leave { to { transform: translateY(-140%); opacity: 0 } }
    .heart { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 50%; background: var(--on); color: var(--c); animation: beat 1s .5s ease-in-out 4 }
    .heart svg { width: 24px; height: 24px; fill: currentColor }
    @keyframes beat { 15%, 45% { transform: scale(1.2) } 30% { transform: scale(.95) } }
    .words { display: grid; gap: 2px; font-weight: 600; line-height: 1.3 }
    .words b { font-size: 1.05rem }
    .bar { position: absolute; left: 0; bottom: 0; height: 4px; width: 100%; background: var(--on); opacity: .4; transform-origin: left; animation: time 6s linear both }
    @keyframes time { to { transform: scaleX(0) } }`
})
export class NewsComponent {
  readonly store = inject(GymStore);
  constructor() {
    effect(onCleanup => {
      if (!this.store.news()) return;
      navigator.vibrate?.([30, 60, 30]);
      const t = setTimeout(() => this.store.news.set(null), 6200);
      onCleanup(() => clearTimeout(t));
    }, { allowSignalWrites: true });
  }
}
