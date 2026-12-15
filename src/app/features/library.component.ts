import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { GymStore } from '../core/gym-store';
import { MUSCLES } from '../core/library';
import { Exercise } from '../core/models';
import { ExerciseMediaComponent } from '../ui/exercise-media.component';
import { IconComponent } from '../ui/icon.component';

const plain = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

@Component({
  selector: 'app-library', standalone: true, imports: [ExerciseMediaComponent, IconComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page">
      <div class="page-head">
        <div><h1 class="display">Ejercicios</h1><p>Cada foto muestra el movimiento completo. Tócala para ver los pasos.</p></div>
        <label class="search"><app-icon name="search" /><span class="sr">Buscar ejercicio</span><input type="search" placeholder="Buscar ejercicio" [value]="query()" (input)="query.set($any($event.target).value)"></label>
      </div>
      <div class="chips" role="group" aria-label="Grupo muscular">
        <button [class.on]="!muscle()" (click)="muscle.set('')">Todos</button>
        @for (m of muscles; track m) { <button [class.on]="muscle() === m" (click)="muscle.set(m)">{{ m }}</button> }
      </div>
      <ul class="grid">
        @for (ex of list(); track ex.id) {
          <li>
            <button class="item" (click)="store.detail.set(ex)">
              <app-media [exercise]="ex" /><b>{{ ex.name }}</b><span class="muted">{{ ex.muscle }}</span>
            </button>
            @if (ex.custom) { <button class="icon-btn del" (click)="remove(ex)" [attr.aria-label]="'Eliminar ' + ex.name"><app-icon name="trash" /></button> }
          </li>
        } @empty { <li class="none">No hay ejercicios con esa búsqueda. Puedes agregarlo abajo.</li> }
      </ul>
      <form class="add" (submit)="$event.preventDefault(); add(name, group)">
        <h2 class="display h2">Agregar uno propio</h2>
        <label class="field">Nombre<input #name maxlength="60" required></label>
        <label class="field">Grupo muscular<select #group>@for (m of muscles; track m) { <option>{{ m }}</option> }</select></label>
        <button class="btn">Agregar</button>
      </form>
    </main>`,
  styles: `
    .search { display: flex; align-items: center; gap: 10px; width: min(340px, 100%); height: 50px; padding: 0 16px; border-radius: 99px; background: var(--paper); box-shadow: var(--lift) }
    .search:focus-within { outline: 2px solid var(--ink) }
    .search input { flex: 1; min-width: 0; border: 0; background: none; outline: none }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(155px, 1fr)); gap: 22px 14px }
    li { position: relative } .none { grid-column: 1 / -1 }
    .item { display: grid; width: 100%; text-align: left; align-content: start }
    .item b { margin-top: 10px; line-height: 1.2 } .item span { font-size: .9rem }
    .item app-media { aspect-ratio: 4 / 3; width: 100%; border-radius: 18px; transition: border-radius .4s var(--out), transform .4s var(--out) }
    .item:hover app-media { border-radius: 36px; transform: scale(.98) }
    .del { position: absolute; top: 6px; right: 6px; background: var(--paper); box-shadow: var(--lift) }
    .add { display: grid; gap: 14px; padding: 24px 20px; border-radius: 24px; background: var(--paper); box-shadow: var(--lift) }
    @media (min-width: 900px) {
      .grid { grid-template-columns: repeat(4, 1fr); gap: 34px 22px }
      .add { grid-template-columns: 1.2fr 1.4fr 1fr auto; align-items: end; padding: 32px }
    }`
})
export class LibraryComponent {
  readonly store = inject(GymStore);
  readonly muscles = MUSCLES;
  readonly query = signal('');
  readonly muscle = signal('');
  readonly list = computed(() => this.store.library().filter(e => (!this.muscle() || e.muscle === this.muscle()) && plain(`${e.name} ${e.muscle} ${e.equipment}`).includes(plain(this.query().trim()))));

  add(name: HTMLInputElement, group: HTMLSelectElement): void {
    const value = name.value.trim();
    if (!value) return;
    if (!this.store.addExercise(value, group.value)) { this.store.notify('Ya existe un ejercicio con ese nombre'); return; }
    name.value = '';
    this.store.notify(`${value} agregado. Ya pueden ponerlo en la semana.`);
  }
  remove(ex: Exercise): void {
    if (confirm(`¿Eliminar "${ex.name}"? También se quita del plan. El historial se conserva.`)) this.store.removeExercise(ex.id);
  }
}
