import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { User } from '../../models/models';
import { AuthShell } from '../../shared/auth-shell';
import { GoogleSignIn } from '../../shared/google-signin';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-welcome',
  imports: [RouterLink, Icon, AuthShell, GoogleSignIn],
  templateUrl: './welcome.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomePage {
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  constructor() {
    inject(Title).setTitle('Welcome — STRYDE');
  }

  protected completeGoogle(user: User): void {
    this.toast.ok(`Signed in as ${user.firstName} ${user.lastName}`.trim() + ' with Google');
    void this.router.navigateByUrl('/profile');
  }
}
