import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { isValidEmail } from '../../core/format';
import { startGuest } from '../../core/guest';
import { AuthShell } from '../../shared/auth-shell';
import { GoogleSignIn } from '../../shared/google-signin';
import { Icon } from '../../shared/icon';
import { User } from '../../models/models';

@Component({
  selector: 'app-login',
  imports: [RouterLink, Icon, AuthShell, GoogleSignIn],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);
  protected readonly remember = signal(true);
  protected readonly attempted = signal(false);
  protected readonly authError = signal('');
  protected readonly returnUrl = signal('/');

  protected readonly errors = computed(() => {
    const list: { email?: string; password?: string } = {};
    if (!this.email().trim()) list.email = 'Email address is required.';
    else if (!isValidEmail(this.email())) list.email = 'Enter a valid email address.';
    if (!this.password()) list.password = 'Password is required.';
    return list;
  });

  protected readonly hasErrors = computed(() => Object.keys(this.errors()).length > 0);

  constructor() {
    inject(Title).setTitle('Log in — STRYDE');

    const params = this.route.snapshot.queryParamMap;
    const prefill = params.get('email');
    if (prefill) this.email.set(prefill);
    this.returnUrl.set(this.sanitize(params.get('returnUrl')));
  }

  protected setEmail(event: Event): void {
    this.email.set((event.target as HTMLInputElement).value);
    this.authError.set('');
  }

  protected setPassword(event: Event): void {
    this.password.set((event.target as HTMLInputElement).value);
    this.authError.set('');
  }

  protected togglePassword(): void {
    this.showPassword.update((show) => !show);
  }

  protected setRemember(event: Event): void {
    this.remember.set((event.target as HTMLInputElement).checked);
  }

  protected show(field: 'email' | 'password'): boolean {
    return this.attempted() && !!this.errors()[field];
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.attempted.set(true);
    this.authError.set('');
    if (this.hasErrors()) return;

    this.auth.login(this.email(), this.password(), this.remember()).subscribe((result) => {
      if (!result.ok) {
        this.authError.set(result.error ?? 'Incorrect email or password.');
        this.toast.err(result.error ?? 'Incorrect email or password.');
        return;
      }
      const user = this.auth.user();
      this.toast.ok(`Welcome back, ${user?.firstName ?? 'friend'}!`);
      void this.router.navigateByUrl(this.landing());
    });
  }

  protected continueAsGuest(): void {
    startGuest();
    this.toast.info('Browsing as a guest');
    void this.router.navigateByUrl(this.returnUrl());
  }

  protected completeGoogle(user: User): void {
    this.toast.ok(`Welcome back, ${user.firstName || 'friend'}!`);
    void this.router.navigateByUrl(this.landing());
  }

  /** Admins go straight to the dashboard; everyone else keeps the returnUrl. */
  private landing(): string {
    const target = this.returnUrl();
    if (this.auth.isAdmin()) return target.startsWith('/admin') ? target : '/admin/dashboard';
    return target;
  }

  private sanitize(value: string | null): string {
    if (!value) return '/';
    if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
    return value;
  }
}
