import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { ToastService } from '../core/toast.service';
import { Icon } from './icon';

interface NavLink {
  label: string;
  path: string;
  sale?: boolean;
}

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './header.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  protected readonly cart = inject(CartService);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly menuOpen = signal(false);
  protected readonly searchOpen = signal(false);
  protected readonly term = signal('');

  protected readonly navLinks: NavLink[] = [
    { label: 'New arrivals', path: '/category/new' },
    { label: 'Women', path: '/category/women' },
    { label: 'Men', path: '/category/men' },
    { label: 'Kids', path: '/category/kids' },
    { label: 'Sport', path: '/category/sport' },
    { label: 'Sale', path: '/category/sale', sale: true },
  ];

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closePanels());
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closePanels();
  }

  protected onInput(event: Event): void {
    this.term.set((event.target as HTMLInputElement).value);
  }

  protected submitSearch(event: Event): void {
    event.preventDefault();
    const query = this.term().trim();
    if (!query) {
      this.toast.info('Type something to search for');
      return;
    }
    this.closePanels();
    void this.router.navigate(['/search'], { queryParams: { q: query } });
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
    if (this.menuOpen()) this.searchOpen.set(false);
  }

  protected toggleSearch(): void {
    this.searchOpen.update((open) => !open);
    if (this.searchOpen()) this.menuOpen.set(false);
  }

  protected closePanels(): void {
    this.menuOpen.set(false);
    this.searchOpen.set(false);
  }
}
