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

type JoinField = 'firstName' | 'lastName' | 'email' | 'password';

interface JoinErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  terms?: string;
}

@Component({
  selector: 'app-join',
  imports: [RouterLink, Icon, AuthShell, GoogleSignIn],
  templateUrl: './join.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JoinPage {
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly terms = signal(false);
  protected readonly attempted = signal(false);
  protected readonly serverError = signal('');

  protected readonly errors = computed<JoinErrors>(() => {
    const list: JoinErrors = {};
    if (!this.firstName().trim()) list.firstName = 'First name is required.';
    if (!this.lastName().trim()) list.lastName = 'Last name is required.';
    if (!this.email().trim()) list.email = 'Email address is required.';
    else if (!isValidEmail(this.email())) list.email = 'Enter a valid email address.';
    const pwd = this.password();
    if (!pwd) list.password = 'Password is required.';
    else if (pwd.length < 8) list.password = 'Use at least 8 characters.';
    if (!this.terms()) list.terms = 'Please accept the Terms & Privacy Policy to join.';
    return list;
  });

  protected readonly hasErrors = computed(() => Object.keys(this.errors()).length > 0);

  constructor() {
    inject(Title).setTitle('Join STRYDE — STRYDE');
  }

  protected set(field: JoinField, event: Event): void {
    this[field].set((event.target as HTMLInputElement).value);
    if (field === 'email') this.serverError.set('');
  }

  protected setTerms(event: Event): void {
    this.terms.set((event.target as HTMLInputElement).checked);
  }

  protected show(field: keyof JoinErrors): boolean {
    return this.attempted() && !!this.errors()[field];
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.attempted.set(true);
    this.serverError.set('');
    if (this.hasErrors()) {
      this.toast.err('Please complete the highlighted fields');
      return;
    }
    this.auth
      .register({
        firstName: this.firstName().trim(),
        lastName: this.lastName().trim(),
        email: this.email().trim().toLowerCase(),
        password: this.password(),
      })
      .subscribe((result) => {
        if (!result.ok) {
          this.serverError.set(result.error ?? 'Something went wrong. Please try again.');
          this.toast.err(result.error ?? 'Something went wrong. Please try again.');
          return;
        }
        this.toast.ok(`Welcome to STRYDE, ${this.firstName().trim()}!`);
        void this.router.navigate(['/profile']);
      });
  }

  protected completeGoogle(user: User): void {
    this.toast.ok(`Welcome to STRYDE, ${user.firstName || 'friend'}!`);
    void this.router.navigateByUrl('/profile');
  }
}
