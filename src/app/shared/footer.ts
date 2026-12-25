import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="foot sfoot">
      <div class="sfoot-top">
        <a class="fbrand" routerLink="/" aria-label="STRYDE home">
          <b>STRYDE</b>
          <span>Own your pace.</span>
        </a>
        <div class="flinks">
          <a routerLink="/footer">Support</a>
          <a routerLink="/footer">Shipping &amp; returns</a>
          <a routerLink="/privacy">Privacy</a>
          <a routerLink="/terms">Terms</a>
        </div>
      </div>

      <div class="fcopy">
        <span class="fcopy-text">© 2026 STRYDE. All rights reserved.</span>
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
    </footer>
  `,
})
export class Footer {}
