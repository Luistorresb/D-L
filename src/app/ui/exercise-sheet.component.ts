import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { kg } from '../core/format';
import { GymStore } from '../core/gym-store';
import { Exercise, PROFILES, ProfileId } from '../core/models';
import { ExerciseMediaComponent } from './exercise-media.component';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-exercise-sheet', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ExerciseMediaComponent, IconComponent],
  template: `
    <dialog #dialog (close)="store.detail.set(null)" (click)="$event.target === dialog && dialog.close()" [attr.aria-label]="exercise().name">
      <div class="sheet">
        <div class="stage">
          <app-media [exercise]="exercise()" [mode]="mode()" />
          <button class="icon-btn close" (click)="dialog.close()" aria-label="Cerrar"><app-icon name="x" /></button>
          @if (!exercise().custom) {
            <div class="modes" role="group" aria-label="Ver movimiento">
              <button [class.on]="mode() === 'start'" (click)="mode.set('start')">Inicio</button>
              <button [class.on]="mode() === 'loop'" (click)="mode.set('loop')">Movimiento</button>
              <button [class.on]="mode() === 'end'" (click)="mode.set('end')">Final</button>
            </div>
          }
        </div>
        <div class="info">
          <div>
            <h2 class="display">{{ exercise().name }}</h2>
            <p class="muted">{{ exercise().muscle }}, {{ exercise().equipment.toLowerCase() }}</p>
          </div>
          @if (exercise().cues.length) {
            <ol>@for (cue of exercise().cues; track cue) { <li><span class="num">{{ $index + 1 }}</span>{{ cue }}</li> }</ol>
            <p class="avoid"><b>Evita:</b> {{ exercise().avoid }}</p>
            @if (easier(); as other) {
              <p>¿Te incomoda? Una opción más llevadera es <button class="easier" (click)="store.detail.set(other)">{{ other.name }}</button>. Para usarla siempre, cámbiala en Semana.</p>
            }
          }
          <dl>
            @for (p of profiles; track p) {
              <div [attr.data-p]="p"><dt><i class="dot"></i>Mejor marca de {{ store.name(p) }}</dt><dd class="num">{{ best(p) }}</dd></div>
            }
          </dl>
          <a class="btn" [href]="video()" target="_blank" rel="noopener"><app-icon name="video" />Ver videos de la técnica</a>
        </div>
      </div>
    </dialog>`,
  styles: `
    dialog { width: min(980px, 100%); max-width: none; max-height: 94dvh; margin: auto auto 0; padding: 0; border: 0; border-radius: 28px 28px 0 0; background: var(--paper); box-shadow: var(--lift); color: var(--ink); overflow: auto; overscroll-behavior: contain }
    dialog[open] { animation: up .45s var(--out) }
    dialog::backdrop { background: #08090cbd }
    @keyframes up { from { transform: translateY(60px); opacity: 0 } }
    .stage { position: relative; min-height: 240px }
    app-media { width: 100%; aspect-ratio: 3 / 2 }
    .close { position: absolute; top: 12px; right: 12px; background: var(--paper); box-shadow: var(--lift) }
    .close:hover { background: var(--ground) !important }
    .modes { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); display: flex; padding: 4px; border-radius: 99px; background: var(--paper); box-shadow: var(--lift) }
    .modes button { min-height: 40px; padding: 0 14px; border-radius: 99px; font-weight: 600; font-size: .9rem }
    .modes .on { background: var(--ink); color: var(--on-ink) }
    .info { display: grid; gap: 20px; padding: 24px 22px 32px; align-content: start }
    h2 { font-size: clamp(1.7rem, 6vw, 2.5rem); margin-bottom: 8px }
    ol { display: grid; gap: 12px }
    li { display: grid; grid-template-columns: 26px 1fr; line-height: 1.4 }
    li .num { color: var(--ink-2) }
    .easier { min-height: 32px; font-weight: 700; text-decoration: underline; text-underline-offset: 4px }
    .avoid { padding: 12px 14px; border-radius: 12px; background: var(--ground) }
    dl { margin: 0; display: grid; gap: 8px }
    dl div { display: flex; justify-content: space-between; gap: 12px }
    dt { display: flex; align-items: center; gap: 8px } dd { margin: 0 }
    .btn { text-decoration: none }
    @media (min-width: 860px) {
      dialog { margin: auto; border-radius: 28px }
      .sheet { display: grid; grid-template-columns: 1.1fr 1fr }
      app-media { height: 100%; min-height: 520px; aspect-ratio: auto }
      .info { padding: 36px 32px }
    }`
})
export class ExerciseSheetComponent implements AfterViewInit {
  readonly store = inject(GymStore);
  readonly exercise = input.required<Exercise>();
  readonly mode = signal<'loop' | 'start' | 'end'>('loop');
  readonly profiles = PROFILES;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly easier = computed(() => { const id = this.exercise().easier; return id ? this.store.exercise(id) : null; });
  readonly video = computed(() => `https://www.youtube.com/results?search_query=${encodeURIComponent(this.exercise().name + ' técnica correcta')}`);

  ngAfterViewInit(): void { this.dialog().nativeElement.showModal(); }

  best(p: ProfileId): string {
    const ex = this.exercise(), logs = this.store.sessions().filter(s => s.profile === p && s.exercise === ex.name);
    if (!logs.length) return 'Sin registros';
    const top = logs.reduce((a, b) => b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a);
    return top.weight ? `${kg(top.weight)} × ${top.reps}` : `${top.reps} ${ex.unit}`;
  }
}
