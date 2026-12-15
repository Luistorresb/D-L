import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { GymStore } from '../core/gym-store';
import { dayKey } from '../core/state';
import { PLACE, TRIP_DATE, flirt } from '../core/trip';
import { IconComponent } from '../ui/icon.component';
import { SeaComponent, skyNow } from '../ui/sea.component';

/** La postal del viaje: cuenta regresiva, mar para tocar y un mensaje coqueto distinto en cada toque. */
@Component({
  selector: 'app-trip', standalone: true, imports: [SeaComponent, IconComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog [class.day]="sky === 'day'" (close)="closed.emit(start)" aria-labelledby="trip-title">
      <app-sea [names]="[store.name('mujer'), store.name('hombre')]" [near]="store.closeness()" [sky]="sky" (touched)="more()" />
      <div class="top">
        <h2 class="display" id="trip-title" tabindex="-1" autofocus>{{ info().there ? '¡Llegamos a ' + place + '!' : 'Recuerda ese viaje a ' + place }}</h2>
        @if (info().days) { <p class="count"><b class="num">{{ info().days }}</b>{{ info().unit }}</p> } @else { <p class="count">{{ info().text }}</p> }
        <div class="say" role="status">
          @for (text of [message()]; track text) { <p>{{ text }}</p> }
        </div>
        <button class="again" (click)="more()">Dime otra cosa bonita</button>
      </div>
      <div class="bottom">
        @if (hasTraining()) { <button class="go" (click)="begin(dialog)">{{ begun() ? 'Seguir entrenando' : 'A ponernos firmes' }}<app-icon name="right" /></button> }
        <div class="links">
          <label>Viajamos el<input type="date" [min]="today()" [value]="store.trip().date || tripDate" (change)="setDate($any($event.target).value)"></label>
          <button (click)="dialog.close()">Ver el plan</button>
        </div>
      </div>
    </dialog>`,
  styles: `
    dialog { width: 100vw; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; background: #060a20; color: #fff }
    dialog.day { color: #08233a }
    dialog[open] { animation: rise 1s var(--out) }
    @keyframes rise { from { clip-path: circle(0 at 72% 46%) } to { clip-path: circle(150% at 72% 46%) } }
    app-sea { position: absolute; inset: 0 }
    .top { position: relative; display: grid; justify-items: start; gap: 12px; width: min(760px, 100%); margin: 0 auto; padding: calc(26px + env(safe-area-inset-top)) 22px 0; pointer-events: none }
    .top > * { animation: in .8s .25s var(--out) both }
    h2 { font-size: clamp(2.1rem, 10vw, 4.6rem); outline: none }
    .count { display: flex; align-items: baseline; gap: 10px; font-weight: 700; animation-delay: .4s }
    .count b { font-size: clamp(2.6rem, 12vw, 4.4rem); line-height: 1 }
    .say { min-height: 4.1em; max-width: 30ch; font-size: 1.15rem; font-weight: 650; line-height: 1.35; animation-delay: .55s }
    .say p { animation: in .55s var(--out) both }
    .again { min-height: 44px; font-weight: 700; text-decoration: underline; text-underline-offset: 5px; pointer-events: auto; animation-delay: .7s }
    @keyframes in { from { transform: translateY(22px); opacity: 0 } }
    .bottom { position: absolute; inset: auto 0 0; display: grid; gap: 4px; width: min(760px, 100%); margin: 0 auto; padding: 0 18px calc(8px + env(safe-area-inset-bottom)); color: #08233a }
    .go { display: flex; align-items: center; justify-content: center; gap: 12px; min-height: 60px; border-radius: 22px; background: #08233a; color: #fff; font-weight: 700; font-size: 1.15rem; transition: transform .2s var(--out) }
    .go:active { transform: scale(.97) }
    .links { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 44px; font-weight: 650; font-size: .92rem }
    .links button { min-height: 44px; text-decoration: underline; text-underline-offset: 4px }
    label { display: flex; align-items: center; gap: 6px }
    input { height: 44px; max-width: 136px; padding: 0; border: 0; background: none; color: inherit; font-weight: 700; color-scheme: light }
    :focus-visible { outline-color: currentColor }
    @media (max-height: 700px) { .top { gap: 6px; padding-top: 16px } h2 { font-size: 1.9rem } .count b { font-size: 2.2rem } .say { font-size: 1rem; min-height: 2.8em; max-width: 36ch } }
    @media (max-width: 899px) and (max-height: 480px) { dialog { overflow: auto } .say { min-height: 0 } .bottom { position: relative; margin-top: 12px; color: #fff } }`
})
export class TripComponent implements AfterViewInit {
  readonly store = inject(GymStore);
  /** `true` si quieren empezar a entrenar de una vez. */
  readonly closed = output<boolean>();
  readonly place = PLACE;
  readonly tripDate = TRIP_DATE;
  readonly sky = skyNow();
  readonly info = this.store.tripInfo;
  readonly today = computed(() => dayKey(this.store.today()));
  readonly hasTraining = computed(() => this.store.days()[this.store.todayIndex()].stations.length > 0);
  readonly begun = computed(() => this.store.closeness() > 0);
  private readonly turn = signal(this.store.today().getDate());
  readonly message = computed(() => {
    const me = this.store.me(), p = me === 'mujer' || me === 'hombre' ? me : 'mujer';
    return flirt(this.store.voice(p), p !== me, this.turn());
  });
  start = false;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ngAfterViewInit(): void { this.dialog().nativeElement.showModal(); }
  more(): void { this.turn.update(n => n + 1); }
  begin(dialog: HTMLDialogElement): void { this.start = true; dialog.close(); }
  setDate(date: string): void {
    this.store.saveTrip(date);
    if (date) this.store.notify('Fecha guardada para los dos');
  }
}
