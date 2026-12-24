import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="nf-page page-enter" aria-labelledby="nf-title">
      <div class="nf-watermark" aria-hidden="true">404</div>
      <div class="nf-inner">
        <div class="nf-code"><app-icon name="alert" /> Error 404 — off the track</div>
        <h1 id="nf-title">Lost your pace?</h1>
        <p>
          The page you're looking for doesn't exist, moved, or sold out faster than we could list it.
          Let's get you back to something you'll love.
        </p>
        <div class="es-actions">
          <a class="btn primary lg" routerLink="/">
            Back to home
            <app-icon name="arrow-right" />
          </a>
          <a class="btn outline lg" routerLink="/category/bestsellers">Shop best sellers</a>
          <a class="btn ghost lg" routerLink="/ai-stylist">Ask the AI stylist</a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundPage {
  constructor() {
    inject(Title).setTitle('Page not found — STRYDE');
  }
}
