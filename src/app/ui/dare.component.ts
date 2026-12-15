import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { dareOf } from '../core/cheers';
import { GymStore } from '../core/gym-store';
import { dayKey } from '../core/state';
import { ConfettiComponent } from './confetti.component';
import { IconComponent } from './icon.component';

/** Reto en pareja del día: cambia cada día y, al cumplirlo, queda guardado para los dos. */
@Component({
  selector: 'app-dare', standalone: true, imports: [ConfettiComponent, IconComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="dare" [class.done]="done()" aria-labelledby="dare-title">
      @if (party()) { <app-confetti [hearts]="true" /> }
      <p class="kicker" id="dare-title"><span class="dots" aria-hidden="true"><i data-p="mujer"></i><i data-p="hombre"></i></span>Reto en pareja de hoy</p>
      <p class="text">{{ dare() }}</p>
      @if (done()) {
        <p class="ok" role="status"><app-icon name="check" />¡Reto cumplido! Así se hace equipo.</p>
        <button class="undo" (click)="toggle()">Desmarcar</button>
      } @else {
        <button class="btn" (click)="toggle()">¡Lo hicimos!</button>
      }
    </section>`,
  styles: `
    .dare { position: relative; overflow: hidden; display: grid; justify-items: start; align-content: start; gap: 10px; height: 100%; padding: 16px; border-radius: 26px; background: linear-gradient(120deg, color-mix(in srgb, var(--ella) 22%, var(--paper)), color-mix(in srgb, var(--el) 22%, var(--paper))); }
    .kicker { display: flex; align-items: center; gap: 10px; font-weight: 700; }
    .dots { display: flex; }
    .dots i { width: 16px; height: 16px; border-radius: 50%; background: var(--c); mix-blend-mode: screen; }
    .dots i + i { margin-left: -6px; }
    .dare:not(.done) .dots i { animation: hug 2.4s ease-in-out infinite alternate; }
    .dare:not(.done) .dots i + i { animation-name: hug-2; }
    @keyframes hug { to { transform: translateX(3px); } }
    @keyframes hug-2 { to { transform: translateX(-3px); } }
    .text { max-width: 44ch; font-size: 1.05rem; font-weight: 650; line-height: 1.35; text-wrap: balance; }
    .done .text { opacity: .7; }
    .ok { display: flex; align-items: center; gap: 8px; font-weight: 700; animation: pop .6s var(--out) both; }
    .undo { min-height: 44px; font-size: .9rem; color: var(--ink-2); text-decoration: underline; text-underline-offset: 4px; }
    @keyframes pop { from { transform: scale(.6); opacity: 0; } 60% { transform: scale(1.06); } }
    @media (min-width: 900px) { .dare { padding: 28px 32px; } }`
})
export class DareComponent {
  readonly store = inject(GymStore);
  private readonly day = computed(() => dayKey(this.store.today()));
  readonly dare = computed(() => dareOf(this.store.today(), this.store.days()[this.store.todayIndex()].stations.length > 0));
  readonly done = computed(() => this.store.dareDone(this.day()));
  readonly party = signal(false);

  toggle(): void {
    const done = !this.done();
    this.store.saveDare(this.day(), done);
    if (done) { this.party.set(true); navigator.vibrate?.([30, 50, 30]); setTimeout(() => this.party.set(false), 4500); }
  }
}
