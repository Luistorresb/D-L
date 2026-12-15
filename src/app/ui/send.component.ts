import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { QUICK, Quick, quickText } from '../core/fun';
import { GymStore } from '../core/gym-store';
import { ProfileId } from '../core/models';
import { play, soundOn, toggleSound } from '../core/sound';

/** Botón flotante para mandarle algo bonito a la otra persona, esté donde esté en la app. */
@Component({
  selector: 'app-send', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.up]': 'training()' },
  template: `
    @if (to(); as to) {
      <button class="fab" [attr.data-p]="to" (click)="open.set(true)" [attr.aria-label]="'Mandarle algo a ' + store.name(to)"><span aria-hidden="true">💌</span></button>
      @if (open()) {
        <div class="back" (click)="open.set(false)"></div>
        <section class="sheet" role="dialog" aria-modal="true" [attr.aria-label]="'Mensajes para ' + store.name(to)" [attr.data-p]="to">
          @if (flying(); as icon) { <p class="fly" aria-hidden="true">{{ icon }}</p> <p class="sent display" role="status">¡Enviado!</p> }
          <header>
            <h2 class="display">Para {{ store.name(to) }}</h2>
            <button class="x" (click)="open.set(false)" aria-label="Cerrar">✕</button>
          </header>
          <p class="muted">Le aparece al instante, en grande, aunque esté entrenando.</p>
          <div class="grid">
            @for (q of quick; track q.id) {
              <button (click)="send(q)"><span class="i" aria-hidden="true">{{ q.icon }}</span><span>{{ text(q) }}</span></button>
            }
          </div>
          <form (submit)="$event.preventDefault(); custom()">
            <input [value]="draft()" (input)="draft.set($any($event.target).value)" maxlength="120" placeholder="Escribe lo que quieras..." aria-label="Mensaje propio">
            <button class="go" [disabled]="!draft().trim()">Enviar</button>
          </form>
          @if (history().length) {
            <h3>Últimos mensajes</h3>
            <ul class="log">
              @for (p of history(); track p.id) {
                <li [class.mine]="p.from === me()"><i class="dot" [attr.data-p]="p.from"></i><span>{{ p.text }}</span>
                  <small>{{ time(p.sent) }}@if (p.from === me()) { · {{ p.seen ? 'Visto ✓✓' : 'Enviado ✓' }} }</small></li>
              }
            </ul>
          }
          <button class="sound" (click)="toggleSound()">{{ soundOn() ? '🔊 Sonidos activados' : '🔇 Sonidos apagados' }}</button>
        </section>
      }
    }`,
  styles: `
    .fab { position: fixed; right: 10px; bottom: calc(8px + env(safe-area-inset-bottom)); z-index: 70; width: 58px; height: 58px; border-radius: 20px; font-size: 1.45rem !important; background: var(--c); font-size: 1.7rem; box-shadow: var(--float), 0 0 30px -8px var(--c); animation: wiggle 4s ease-in-out infinite }
    :host(.up) .fab { top: calc(70px + env(safe-area-inset-top)); bottom: auto; left: auto; right: 12px; border-radius: 50%; width: 50px; height: 50px; font-size: 1.35rem; z-index: 45 }
    @keyframes wiggle { 0%, 88%, 100% { transform: rotate(0) } 91% { transform: rotate(-14deg) scale(1.1) } 94% { transform: rotate(12deg) scale(1.1) } 97% { transform: rotate(-6deg) } }
    @media (min-width: 600px) { .fab { right: auto; left: calc(50% + min(280px, 50% - 90px) + 12px) } }
    @media (min-width: 1024px) { .fab { left: auto; right: 28px; bottom: 28px; border-radius: 50% } }
    .back { position: fixed; inset: 0; z-index: 80; background: rgba(5, 6, 8, .6); animation: fade .3s both }
    @keyframes fade { from { opacity: 0 } }
    .sheet { position: fixed; left: 0; right: 0; bottom: 0; z-index: 81; max-height: 88dvh; overflow: auto; display: grid; gap: 14px; padding: 20px 18px calc(20px + env(safe-area-inset-bottom)); border-radius: 28px 28px 0 0; background: var(--paper); box-shadow: var(--lift); animation: up .45s var(--out) both }
    @media (min-width: 700px) { .sheet { left: 50%; width: 560px; transform: translateX(-50%); bottom: 20px; border-radius: 28px; animation: none } }
    @keyframes up { from { transform: translateY(100%) } }
    .sheet::before { content: ''; justify-self: center; width: 44px; height: 5px; margin: -8px 0 2px; border-radius: 9px; background: var(--line) }
    .sheet { box-shadow: var(--float) }
    .back { backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px) }
    header { display: flex; align-items: center; justify-content: space-between }
    h2 { font-size: 2rem; color: var(--c) }
    .x { width: 44px; height: 44px; border-radius: 50%; background: var(--ground); font-weight: 800 }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px }
    .grid button { display: flex; align-items: center; gap: 10px; min-height: 58px; padding: 8px 12px; border-radius: 18px; background: var(--ground); text-align: left; font-weight: 650; line-height: 1.15; font-size: .92rem; transition: transform .2s var(--out), background .2s }
    .grid button:active { transform: scale(.93); background: color-mix(in srgb, var(--c) 30%, var(--ground)) }
    .i { font-size: 1.7rem; flex: none }
    form { display: flex; gap: 8px }
    input { flex: 1; min-width: 0; height: 50px; padding: 0 14px; border: 1.5px solid var(--line); border-radius: 14px; background: var(--ground); font-size: 1rem }
    .go { padding: 0 18px; border-radius: 14px; background: var(--c); color: var(--on); font-weight: 800 }
    .go:disabled { opacity: .4 }
    h3 { font-size: .95rem; color: var(--ink-2) }
    .log { display: grid; gap: 6px; list-style: none; padding: 0; margin: 0 }
    .log li { display: grid; grid-template-columns: auto 1fr; gap: 2px 8px; align-items: center; padding: 8px 12px; border-radius: 14px; background: var(--ground) }
    .log li small { grid-column: 2; color: var(--ink-2); font-size: .78rem }
    .sound { justify-self: start; min-height: 44px; font-weight: 650; color: var(--ink-2) }
    .fly { position: fixed; left: 50%; top: 50%; z-index: 3; font-size: 6rem; pointer-events: none; animation: fly 1s var(--out) both }
    @keyframes fly { 0% { transform: translate(-50%, -50%) scale(.3) } 40% { transform: translate(-50%, -60%) scale(1.3) } 100% { transform: translate(-50%, -260%) scale(.6); opacity: 0 } }
    .sent { position: fixed; left: 50%; top: 58%; z-index: 3; transform: translateX(-50%); font-size: 2rem; color: var(--c); animation: fade .3s both }`
})
export class SendComponent {
  readonly store = inject(GymStore);
  readonly quick = QUICK;
  readonly soundOn = soundOn;
  readonly toggleSound = toggleSound;
  readonly open = signal(false);
  readonly draft = signal('');
  readonly flying = signal('');
  readonly training = input(false);
  readonly me = computed(() => this.store.me());
  readonly to = computed<ProfileId | null>(() => { const me = this.me(); return me === 'mujer' ? 'hombre' : me === 'hombre' ? 'mujer' : null; });
  readonly history = computed(() => this.store.pings().slice(0, 8));

  text(q: Quick): string { return quickText(q, this.to()!); }
  send(q: Quick): void { this.go(q.id, `${q.icon} ${this.text(q)}`, q.icon); }
  custom(): void {
    const t = this.draft().trim();
    if (!t) return;
    this.go('text', t, '💌');
    this.draft.set('');
  }
  private go(kind: string, text: string, icon: string): void {
    this.store.sendPing(kind, text);
    play('kiss');
    navigator.vibrate?.(30);
    this.flying.set(icon);
    setTimeout(() => { this.flying.set(''); this.open.set(false); }, 1000);
  }
  time(at: number): string { return new Date(at).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }); }
}
