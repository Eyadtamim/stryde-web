import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { AuthShell } from '../../shared/auth-shell';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-reset-password',
  imports: [RouterLink, Icon, AuthShell],
  templateUrl: './reset-password.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResetPasswordPage {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly email = signal('');
  protected readonly code = signal('');
  protected readonly validLink = signal(true);
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly showPassword = signal(false);
  protected readonly showConfirm = signal(false);
  protected readonly attempted = signal(false);

  protected readonly hasLength = computed(() => this.password().length >= 8);
  protected readonly hasNumber = computed(() => /\d/.test(this.password()));
  protected readonly hasSymbol = computed(() => /[^A-Za-z0-9\s]/.test(this.password()));
  protected readonly strong = computed(() => this.hasLength() && this.hasNumber() && this.hasSymbol());

  protected readonly passwordError = computed<string | null>(() => {
    if (!this.password()) return 'New password is required.';
    if (!this.strong()) return 'Your password does not meet all three rules yet.';
    return null;
  });

  protected readonly confirmError = computed<string | null>(() => {
    if (!this.confirm()) return 'Please confirm your new password.';
    if (this.confirm() !== this.password()) return 'Passwords do not match.';
    return null;
  });

  constructor() {
    inject(Title).setTitle('Reset password — STRYDE');
    const email = (this.route.snapshot.queryParamMap.get('email') ?? '').trim().toLowerCase();
    const code = (this.route.snapshot.queryParamMap.get('code') ?? '').trim();
    this.email.set(email);
    this.code.set(code);
    this.validLink.set(!!email && code.length === 6);
  }

  protected setPassword(event: Event): void {
    this.password.set((event.target as HTMLInputElement).value);
  }

  protected setConfirm(event: Event): void {
    this.confirm.set((event.target as HTMLInputElement).value);
  }

  protected togglePassword(): void {
    this.showPassword.update((show) => !show);
  }

  protected toggleConfirm(): void {
    this.showConfirm.update((show) => !show);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.attempted.set(true);
    if (this.passwordError() || this.confirmError()) {
      this.toast.err('Please fix the highlighted fields');
      return;
    }
    this.auth.resetPassword(this.email(), this.code(), this.password()).subscribe((result) => {
      if (!result.ok) {
        this.validLink.set(false);
        this.toast.err(result.error ?? 'We could not reset your password.');
        return;
      }
      this.toast.ok('Password updated — log in with your new password');
      void this.router.navigate(['/login'], { queryParams: { email: this.email() } });
    });
  }
}
