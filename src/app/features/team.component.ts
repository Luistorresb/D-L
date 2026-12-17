import { ChangeDetectionStrategy, Component, inject, input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GymStore } from '../core/gym-store';
import { PROFILES, Team } from '../core/models';
import { IconComponent } from '../ui/icon.component';

@Component({
  selector: 'app-team', standalone: true, imports: [FormsModule, IconComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page">
      <div class="page-head"><div>
        <h1 class="display">{{ setup() ? '¿Quiénes son?' : 'El equipo' }}</h1>
        <p>{{ setup() ? 'Con sus nombres y metas, cada color de la app es de uno de ustedes.' : 'Una sola cuenta, dos metas.' }}</p>
      </div></div>
      <form (ngSubmit)="save()">
        <div class="cards">
          @for (p of profiles; track p) {
            <fieldset [attr.data-p]="p">
              <legend class="sr">{{ p === 'mujer' ? 'Integrante 1' : 'Integrante 2' }}</legend>
              <span class="letter display" aria-hidden="true">{{ (team.names[p] || (p === 'mujer' ? 'E' : 'É')).charAt(0) }}</span>
              <label>{{ p === 'mujer' ? 'Nombre del integrante 1' : 'Nombre del integrante 2' }}<input [name]="'n' + p" [(ngModel)]="team.names[p]" maxlength="24" autocomplete="off" required></label>
              <label>Meta<input [name]="'g' + p" [(ngModel)]="team.goals[p]" maxlength="60" autocomplete="off"></label>
            </fieldset>
          }
        </div>
        <button class="btn">{{ setup() ? 'Empezar' : 'Guardar cambios' }}</button>
      </form>
      @if (!setup()) {
        <section class="more">
          <button class="btn ghost" (click)="restore()"><app-icon name="undo" />Restaurar el plan de hipertrofia</button>
          <button class="btn ghost" (click)="store.logout()"><app-icon name="logout" />Cerrar sesión</button>
        </section>
      }
    </main>`,
  styles: `
    form { display: grid; gap: 20px; justify-items: start }
    .cards { display: grid; width: 100%; border-radius: 28px; overflow: hidden }
    fieldset { position: relative; display: grid; gap: 16px; padding: 28px 22px; background: var(--c); color: var(--on); overflow: hidden }
    .letter { position: absolute; right: -2%; top: 50%; transform: translateY(-50%); font-size: 15rem; font-stretch: 150%; opacity: .16; pointer-events: none }
    label { position: relative; display: grid; gap: 2px; font-weight: 650 }
    input { width: 100%; height: 52px; border: 0; border-bottom: 2px solid color-mix(in srgb, var(--on) 45%, transparent); border-radius: 0; background: none; font-size: 1.35rem; font-weight: 650 }
    input:focus { outline: none; border-color: var(--on) }
    .more { display: flex; flex-wrap: wrap; gap: 10px }
    @media (min-width: 900px) { .cards { grid-template-columns: 1fr 1fr } fieldset { padding: 56px 48px; gap: 28px } input { font-size: 1.6rem } .letter { font-size: 24rem } }`
})
export class TeamComponent implements OnInit {
  readonly store = inject(GymStore);
  readonly setup = input(false);
  readonly profiles = PROFILES;
  team!: Team;

  ngOnInit(): void { this.team = structuredClone(this.store.team()); }

  save(): void {
    for (const p of PROFILES) { this.team.names[p] = this.team.names[p].trim(); this.team.goals[p] = this.team.goals[p].trim(); }
    if (!this.team.names.mujer || !this.team.names.hombre) { this.store.notify('Faltan los nombres de los dos'); return; }
    this.store.saveTeam(structuredClone(this.team));
    this.store.notify('Equipo guardado');
  }
  restore(): void {
    if (confirm('¿Volver al plan de hipertrofia de 6 días? Se pierden los cambios que hicieron en la semana. El historial y el día de descanso se conservan.')) this.store.restorePlan();
  }
}
