import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { isValidEmail } from '../../core/format';
import { readStorage, writeStorage } from '../../core/storage';
import { Icon } from '../../shared/icon';

interface FooterLink {
  label: string;
  path?: string;
  action?: 'support' | 'shipping' | 'size-guide' | 'contact';
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const NEWSLETTER_KEY = 'stryde.newsletter.v1';

@Component({
  selector: 'app-footer-page',
  imports: [RouterLink, Icon],
  templateUrl: './footer-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterPage {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly email = signal('');
  protected readonly subscribedEmail = signal(readStorage<string>(NEWSLETTER_KEY, ''));
  protected readonly attempted = signal(false);

  protected readonly columns: FooterColumn[] = [
    {
      title: 'Shop',
      links: [
        { label: 'New arrivals', path: '/category/new' },
        { label: 'Women', path: '/category/women' },
        { label: 'Men', path: '/category/men' },
        { label: 'Kids', path: '/category/kids' },
        { label: 'Sport', path: '/category/sport' },
        { label: 'Sale', path: '/category/sale' },
      ],
    },
    {
      title: 'Help',
      links: [
        { label: 'Support', action: 'support' },
        { label: 'Shipping & returns', action: 'shipping' },
        { label: 'Size guide', action: 'size-guide' },
        { label: 'Track your order' },
        { label: 'Contact us', action: 'contact' },
      ],
    },
    {
      title: 'About STRYDE',
      links: [
        { label: 'Our story' },
        { label: 'Sustainability' },
        { label: 'Careers' },
        { label: 'Press' },
        { label: 'Store locator' },
      ],
    },
    {
      title: 'Follow',
      links: [
        { label: 'Instagram' },
        { label: 'TikTok' },
        { label: 'YouTube' },
        { label: 'X / Twitter' },
        { label: 'STRYDE AI', path: '/ai-stylist' },
      ],
    },
  ];

  constructor() {
    inject(Title).setTitle('Help, shipping & newsletter — STRYDE');
  }

  protected hasError(): boolean {
    return this.attempted() && !isValidEmail(this.email());
  }

  protected onEmail(event: Event): void {
    this.email.set((event.target as HTMLInputElement).value);
  }

  protected subscribe(event: Event): void {
    event.preventDefault();
    if (this.subscribedEmail()) return;
    this.attempted.set(true);
    const value = this.email().trim();
    if (!isValidEmail(value)) {
      this.toast.err('Enter a valid email address to subscribe');
      return;
    }
    this.subscribedEmail.set(value);
    writeStorage(NEWSLETTER_KEY, value);
    this.email.set('');
    this.attempted.set(false);
    this.toast.ok(`You're in! A welcome note is on its way to ${value}`);
  }

  protected resetSubscription(): void {
    this.subscribedEmail.set('');
    writeStorage(NEWSLETTER_KEY, '');
    this.toast.info('You have been unsubscribed from the demo newsletter');
  }

  protected onLink(link: FooterLink): void {
    if (link.path) {
      void this.router.navigate([link.path]);
      return;
    }
    if (link.label === 'Track your order') {
      if (this.auth.isLoggedIn()) {
        void this.router.navigate(['/profile'], { queryParams: { tab: 'orders' } });
      } else {
        this.toast.info('Log in to track your orders');
        void this.router.navigate(['/login'], { queryParams: { returnUrl: '/profile?tab=orders' } });
      }
      return;
    }
    switch (link.action) {
      case 'support':
        this.toast.info('Support — email support@stryde.example (Mon–Sat, 9am–6pm). Demo link.');
        break;
      case 'shipping':
        this.toast.info('Free standard shipping over $75 · Express $12 · Free returns within 30 days.');
        break;
      case 'size-guide':
        this.toast.info('Open any product page and tap “Size guide” for full EU/US apparel & shoe charts.');
        break;
      case 'contact':
        this.toast.info('Contact us — hello@stryde.example. We reply within one business day.');
        break;
      default:
        this.toast.info(`${link.label} — this page isn't part of the demo yet.`);
    }
  }
}
