import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { isValidEmail } from '../../core/format';
import { AuthShell } from '../../shared/auth-shell';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-forgot-password',
  imports: [RouterLink, Icon, AuthShell],
  templateUrl: './forgot-password.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPasswordPage {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly email = signal('');
  protected readonly attempted = signal(false);
  protected readonly sent = signal(false);
  protected readonly notFound = signal(false);

  protected readonly emailError = computed<string | null>(() => {
    const value = this.email().trim();
    if (!value) return 'Email address is required.';
    if (!isValidEmail(value)) return 'Enter a valid email address.';
    return null;
  });

  constructor() {
    inject(Title).setTitle('Forgot password — STRYDE');
    const prefill = inject(ActivatedRoute).snapshot.queryParamMap.get('email');
    if (prefill) this.email.set(prefill);
  }

  protected onInput(event: Event): void {
    this.email.set((event.target as HTMLInputElement).value);
    this.notFound.set(false);
  }

  protected showError(): boolean {
    return this.attempted() && !!this.emailError();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.attempted.set(true);
    this.notFound.set(false);
    if (this.emailError()) return;

    const email = this.email().trim().toLowerCase();
    if (!this.auth.hasAccount(email)) {
      this.notFound.set(true);
      this.toast.err('No account found with that email');
      return;
    }
    this.sent.set(true);
    this.toast.ok(`Reset link sent to ${email}`);
  }

  protected restart(): void {
    this.sent.set(false);
    this.attempted.set(false);
    this.notFound.set(false);
  }
}
