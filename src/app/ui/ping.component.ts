import { ChangeDetectionStrategy, Component, computed, effect, inject, untracked } from '@angular/core';
import { QUICK, REPLIES, fxOf } from '../core/fun';
import { GymStore } from '../core/gym-store';
import { Sound, play } from '../core/sound';

/** Lo que llega de la otra persona: ocupa toda la pantalla, con lluvia de emojis y respuesta rápida. */
@Component({
  selector: 'app-ping', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (ping(); as p) {
      @for (k of [p.id]; track k) {
        <div class="ping" role="alertdialog" aria-modal="true" [attr.aria-label]="'Mensaje de ' + store.name(p.from)" [attr.data-p]="p.from" [attr.data-fx]="fx()">
          <div class="rain" aria-hidden="true">
            @for (d of drops; track $index) { <i [style.left.%]="d.x" [style.animation-delay.s]="d.delay" [style.font-size.rem]="d.size" [style.animation-duration.s]="d.dur">{{ icon() }}</i> }
          </div>
          <div class="card">
            <p class="from"><i class="dot"></i>{{ store.name(p.from) }} te escribe</p>
            <p class="big" aria-hidden="true">{{ icon() }}</p>
            <p class="text display">{{ words() }}</p>
            <div class="replies" role="group" aria-label="Responder">
              @for (r of replies; track r.text) { <button (click)="reply(r.icon + ' ' + r.text)"><span aria-hidden="true">{{ r.icon }}</span>{{ r.text }}</button> }
            </div>
            <button class="close" (click)="close()">{{ more() ? 'Ver el siguiente (' + more() + ')' : 'Cerrar con un beso 😘' }}</button>
          </div>
        </div>
      }
    }`,
  styles: `
    .ping { position: fixed; inset: 0; z-index: 90; display: grid; place-items: center; padding: 20px; background: color-mix(in srgb, var(--c) 30%, rgba(8, 9, 12, .82)); backdrop-filter: blur(6px); animation: in .35s ease both; overflow: hidden }
    @keyframes in { from { opacity: 0 } }
    .rain { position: absolute; inset: 0; pointer-events: none }
    .rain i { position: absolute; top: -12%; font-style: normal; animation: fall linear infinite both }
    @keyframes fall { 0% { transform: translateY(0) rotate(0) } 100% { transform: translateY(125vh) rotate(260deg) } }
    [data-fx='fire'] .rain i { top: auto; bottom: -12%; animation-name: rise }
    [data-fx='sea'] .rain i { top: auto; bottom: -12%; animation-name: rise }
    @keyframes rise { 0% { transform: translateY(0) scale(.6) } 100% { transform: translateY(-125vh) scale(1.3) } }
    [data-fx='heart'] .rain i { top: auto; bottom: -12%; animation-name: float }
    @keyframes float { 0% { transform: translate(0, 0) scale(.5) } 50% { transform: translate(24px, -60vh) scale(1) } 100% { transform: translate(-16px, -125vh) scale(1.4) } }
    .card { position: relative; width: min(100%, 400px); display: grid; justify-items: center; gap: 14px; padding: 26px 22px 20px; border-radius: 32px; background: var(--c); color: var(--on); text-align: center; box-shadow: 0 30px 80px rgba(0, 0, 0, .45); animation: card .7s var(--out) both }
    @keyframes card { 0% { transform: scale(.4) rotate(-8deg); opacity: 0 } 60% { transform: scale(1.05) rotate(2deg); opacity: 1 } }
    .from { display: flex; align-items: center; gap: 8px; font-weight: 700 }
    .from .dot { background: var(--on) }
    .big { font-size: 5.5rem; line-height: 1; animation: beat 1s ease-in-out infinite; filter: drop-shadow(0 8px 14px rgba(0, 0, 0, .25)) }
    [data-fx='fire'] .big { animation-name: shake } [data-fx='food'] .big { animation-name: bounce } [data-fx='sea'] .big { animation-name: sway }
    @keyframes beat { 0%, 100% { transform: scale(1) } 15% { transform: scale(1.25) } 30% { transform: scale(1) } 45% { transform: scale(1.18) } }
    @keyframes shake { 0%, 100% { transform: rotate(0) scale(1) } 25% { transform: rotate(-10deg) scale(1.15) } 75% { transform: rotate(10deg) scale(1.15) } }
    @keyframes bounce { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-18px) rotate(-6deg) } }
    @keyframes sway { 0%, 100% { transform: rotate(-8deg) } 50% { transform: rotate(8deg) } }
    .text { font-size: clamp(1.7rem, 8vw, 2.4rem); line-height: 1.02 }
    .replies { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 100% }
    .replies button { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 48px; padding: 0 10px; border-radius: 16px; background: color-mix(in srgb, var(--on) 12%, transparent); font-weight: 700; transition: transform .2s var(--out) }
    .replies button:active { transform: scale(.94) }
    .close { width: 100%; min-height: 52px; border-radius: 999px; background: var(--on); color: var(--c); font-weight: 800 }
    @media (prefers-reduced-motion: reduce) { .rain { display: none } .big, .card { animation: none } }`
})
export class PingComponent {
  readonly store = inject(GymStore);
  readonly replies = REPLIES;
  readonly ping = computed(() => this.store.incoming()[0] ?? null);
  readonly more = computed(() => this.store.incoming().length - 1);
  readonly fx = computed(() => fxOf(this.ping()?.kind ?? ''));
  readonly icon = computed(() => {
    const p = this.ping();
    if (!p) return '';
    if (p.kind === 'reward') return '🎁';
    return this.lead() || (QUICK.find(q => q.id === p.kind)?.icon ?? '💌');
  });
  /** Emoji con que empieza el mensaje, si lo tiene: se muestra en grande y no se repite en el texto. */
  private readonly lead = computed(() => {
    const first = this.ping()?.text.split(' ')[0] ?? '';
    return /\p{Extended_Pictographic}/u.test(first) ? first : '';
  });
  readonly words = computed(() => { const t = this.ping()?.text ?? '', l = this.lead(); return l ? t.slice(l.length).trim() : t; });
  readonly drops = Array.from({ length: 22 }, (_, i) => ({ x: (i * 37) % 100, delay: (i % 7) * .45, size: 1.4 + (i % 4) * .6, dur: 3.2 + (i % 5) * .7 }));

  constructor() {
    effect(() => {
      const p = this.ping();
      if (!p) return;
      untracked(() => {
        const sounds: Record<string, Sound> = { gata: 'meow', beso: 'kiss', isla: 'waves', agua: 'waves', reward: 'fanfare', vamos: 'boom', ardes: 'boom' };
        play(sounds[p.kind] ?? 'chime');
        navigator.vibrate?.([80, 60, 80, 60, 160]);
      });
    });
  }

  close(): void { const p = this.ping(); if (p) this.store.seePing(p.id); }
  reply(text: string): void {
    this.close();
    this.store.sendPing('reply', text);
    this.store.notify('Respuesta enviada');
  }
}
