import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

@Component({
  selector: 'app-auth-shell',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-page">
      <aside class="auth-left">
        <a class="auth-logo" routerLink="/" aria-label="STRYDE home">
          <span class="mark" aria-hidden="true"><i></i><i></i></span>STRYDE
        </a>
        <div class="auth-headline">{{ headline() }}</div>
        <p class="auth-sub">{{ sub() }}</p>
        <div class="auth-small">
          <span class="auth-copy">© 2026 STRYDE — OWN YOUR PACE</span>
          <span class="fcredits">
            <span>
              Built by
              <a
                class="fcredit-link"
                href="https://www.linkedin.com/in/ziadassahi/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ziad As-Sahi on LinkedIn (opens in a new tab)"
              >
                Ziad As-Sahi
                <app-icon name="linkedin" />
              </a>
            </span>
            <span class="fdot" aria-hidden="true">·</span>
            <span>
              Designed by
              <a
                class="fcredit-link"
                href="https://www.linkedin.com/in/eyadtamim/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Eyad Tamim on LinkedIn (opens in a new tab)"
              >
                Eyad Tamim
                <app-icon name="linkedin" />
              </a>
            </span>
          </span>
        </div>
      </aside>

      <section class="auth-right">
        <div class="auth-top">
          Need help?
          <a routerLink="/footer">Contact support</a>
        </div>
        <ng-content />
      </section>
    </div>
  `,
})
export class AuthShell {
  readonly headline = input.required<string>();
  readonly sub = input.required<string>();
}
