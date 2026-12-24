import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { FavoritesService } from '../../core/favorites.service';
import { OrdersService } from '../../core/orders.service';
import { ToastService } from '../../core/toast.service';
import {
  cardBrand,
  cardLast4,
  cardNumberValid,
  expiryValid,
  formatCardNumber,
  formatDateShort,
  formatDob,
  formatExpiry,
  formatMonthYear,
} from '../../core/format';
import { readStorage, writeStorage } from '../../core/storage';
import { COUNTRIES } from '../../data/catalog.data';
import { Order, formatMoney } from '../../models/models';
import { Icon } from '../../shared/icon';

type ProfileTab = 'details' | 'orders' | 'addresses' | 'payment' | 'favorites' | 'settings';

interface SideItem {
  id: ProfileTab;
  label: string;
}

interface SavedAddress {
  id: string;
  label: string;
  name: string;
  street: string;
  apt: string;
  city: string;
  governorate: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface SavedCard {
  id: string;
  brand: string;
  last4: string;
  holder: string;
  expiry: string;
  isDefault: boolean;
}

interface Prefs {
  orderUpdates: boolean;
  dropAlerts: boolean;
  offers: boolean;
}

const ADDRESSES_KEY = 'stryde.addresses.v1';
const CARDS_KEY = 'stryde.cards.v1';
const PREFS_KEY = 'stryde.prefs.v1';
const FIT_KEY = 'stryde.fit.v1';

const DEMO_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-home',
    label: 'Home',
    name: 'Ziad As-Sahi',
    street: '12 Nile Corniche',
    apt: 'Apt 4B',
    city: 'Cairo',
    governorate: 'Cairo',
    postalCode: '11511',
    country: 'Egypt',
    isDefault: true,
  },
];

const DEMO_CARDS: SavedCard[] = [
  {
    id: 'card-visa-4242',
    brand: 'Visa',
    last4: '4242',
    holder: 'ZIAD AS-SAHI',
    expiry: '12 / 28',
    isDefault: true,
  },
];

const DEFAULT_PREFS: Prefs = { orderUpdates: true, dropAlerts: true, offers: false };

const TABS: ProfileTab[] = ['details', 'orders', 'addresses', 'payment', 'favorites', 'settings'];

@Component({
  selector: 'app-profile',
  imports: [RouterLink, Icon],
  templateUrl: './profile.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  protected readonly orders = inject(OrdersService);
  private readonly catalog = inject(CatalogService);
  protected readonly favorites = inject(FavoritesService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly countries = COUNTRIES;
  protected readonly sideItems: SideItem[] = [
    { id: 'details', label: 'Profile details' },
    { id: 'orders', label: 'Orders' },
    { id: 'addresses', label: 'Addresses' },
    { id: 'payment', label: 'Payment methods' },
    { id: 'favorites', label: 'Favorites' },
    { id: 'settings', label: 'Settings' },
  ];

  protected readonly tab = signal<ProfileTab>('details');
  protected readonly user = this.auth.user;

  protected readonly draft = signal({ firstName: '', lastName: '', phone: '', dob: '', country: 'Egypt' });
  protected readonly detailsError = signal('');
  protected readonly detailsDirty = computed(() => {
    const user = this.user();
    const draft = this.draft();
    if (!user) return false;
    return (
      draft.firstName !== user.firstName ||
      draft.lastName !== user.lastName ||
      draft.phone !== (user.phone ?? '') ||
      draft.dob !== (user.dob ?? '') ||
      draft.country !== (user.country ?? 'Egypt')
    );
  });

  protected readonly memberSince = computed(() => {
    const user = this.user();
    return user ? formatMonthYear(user.memberSince) : '';
  });

  protected readonly myOrders = computed(() => {
    const user = this.user();
    return user ? this.orders.forEmail(user.email) : [];
  });

  protected readonly recentOrders = computed(() => this.myOrders().slice(0, 3));

  protected readonly favoriteItems = computed(() =>
    this.favorites
      .ids()
      .map((id) => this.catalog.byId(id))
      .filter((product): product is NonNullable<typeof product> => !!product),
  );

  protected readonly addresses = signal<SavedAddress[]>(readStorage(ADDRESSES_KEY, DEMO_ADDRESSES));
  protected readonly addrFormOpen = signal(false);
  protected readonly addrDraft = signal({
    label: 'Home',
    name: '',
    street: '',
    city: '',
    postalCode: '',
    country: 'Egypt',
  });
  protected readonly addrError = signal('');

  protected readonly cards = signal<SavedCard[]>(readStorage(CARDS_KEY, DEMO_CARDS));
  protected readonly cardFormOpen = signal(false);
  protected readonly newCardNumber = signal('');
  protected readonly newCardName = signal('');
  protected readonly newCardExpiry = signal('');
  protected readonly cardError = signal('');
  protected readonly newCardBrand = computed(() => cardBrand(this.newCardNumber()));

  protected readonly prefs = signal<Prefs>(readStorage(PREFS_KEY, DEFAULT_PREFS));

  constructor() {
    inject(Title).setTitle('My profile — STRYDE');

    effect(() => writeStorage(ADDRESSES_KEY, this.addresses()));
    effect(() => writeStorage(CARDS_KEY, this.cards()));
    effect(() => writeStorage(PREFS_KEY, this.prefs()));

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const requested = params.get('tab') as ProfileTab | null;
      this.tab.set(requested && TABS.includes(requested) ? requested : 'details');
    });

    effect(() => {
      const user = this.user();
      if (user) {
        this.draft.set({
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone ?? '',
          dob: user.dob ?? '',
          country: user.country ?? 'Egypt',
        });
      }
    });
    this.syncDraft();
  }

  private syncDraft(): void {
    const user = this.user();
    if (!user) return;
    this.draft.set({
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone ?? '',
      dob: user.dob ?? '',
      country: user.country ?? 'Egypt',
    });
  }

  protected selectTab(tab: ProfileTab): void {
    this.addrFormOpen.set(false);
    this.cardFormOpen.set(false);
    this.addrError.set('');
    this.cardError.set('');
    this.detailsError.set('');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tab === 'details' ? null : tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected setDraft(field: 'firstName' | 'lastName' | 'phone' | 'dob' | 'country', event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.draft.update((d) => ({ ...d, [field]: value }));
    this.detailsError.set('');
  }

  protected saveDetails(): void {
    const d = this.draft();
    if (!d.firstName.trim() || !d.lastName.trim()) {
      this.detailsError.set('First name and last name are required.');
      this.toast.err('First name and last name are required');
      return;
    }
    if (d.phone.trim() && d.phone.replace(/\D/g, '').length < 8) {
      this.detailsError.set('Enter a valid phone number (at least 8 digits).');
      this.toast.err('Enter a valid phone number');
      return;
    }
    this.auth.updateProfile({
      firstName: d.firstName.trim(),
      lastName: d.lastName.trim(),
      phone: d.phone.trim(),
      dob: d.dob,
      country: d.country,
    });
    this.detailsError.set('');
    this.toast.ok('Profile details saved');
  }

  protected cancelDetails(): void {
    this.syncDraft();
    this.detailsError.set('');
    this.toast.info('Changes discarded');
  }

  protected dobLabel(iso: string): string {
    return formatDob(iso);
  }

  protected orderStatusClass(order: Order): string {
    switch (order.status) {
      case 'Shipped':
        return 'status shipped';
      case 'Packed':
        return 'status packed';
      case 'Confirmed':
        return 'status shipped';
      default:
        return 'status';
    }
  }

  protected setAddr(
    field: 'label' | 'name' | 'street' | 'city' | 'postalCode' | 'country',
    event: Event,
  ): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.addrDraft.update((d) => ({ ...d, [field]: value }));
    this.addrError.set('');
  }

  protected saveAddress(event: Event): void {
    event.preventDefault();
    const d = this.addrDraft();
    if (!d.name.trim() || !d.street.trim() || !d.city.trim() || !d.postalCode.trim()) {
      this.addrError.set('Name, street, city and postal code are required.');
      return;
    }
    const first = this.addresses().length === 0;
    const address: SavedAddress = {
      id: 'addr-' + Date.now().toString(36),
      label: d.label.trim() || 'Address',
      name: d.name.trim(),
      street: d.street.trim(),
      apt: '',
      city: d.city.trim(),
      governorate: '',
      postalCode: d.postalCode.trim(),
      country: d.country,
      isDefault: first,
    };
    this.addresses.update((list) => [...list, address]);
    this.addrFormOpen.set(false);
    this.addrDraft.set({ label: 'Home', name: '', street: '', city: '', postalCode: '', country: 'Egypt' });
    this.addrError.set('');
    this.toast.ok(`${address.label} address saved`);
  }

  protected makeDefaultAddress(id: string): void {
    this.addresses.update((list) => list.map((a) => ({ ...a, isDefault: a.id === id })));
    this.toast.ok('Default address updated');
  }

  protected removeAddress(id: string): void {
    this.addresses.update((list) => {
      const next = list.filter((a) => a.id !== id);
      if (next.length && !next.some((a) => a.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });
    this.toast.info('Address removed');
  }

  protected onNewCardNumber(event: Event): void {
    this.newCardNumber.set(formatCardNumber((event.target as HTMLInputElement).value));
    this.cardError.set('');
  }

  protected onNewCardName(event: Event): void {
    this.newCardName.set((event.target as HTMLInputElement).value.toUpperCase());
    this.cardError.set('');
  }

  protected onNewCardExpiry(event: Event): void {
    this.newCardExpiry.set(formatExpiry((event.target as HTMLInputElement).value));
    this.cardError.set('');
  }

  protected saveCard(event: Event): void {
    event.preventDefault();
    if (!cardNumberValid(this.newCardNumber())) {
      this.cardError.set('Enter a valid card number (13–19 digits).');
      return;
    }
    if (!this.newCardName().trim()) {
      this.cardError.set('Enter the name on the card.');
      return;
    }
    if (!expiryValid(this.newCardExpiry())) {
      this.cardError.set('Enter a valid future expiry date (MM / YY).');
      return;
    }
    const first = this.cards().length === 0;
    const card: SavedCard = {
      id: 'card-' + Date.now().toString(36),
      brand: this.newCardBrand() === 'Card' ? 'Card' : this.newCardBrand(),
      last4: cardLast4(this.newCardNumber()),
      holder: this.newCardName().trim(),
      expiry: formatExpiry(this.newCardExpiry()),
      isDefault: first,
    };
    this.cards.update((list) => [...list, card]);
    this.cardFormOpen.set(false);
    this.newCardNumber.set('');
    this.newCardName.set('');
    this.newCardExpiry.set('');
    this.cardError.set('');
    this.toast.ok(`${card.brand} •••• ${card.last4} saved`);
  }

  protected makeDefaultCard(id: string): void {
    this.cards.update((list) => list.map((c) => ({ ...c, isDefault: c.id === id })));
    this.toast.ok('Default payment method updated');
  }

  protected removeCard(id: string): void {
    this.cards.update((list) => {
      const next = list.filter((c) => c.id !== id);
      if (next.length && !next.some((c) => c.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });
    this.toast.info('Payment method removed');
  }

  protected togglePref(key: keyof Prefs): void {
    this.prefs.update((p) => ({ ...p, [key]: !p[key] }));
    const labels: Record<keyof Prefs, string> = {
      orderUpdates: 'Order updates',
      dropAlerts: 'New drop alerts',
      offers: 'Offers & promotions',
    };
    const next = this.prefs()[key];
    this.toast.ok(`${labels[key]} ${next ? 'turned on' : 'turned off'}`);
  }

  protected resetFitProfile(): void {
    try {
      localStorage.removeItem(FIT_KEY);
    } catch {}
    this.toast.info('Fit Profile reset — STRYDE AI will start fresh');
  }

  protected signOut(): void {
    this.auth.logout();
    this.toast.info('Signed out — see you soon');
    void this.router.navigate(['/']);
  }

  protected money(value: number): string {
    return formatMoney(value);
  }

  protected shortDate(iso: string): string {
    return formatDateShort(iso);
  }
}
