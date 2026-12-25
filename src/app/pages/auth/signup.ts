import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { isValidEmail } from '../../core/format';
import { AuthShell } from '../../shared/auth-shell';
import { GoogleSignIn } from '../../shared/google-signin';
import { Icon } from '../../shared/icon';
import { User } from '../../models/models';

type SignupField = 'firstName' | 'lastName' | 'email' | 'password';

interface SignupErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  terms?: string;
}

@Component({
  selector: 'app-signup',
  imports: [RouterLink, Icon, AuthShell, GoogleSignIn],
  templateUrl: './signup.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignupPage {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);
  protected readonly terms = signal(false);
  protected readonly attempted = signal(false);
  protected readonly duplicateEmail = signal(false);

  protected readonly errors = computed<SignupErrors>(() => {
    const list: SignupErrors = {};
    if (!this.firstName().trim()) list.firstName = 'First name is required.';
    if (!this.lastName().trim()) list.lastName = 'Last name is required.';
    if (!this.email().trim()) list.email = 'Email address is required.';
    else if (!isValidEmail(this.email())) list.email = 'Enter a valid email address.';
    const pwd = this.password();
    if (!pwd) list.password = 'Password is required.';
    else if (pwd.length < 8) list.password = 'Use at least 8 characters.';
    if (!this.terms()) list.terms = 'Please accept the Terms & Privacy Policy to continue.';
    return list;
  });

  protected readonly hasErrors = computed(() => Object.keys(this.errors()).length > 0);

  constructor() {
    inject(Title).setTitle('Sign up — STRYDE');
  }

  protected set(field: SignupField, event: Event): void {
    this[field].set((event.target as HTMLInputElement).value);
    if (field === 'email') this.duplicateEmail.set(false);
  }

  protected setTerms(event: Event): void {
    this.terms.set((event.target as HTMLInputElement).checked);
  }

  protected togglePassword(): void {
    this.showPassword.update((show) => !show);
  }

  protected show(field: keyof SignupErrors): boolean {
    return this.attempted() && !!this.errors()[field];
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.attempted.set(true);
    this.duplicateEmail.set(false);
    if (this.hasErrors()) {
      this.toast.err('Please complete the highlighted fields');
      return;
    }
    const email = this.email().trim().toLowerCase();
    this.auth
      .register({
        firstName: this.firstName().trim(),
        lastName: this.lastName().trim(),
        email,
        password: this.password(),
      })
      .subscribe((result) => {
        if (!result.ok) {
          this.duplicateEmail.set(true);
          this.toast.err(result.error ?? 'Something went wrong. Please try again.');
          return;
        }
        this.toast.ok(`Account created — welcome to STRYDE, ${this.firstName().trim()}!`);
        void this.router.navigate(['/profile']);
      });
  }

  protected completeGoogle(user: User): void {
    this.toast.ok(`Welcome to STRYDE, ${user.firstName || 'friend'}!`);
    void this.router.navigateByUrl('/profile');
  }
}
