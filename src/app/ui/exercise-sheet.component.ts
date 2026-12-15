import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { embed, thumb, youtubeId } from '../core/videos';
import { kg } from '../core/format';
import { GymStore } from '../core/gym-store';
import { Exercise, PROFILES, ProfileId } from '../core/models';
import { ExerciseMediaComponent } from './exercise-media.component';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-exercise-sheet', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ExerciseMediaComponent, IconComponent],
  template: `
    <dialog #dialog (close)="store.detail.set(null)" (click)="closeOutside($event, dialog)" [attr.aria-label]="exercise().name">
      <div class="sheet">
        <div class="stage" [class.watching]="mode() === 'video'">
          @if (mode() === 'video') {
            <div class="vid">
              @if (vid(); as id) {
                @if (playing()) {
                  <iframe [src]="player()" title="Video de la técnica" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
                } @else {
                  <button class="poster neon" (click)="playing.set(true)" [attr.aria-label]="'Reproducir video de ' + exercise().name">
                    <img [src]="thumb(id)" alt="" loading="lazy">
                    <span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.500v13l11-6.500z" /></svg></span>
                    <span class="cap"><span class="tag">Video de técnica</span><b>Tócalo para verlo aquí</b></span>
                  </button>
                }
              } @else {
                <div class="empty">
                  <span class="big" aria-hidden="true">🎬</span>
                  <b>Aún no hay video para {{ exercise().name.toLowerCase() }}</b>
                  <ol class="how"><li><span>1</span>Busca uno en YouTube</li><li><span>2</span>Copia el enlace</li><li><span>3</span>Pégalo abajo y queda para los dos</li></ol>
                  <a class="btn ghost" [href]="search()" target="_blank" rel="noopener"><app-icon name="search" />Buscar en YouTube</a>
                </div>
              }
            </div>
          } @else {
            <app-media [exercise]="exercise()" [mode]="$any(mode())" />
          }
          <button class="icon-btn close" (click)="dialog.close()" aria-label="Cerrar"><app-icon name="x" /></button>
          @if (!exercise().custom) {
            <div class="modes" role="group" aria-label="Ver movimiento">
              <button [class.on]="mode() === 'start'" (click)="mode.set('start')">Inicio</button>
              <button [class.on]="mode() === 'loop'" (click)="mode.set('loop')">Movimiento</button>
              <button [class.on]="mode() === 'end'" (click)="mode.set('end')">Final</button>
              <button class="v" [class.on]="mode() === 'video'" (click)="mode.set('video')"><i [class.has]="vid()"></i>Video</button>
            </div>
          } @else {
            <div class="modes" role="group" aria-label="Ver movimiento">
              <button [class.on]="mode() !== 'video'" (click)="mode.set('loop')">Ficha</button>
              <button class="v" [class.on]="mode() === 'video'" (click)="mode.set('video')"><i [class.has]="vid()"></i>Video</button>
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
          <section class="vbox" aria-label="Video de la técnica">
            <div class="vhead">
              <span class="tag">Video de la técnica</span>
              @if (vid() && !editing()) { <button class="link" (click)="editing.set(true)">Cambiar</button> }
            </div>
            @if (!vid() || editing()) {
              <form (submit)="$event.preventDefault(); save()">
                <input [value]="link()" (input)="link.set($any($event.target).value); bad.set(false)" inputmode="url" placeholder="Pega aquí el enlace de YouTube" aria-label="Enlace del video de YouTube">
                <button class="btn" [disabled]="!link().trim()">Guardar</button>
              </form>
              @if (bad()) { <p class="bad" role="alert">Ese enlace no parece de YouTube. Copia el enlace del video y pégalo otra vez.</p> }
              <div class="row">
                <a class="link" [href]="search()" target="_blank" rel="noopener">Buscar en YouTube ↗</a>
                @if (vid()) { <button class="link" (click)="remove()">Quitar video</button> }
                @if (editing()) { <button class="link" (click)="editing.set(false)">Cancelar</button> }
              </div>
            } @else {
              <button class="btn watch" (click)="watch()"><app-icon name="play" />Ver el video aquí</button>
            }
          </section>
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
    .modes .v { display: inline-flex; align-items: center; gap: 6px }
    .modes .v i { width: 7px; height: 7px; border-radius: 50%; background: var(--ink-2) }
    .modes .v i.has { background: #ff3b5c; box-shadow: 0 0 8px #ff3b5c; animation: rec 1.4s ease-in-out infinite }
    @keyframes rec { 50% { opacity: .35 } }
    .watching .modes { top: 12px; bottom: auto; left: 12px; transform: none }
    .vid { display: grid; place-items: center; min-height: 100%; padding: 66px 12px 16px; background: radial-gradient(120% 80% at 50% 0%, color-mix(in srgb, var(--ella) 18%, transparent), transparent 60%), #07080c }
    .vid iframe, .poster { width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 18px; background: #000; animation: vin .5s var(--out) both }
    @keyframes vin { from { opacity: 0; transform: scale(.96) } }
    .poster { position: relative; overflow: hidden; padding: 0; color: #fff }
    .poster img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .8s var(--out), filter .4s }
    .poster:hover img { transform: scale(1.05) }
    .poster::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, transparent 40%, rgba(0, 0, 0, .75)) }
    .play { position: absolute; left: 50%; top: 45%; z-index: 2; display: grid; place-items: center; width: 74px; height: 74px; margin: -37px 0 0 -37px; border-radius: 50%; background: rgba(255, 255, 255, .92); box-shadow: 0 0 0 0 rgba(255, 255, 255, .5); animation: ping 1.8s ease-out infinite; transition: transform .3s var(--spring) }
    .poster:active .play { transform: scale(.88) }
    .play svg { width: 34px; height: 34px; margin-left: 4px; fill: #0a0b10 }
    @keyframes ping { 0% { box-shadow: 0 0 0 0 rgba(255, 255, 255, .5) } 100% { box-shadow: 0 0 0 22px rgba(255, 255, 255, 0) } }
    .cap { position: absolute; left: 14px; bottom: 12px; z-index: 2; display: grid; gap: 2px; text-align: left }
    .cap .tag { color: rgba(255, 255, 255, .8) } .cap .tag::before { background: #ff3b5c; box-shadow: 0 0 8px #ff3b5c }
    .empty { display: grid; justify-items: center; gap: 10px; max-width: 340px; color: #f3f4f7; text-align: center }
    .empty .big { font-size: 2.6rem; animation: vin .6s var(--spring) both }
    .how { display: grid; gap: 6px; text-align: left; font-size: .9rem; color: #c9ccd4 }
    .how li { display: flex; align-items: center; gap: 10px; grid-template-columns: none }
    .how span { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: rgba(255, 255, 255, .12); font-size: .75rem; font-weight: 800 }
    .empty .btn.ghost { color: #f3f4f7; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .25); background: rgba(255, 255, 255, .06) }
    .vbox { display: grid; gap: 10px; padding: 14px; border-radius: 18px; background: var(--paper-2); box-shadow: var(--lift) }
    .vhead { display: flex; align-items: center; justify-content: space-between }
    .vbox form { display: flex; gap: 8px }
    .vbox input { flex: 1; min-width: 0; height: 46px; padding: 0 14px; border: 1px solid var(--edge-hi); border-radius: 14px; background: var(--paper); font-size: .95rem }
    .vbox input:focus { outline: none; border-color: var(--ella); box-shadow: 0 0 0 4px color-mix(in srgb, var(--ella) 22%, transparent) }
    .row { display: flex; flex-wrap: wrap; gap: 6px 16px }
    .link { min-height: 36px; font-weight: 700; font-size: .9rem; color: var(--ink); text-decoration: underline; text-underline-offset: 4px }
    .bad { color: #ff5c7a; font-weight: 650; font-size: .88rem }
    .watch { width: 100% }
    @media (min-width: 860px) {
      dialog { margin: auto; border-radius: 28px }
      .sheet { display: grid; grid-template-columns: 1.1fr 1fr }
      app-media { height: 100%; min-height: 520px; aspect-ratio: auto }
      .vid { aspect-ratio: auto; height: 100%; min-height: 520px; padding: 70px 22px 22px }
      .info { padding: 36px 32px }
    }`
})
export class ExerciseSheetComponent implements AfterViewInit {
  readonly store = inject(GymStore);
  readonly exercise = input.required<Exercise>();
  readonly mode = signal<'loop' | 'start' | 'end' | 'video'>('loop');
  readonly profiles = PROFILES;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly easier = computed(() => { const id = this.exercise().easier; return id ? this.store.exercise(id) : null; });
  /** Cierra al tocar fuera de la ficha. No devuelve nada: si devolviera false, Angular bloquearía el clic (y los enlaces no abrirían). */
  closeOutside(event: MouseEvent, dialog: HTMLDialogElement): void { if (event.target === dialog) dialog.close(); }
  readonly search = computed(() => `https://www.youtube.com/results?search_query=${encodeURIComponent(this.exercise().name + ' técnica correcta')}`);
  private readonly sanitizer = inject(DomSanitizer);
  readonly thumb = thumb;
  readonly vid = computed(() => this.store.videoOf(this.exercise()));
  readonly player = computed(() => this.sanitizer.bypassSecurityTrustResourceUrl(embed(this.vid())));
  readonly playing = signal(false);
  readonly editing = signal(false);
  readonly link = signal('');
  readonly bad = signal(false);

  constructor() {
    // Al cambiar de ejercicio o de vista, el video se detiene y vuelve a la portada.
    effect(() => { this.exercise(); this.mode(); untracked(() => this.playing.set(false)); });
  }
  watch(): void { this.mode.set('video'); this.playing.set(true); this.dialog().nativeElement.scrollTo({ top: 0, behavior: 'smooth' }); }
  save(): void {
    const id = youtubeId(this.link());
    if (!id) { this.bad.set(true); return; }
    this.store.setVideo(this.exercise(), id);
    this.link.set(''); this.editing.set(false);
    this.store.notify('Video guardado para los dos 🎬');
    this.watch();
  }
  remove(): void { this.store.setVideo(this.exercise(), ''); this.editing.set(false); this.mode.set('loop'); }

  ngAfterViewInit(): void { this.dialog().nativeElement.showModal(); }

  best(p: ProfileId): string {
    const ex = this.exercise(), logs = this.store.sessions().filter(s => s.profile === p && s.exercise === ex.name);
    if (!logs.length) return 'Sin registros';
    const top = logs.reduce((a, b) => b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a);
    return top.weight ? `${kg(top.weight)} × ${top.reps}` : `${top.reps} ${ex.unit}`;
  }
}
