import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Footer } from './shared/footer';
import { Header } from './shared/header';
import { Toasts } from './shared/toasts';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, Toasts],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly router = inject(Router);

  protected readonly hideHeader = signal(false);
  protected readonly hideFooter = signal(false);

  constructor() {
    this.syncChrome();
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.syncChrome());
  }

  private syncChrome(): void {
    let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    let hideChrome = false;
    let hideFooter = false;
    while (route) {
      hideChrome = hideChrome || !!route.data['hideChrome'];
      hideFooter = hideFooter || !!route.data['hideFooter'];
      route = route.firstChild;
    }
    this.hideHeader.set(hideChrome);
    this.hideFooter.set(hideChrome || hideFooter);
  }
}
