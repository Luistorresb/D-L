import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GymStore } from '../core/gym-store';
import { SupabaseService } from '../core/supabase.service';
import { ExerciseMediaComponent } from '../ui/exercise-media.component';

@Component({
  selector: 'app-auth', standalone: true, imports: [FormsModule, ExerciseMediaComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="half" data-p="mujer"><app-media [exercise]="store.exercise('hip-thrust')" /><span class="display" aria-hidden="true">D</span></div>
    <div class="half" data-p="hombre"><app-media [exercise]="store.exercise('swing')" /><span class="display" aria-hidden="true">L</span></div>
    <main>
      <h1 class="display">{{ mode() === 'register' ? 'Entrenen juntos' : 'Hola de nuevo' }}</h1>
      <p class="muted">{{ mode() === 'register' ? 'Una sola cuenta para los dos. Cada uno con su meta.' : 'Entren con la cuenta del equipo.' }}</p>
      <form (ngSubmit)="submit()">
        <label class="field">Correo electrónico<input type="email" name="email" [(ngModel)]="email" autocomplete="email" required></label>
        <label class="field">Contraseña<input [type]="show() ? 'text' : 'password'" name="password" [(ngModel)]="password" [attr.autocomplete]="mode() === 'register' ? 'new-password' : 'current-password'" required></label>
        <label class="show"><input type="checkbox" name="show" [ngModel]="show()" (ngModelChange)="show.set($event)"> Mostrar contraseña</label>
        @if (message()) { <p class="message" role="alert">{{ message() }}</p> }
        <button class="btn" type="submit" [disabled]="busy()">{{ busy() ? 'Un momento' : mode() === 'register' ? 'Crear cuenta' : 'Iniciar sesión' }}</button>
      </form>
      <button class="switch" (click)="toggle()">{{ mode() === 'register' ? 'Ya tenemos cuenta' : 'Crear una cuenta nueva' }}</button>
    </main>`,
  styles: `
    :host { position: relative; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr auto; min-height: 100dvh }
    .half { position: relative; min-height: 34dvh; background: var(--c); overflow: hidden; animation: in .9s var(--out) both }
    .half[data-p=mujer] { --from: -100% } .half[data-p=hombre] { --from: 100% }
    @keyframes in { from { transform: translateY(var(--from)) } }
    .half app-media { position: absolute; inset: 0; background: none; mix-blend-mode: luminosity; opacity: .55 }
    .half span { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: clamp(8rem, 30vw, 24rem); font-stretch: 150%; color: var(--on) }
    main { grid-column: 1 / -1; padding: 32px 22px 36px; background: var(--paper); box-shadow: var(--lift) }
    h1 { font-size: clamp(2.1rem, 8vw, 3rem); margin-bottom: 10px }
    form { display: grid; gap: 16px; margin: 24px 0 12px }
    .show { display: flex; align-items: center; gap: 10px; min-height: 32px } .show input { width: 20px; height: 20px; accent-color: var(--ink) }
    .message { padding: 12px 14px; border-radius: 12px; background: #3a2230 }
    .switch { min-height: 44px; width: 100%; font-weight: 600; text-decoration: underline; text-underline-offset: 4px }
    @media (min-width: 800px) {
      :host { grid-template-rows: 1fr; place-items: stretch }
      .half { min-height: 100dvh }
      main { position: absolute; left: 50%; top: 50%; translate: -50% -50%; width: 420px; padding: 40px; border-radius: 28px }
      .half[data-p=mujer] span { left: 26% } .half[data-p=hombre] span { left: 74% }
    }`
})
export class AuthComponent {
  readonly store = inject(GymStore);
  private readonly supabase = inject(SupabaseService);
  readonly mode = signal<'login' | 'register'>(localStorage.getItem('gymdl-registered-email') ? 'login' : 'register');
  readonly message = signal('');
  readonly busy = signal(false);
  readonly show = signal(false);
  email = '';
  password = '';

  toggle(): void { this.mode.update(m => m === 'login' ? 'register' : 'login'); this.message.set(''); }

  async submit(): Promise<void> {
    this.message.set('');
    const email = this.email.trim().toLowerCase(), register = this.mode() === 'register';
    if (!email || !this.password) { this.message.set('Escribe tu correo y tu contraseña.'); return; }
    if (register && this.password.length < 8) { this.message.set('Usa una contraseña de al menos 8 caracteres.'); return; }
    this.busy.set(true);
    try {
      const { data, error } = register ? await this.supabase.signUp(email, this.password) : await this.supabase.signIn(email, this.password);
      if (error) { this.message.set(this.explain(error.message)); return; }
      this.password = '';
      if (!data.session) { this.mode.set('login'); this.message.set('Cuenta creada. Confirma tu correo y luego inicia sesión.'); return; }
      await this.store.activate(data.session.user.id, email);
    } catch { this.message.set('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.'); }
    finally { this.busy.set(false); }
  }

  private explain(message: string): string {
    if (/invalid login credentials/i.test(message)) return 'El correo o la contraseña no coinciden.';
    if (/already registered/i.test(message)) return 'Este correo ya tiene cuenta. Inicia sesión.';
    if (/email not confirmed/i.test(message)) return 'Confirma tu correo desde el enlace que te enviamos.';
    if (/password should be at least/i.test(message)) return 'Usa una contraseña de al menos 8 caracteres.';
    return message;
  }
}
