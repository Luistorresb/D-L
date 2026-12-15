import { ChangeDetectionStrategy, Component, OnDestroy, computed, input, output, signal } from '@angular/core';
import { Move, movesOf } from '../core/stretch';

/** Estiramiento guiado: un paso a la vez, con cuenta regresiva, figura animada y una frase para reírse. */
@Component({
  selector: 'app-stretch', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top">
      <p class="eyebrow">{{ title() }} · paso {{ i() + 1 }} de {{ moves().length }}</p>
      <ol class="dots" aria-hidden="true">@for (m of moves(); track $index) { <li [class.done]="$index < i()" [class.on]="$index === i()"></li> }</ol>
    </div>
    @for (m of [move()]; track i()) {
      <div class="body">
        <div class="ring" [style.--p]="progress()">
          <svg [class]="'fig ' + m.pose" [class.paused]="!running()" viewBox="0 0 100 100" aria-hidden="true">
            <circle class="head" cx="50" cy="20" r="9" />
            <path d="M50 30v30" />
            @for (l of limbs; track l.k) {
              <path [attr.d]="l.d">@if (running() && turn(m.pose, l.k); as r) { <animateTransform attributeName="transform" type="rotate" [attr.values]="'0 ' + l.at + ';' + r + ' ' + l.at + ';0 ' + l.at" [attr.dur]="m.pose === 'breathe' ? '5s' : '2.6s'" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" /> }</path>
            }
          </svg>
          <p class="num secs" role="timer">{{ left() }}<small>s</small></p>
        </div>
        <div class="words">
          <h3 class="display">{{ m.name }}</h3>
          <p class="how">{{ m.how }}</p>
          <p class="fun">{{ m.fun }}</p>
        </div>
      </div>
    }
    <div class="btns">
      <button class="sub" [disabled]="i() === 0" (click)="jump(i() - 1)" aria-label="Paso anterior">‹</button>
      <button class="go" (click)="toggle()">{{ running() ? 'Pausa' : started() ? 'Seguir' : 'Empezar' }}</button>
      <button class="sub" (click)="jump(i() + 1)" aria-label="Paso siguiente">›</button>
    </div>
    <button class="skip" (click)="finished.emit()">Ya lo hicimos, marcar hecho</button>`,
  styles: `
    :host { display: grid; grid-template-rows: auto 1fr auto auto; gap: 12px; height: 100%; padding: 16px 18px calc(12px + env(safe-area-inset-bottom)); background: var(--c); color: var(--on); overflow: auto }
    .eyebrow { font-weight: 700; font-size: .85rem; text-transform: uppercase; letter-spacing: .06em; opacity: .8 }
    .dots { display: flex; gap: 6px; margin-top: 8px; list-style: none; padding: 0 }
    .dots li { flex: 1; height: 6px; border-radius: 9px; background: color-mix(in srgb, var(--on) 22%, transparent); transition: background .3s }
    .dots .done { background: var(--on) } .dots .on { background: color-mix(in srgb, var(--on) 60%, transparent) }
    .body { display: grid; align-content: center; justify-items: center; gap: 14px; text-align: center; animation: in .45s var(--out) both }
    @keyframes in { from { opacity: 0; transform: translateX(30px) } }
    .ring { --p: 0; position: relative; width: min(46vw, 190px); aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center;
      background: conic-gradient(var(--on) calc(var(--p) * 1%), color-mix(in srgb, var(--on) 18%, transparent) 0) }
    .ring::before { content: ''; position: absolute; inset: 8px; border-radius: 50%; background: var(--c) }
    .fig { position: relative; width: 62%; fill: none; stroke: var(--on); stroke-width: 5; stroke-linecap: round }
    .fig .head { fill: var(--on); stroke: none }
    .fig.paused { animation-play-state: paused }
    .hips { animation: sway 1.6s ease-in-out infinite alternate; transform-origin: 50% 90% }
    @keyframes sway { from { transform: rotate(-8deg) } to { transform: rotate(8deg) } }
    .squat { animation: squat 2.4s ease-in-out infinite alternate } @keyframes squat { to { transform: translateY(14px) scaleY(.86) } }
    .floor { animation: floor 2.4s ease-in-out infinite alternate; transform-origin: 50% 90% } @keyframes floor { to { transform: rotate(-70deg) translateY(10px) } }
    .breathe { animation: breathe 3s ease-in-out infinite alternate } @keyframes breathe { to { transform: scale(1.1) } }
    .secs { position: absolute; bottom: 10%; font-size: 1.5rem; font-weight: 800 } .secs small { font-size: .8rem; margin-left: 2px }
    .words { display: grid; gap: 6px; max-width: 34rem }
    h3 { font-size: clamp(1.5rem, 6vw, 2.2rem); line-height: 1.05 }
    .how { line-height: 1.4 }
    .fun { font-weight: 700; padding: 8px 14px; border-radius: 14px; background: color-mix(in srgb, var(--on) 12%, transparent) }
    .btns { display: grid; grid-template-columns: 56px 1fr 56px; gap: 8px }
    .btns button { min-height: 56px; border-radius: 16px; font-weight: 800; font-size: 1.1rem }
    .go { background: var(--on); color: var(--c) }
    .sub { background: color-mix(in srgb, var(--on) 14%, transparent); color: var(--on); font-size: 1.6rem !important }
    .sub:disabled { opacity: .35 }
    .skip { min-height: 44px; font-weight: 700; text-decoration: underline; color: var(--on); opacity: .85 }
    @media (max-height: 700px) {
      :host { gap: 8px; padding-top: 10px } .body { gap: 8px } .ring { width: 120px }
      h3 { font-size: 1.35rem } .how { font-size: .92rem; line-height: 1.3 } .fun { padding: 6px 12px; font-size: .92rem }
      .btns button { min-height: 48px } .skip { min-height: 36px }
    }
    @media (prefers-reduced-motion: reduce) { .fig, .fig path, .body { animation: none !important } }`
})
export class StretchComponent implements OnDestroy {
  readonly exercise = input.required<string>();
  readonly finished = output();
  /** Brazos y piernas: dónde nacen y cuánto giran en cada postura. */
  readonly limbs = [
    { k: 'al', d: 'M50 36 32 50', at: '50 36' }, { k: 'ar', d: 'M50 36 68 50', at: '50 36' },
    { k: 'll', d: 'M50 60 38 88', at: '50 60' }, { k: 'lr', d: 'M50 60 62 88', at: '50 60' }
  ];
  private readonly poses: Record<Move['pose'], Partial<Record<string, number>>> = {
    arms: { al: 125, ar: -125 }, hips: { al: -30, ar: 30 }, legs: { lr: -55 }, squat: { al: -50, ar: 50 },
    twist: { al: 70, ar: 70 }, floor: {}, side: { al: -35, ar: 35 }, breathe: { al: 110, ar: -110 }
  };
  turn(pose: Move['pose'], limb: string): number { return this.poses[pose][limb] ?? 0; }
  readonly moves = computed<Move[]>(() => movesOf(this.exercise()));
  readonly title = computed(() => this.exercise() === 'estira-final' ? 'Estiramiento final' : 'Estiramiento previo');
  readonly i = signal(0);
  readonly running = signal(false);
  readonly started = signal(false);
  private readonly spent = signal(0);
  private timer?: ReturnType<typeof setInterval>;

  readonly move = computed(() => this.moves()[this.i()]);
  readonly left = computed(() => Math.max(0, Math.ceil(this.move().secs - this.spent())));
  readonly progress = computed(() => Math.min(100, this.spent() / this.move().secs * 100));

  toggle(): void {
    this.started.set(true);
    if (this.running()) { this.stop(); return; }
    this.running.set(true);
    let last = Date.now();
    this.timer = setInterval(() => {
      const now = Date.now();
      this.spent.update(s => s + (now - last) / 1000);
      last = now;
      if (this.spent() >= this.move().secs) {
        navigator.vibrate?.(60);
        if (this.i() >= this.moves().length - 1) { this.stop(); this.finished.emit(); } else this.jump(this.i() + 1, true);
      }
    }, 200);
  }
  jump(to: number, keep = false): void {
    if (to >= this.moves().length) { this.stop(); this.finished.emit(); return; }
    this.i.set(Math.max(0, to));
    this.spent.set(0);
    if (!keep) this.stop();
  }
  private stop(): void { this.running.set(false); clearInterval(this.timer); }
  ngOnDestroy(): void { clearInterval(this.timer); }
}
