import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, viewChild } from '@angular/core';
import { Moment, STARS, cheerText, cheerTitle, mateLine, starAnswer } from '../core/cheers';
import { GymStore } from '../core/gym-store';
import { Day, ProfileId, Rx } from '../core/models';
import { ConfettiComponent } from './confetti.component';
import { SeaComponent } from './sea.component';
import { IconComponent } from './icon.component';

/** Ejercicio recién terminado. `sets` son las series que se pueden deshacer desde aquí. */
export interface Finished { p: ProfileId; rx: Rx; sets: number[]; }

@Component({
  selector: 'app-celebration', standalone: true, imports: [ConfettiComponent, IconComponent, SeaComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog [attr.data-p]="item().p" (close)="closed.emit(!undone)" aria-labelledby="cheer-title">
      <app-confetti [hearts]="final()" />
      @if (store.tripInfo().active) { <app-sea class="strip" [compact]="true" [names]="[store.name('mujer'), store.name('hombre')]" [near]="store.closeness()" /> }
      <div class="box">
        <p class="done"><span class="tick"><app-icon name="check" /></span>{{ exercise().name }}</p>
        <h2 class="display" id="cheer-title" [attr.aria-label]="title()">@for (w of title().split(' '); track $index) { <span class="w" aria-hidden="true" [style.animation-delay.ms]="120 + $index * 110">{{ w }}</span> }</h2>
        <p class="text">{{ text() }}</p>
        @if (mate()) { <p class="mate"><span class="beat" aria-hidden="true"></span>{{ mate() }}</p> }

        <div class="rate">
          <p id="cheer-rate">{{ stars() ? labels[stars() - 1] : '¿Cómo te salió?' }}</p>
          <div class="stars" role="group" aria-labelledby="cheer-rate">
            @for (label of labels; track label) {
              <button [class.on]="stars() > $index" [attr.aria-pressed]="stars() === $index + 1" [attr.aria-label]="($index + 1) + ($index ? ' estrellas: ' : ' estrella: ') + label"
                [style.animation-delay.ms]="350 + $index * 80" (click)="store.rate(item().p, item().rx, $index + 1)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.700.9-4.900 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.400 9.500l6.700-.9z" /></svg>
              </button>
            }
          </div>
          <p class="answer" role="status">{{ answer() }}</p>
        </div>

        <div class="progress">
          <div class="steps" aria-hidden="true">@for (on of steps(); track $index) { <i [class.on]="on"></i> }</div>
          <p><b class="num">{{ count().done }} de {{ count().total }}</b> ejercicios de hoy</p>
          @if (store.tripInfo().active && !store.tripInfo().there) { <p>{{ count().done === 1 ? 'Primer paso firme hacia San Andrés. ' : 'Un paso más firme hacia San Andrés. ' }}{{ store.tripInfo().text }}</p> }
        </div>

        <button class="next" autofocus (click)="dialog.close()">{{ next() }}<app-icon name="right" /></button>
        <button class="undo" (click)="undo(dialog)">No lo terminé, deshacer</button>
      </div>
    </dialog>`,
  styles: `
    dialog { width: 100vw; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden auto; background: var(--c); color: var(--on) }
    dialog[open] { animation: open .6s var(--out) }
    @keyframes open { from { clip-path: circle(0 at 50% 70%) } to { clip-path: circle(150% at 50% 70%) } }
    .box { position: relative; min-height: 100%; width: min(620px, 100%); margin: 0 auto; padding: 28px 22px calc(18px + env(safe-area-inset-bottom)); display: grid; align-content: center; justify-items: center; gap: 18px; text-align: center }
    .done { display: flex; align-items: center; gap: 10px; font-weight: 700 }
    .tick { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--on); color: var(--c); animation: pop .6s .15s var(--out) both }
    h2 { font-size: clamp(2.3rem, 10.5vw, 4.4rem); overflow-wrap: anywhere }
    .w { display: inline-block; margin: 0 .12em; animation: word .7s var(--out) both }
    @keyframes word { from { opacity: 0; transform: translateY(.6em) rotate(6deg) scale(.6) } 60% { transform: translateY(-.08em) scale(1.06) } }
    .mate { display: flex; align-items: center; gap: 10px; padding: 10px 16px; border-radius: 99px; background: color-mix(in srgb, var(--on) 12%, transparent); font-weight: 650; animation: word .7s .9s var(--out) both }
    .beat { flex: none; width: 12px; height: 12px; border-radius: 50%; background: var(--on); animation: pulse 1.1s ease-in-out infinite }
    @keyframes pulse { 50% { transform: scale(1.5); opacity: .5 } }
    .strip { position: fixed; left: 0; right: 0; bottom: 0; height: 104px; pointer-events: none; mask-image: linear-gradient(transparent, #000 35%); animation: word 1s .6s var(--out) both }
    .text { max-width: 34ch; font-size: 1.2rem; font-weight: 600; line-height: 1.35; text-wrap: balance }
    .rate { display: grid; justify-items: center; gap: 4px; margin-top: 6px }
    .rate p { font-weight: 700 }
    .stars { display: flex }
    .stars button { position: relative; display: grid; place-items: center; width: 58px; height: 58px; animation: pop .5s var(--out) both }
    .stars .on::after { content: ''; position: absolute; inset: 6px; border-radius: 50%; border: 3px solid currentColor; animation: ring .6s var(--out) both; pointer-events: none }
    @keyframes ring { from { transform: scale(.4); opacity: 1 } to { transform: scale(1.5); opacity: 0 } }
    svg { width: 44px; height: 44px; fill: transparent; stroke: currentColor; stroke-width: 1.6; stroke-linejoin: round; transition: transform .35s var(--out), fill .2s }
    .next svg, .tick svg { width: 100%; height: 100% }
    .stars button:hover svg { transform: scale(1.1) }
    .stars button:active svg { transform: scale(.85) }
    .on svg { fill: currentColor; animation: spin .6s var(--out) both }
    @keyframes spin { from { transform: scale(.6) rotate(-90deg) } to { transform: scale(1.1) rotate(-6deg) } }
    .rate .answer { min-height: 2.8em; max-width: 36ch; font-weight: 500 }
    .progress { display: grid; gap: 8px; width: 100% }
    .steps { display: flex; gap: 5px }
    .steps i { flex: 1; height: 10px; border-radius: 10px; background: color-mix(in srgb, var(--on) 18%, transparent) }
    .steps .on { background: var(--on); animation: fill .5s .5s var(--out) both; transform-origin: left }
    .next { display: flex; align-items: center; justify-content: center; gap: 12px; width: 100%; min-height: 64px; padding: 10px 20px; border-radius: 22px; background: var(--on); color: var(--c); font-weight: 700; font-size: 1.15rem; line-height: 1.2; transition: transform .2s var(--out) }
    .next:active { transform: scale(.97) }
    .undo { min-height: 44px; font-weight: 600; text-decoration: underline; text-underline-offset: 4px }
    :focus-visible { outline-color: currentColor }
    @keyframes pop { from { transform: scale(0) rotate(-12deg); opacity: 0 } 60% { transform: scale(1.12) } }
    @keyframes fill { from { transform: scaleX(0) } }
    @media (min-height: 760px) { .box { padding-bottom: 112px } }
    @media (max-height: 759px) { .strip { display: none } }
    @media (max-height: 700px) { .box { gap: 10px } .mate { padding: 6px 12px; font-size: .95rem } .text { font-size: 1.05rem } .rate .answer { min-height: 1.45em } .next { min-height: 56px } }`
})
export class CelebrationComponent implements AfterViewInit {
  readonly store = inject(GymStore);
  readonly item = input.required<Finished>();
  readonly day = input.required<Day>();
  readonly next = input('Seguir');
  /** `false` si se deshizo el ejercicio. */
  readonly closed = output<boolean>();
  readonly labels = STARS;
  undone = false;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly exercise = computed(() => this.store.exercise(this.item().rx.ex));
  readonly steps = computed(() => this.store.steps(this.item().p, this.day(), this.store.today()));
  readonly count = computed(() => ({ done: this.steps().filter(Boolean).length, total: this.steps().length }));
  readonly final = computed(() => this.count().done === this.count().total);
  private readonly moment = computed<Moment>(() => {
    const p = this.item().p, other = p === 'mujer' ? 'hombre' : 'mujer', ex = this.exercise();
    const theirs = this.store.steps(other, this.day(), this.store.today());
    return { v: this.store.voice(p), seed: this.store.today().getDate() * 7 + this.count().done, final: this.final(), muscle: ex.muscle, unit: ex.unit,
      warm: this.item().rx.ex === this.day().stations[0]?.[p]?.ex && this.day().stations[0]?.kind === 'warm', done: this.count().done, total: this.count().total,
      mate: this.store.me() === 'duo' ? undefined : { done: theirs.filter(Boolean).length, total: theirs.length } };
  });
  readonly title = computed(() => {
    const m = this.moment(), half = Math.ceil(m.total / 2);
    return !m.final && m.total > 3 && m.done === half ? `¡Mitad del camino, ${m.v.name}!` : cheerTitle(m);
  });
  readonly text = computed(() => cheerText(this.moment()));
  readonly mate = computed(() => mateLine(this.moment()));
  readonly stars = computed(() => this.store.stars(this.item().p, this.item().rx, this.store.today()));
  readonly answer = computed(() => starAnswer(this.stars()));

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
    navigator.vibrate?.([40, 50, 40, 50, 120]);
  }
  undo(dialog: HTMLDialogElement): void {
    this.store.undoSets(this.item().p, this.item().rx, this.item().sets);
    this.undone = true;
    dialog.close();
  }
}
