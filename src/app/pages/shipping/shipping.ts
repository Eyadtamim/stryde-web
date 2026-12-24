import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { CheckoutService } from '../../core/checkout.service';
import { ToastService } from '../../core/toast.service';
import { isValidEmail } from '../../core/format';
import { COUNTRIES } from '../../data/catalog.data';
import { DeliveryMethod, ShippingDetails } from '../../models/models';
import { Icon } from '../../shared/icon';
import { OrderSummary } from '../../shared/order-summary';

type FieldKey = keyof ShippingDetails;
type FieldErrors = Partial<Record<FieldKey, string>>;

const PROVINCES: Partial<Record<string, string[]>> = {
  Egypt: ['Cairo', 'Giza', 'Alexandria', 'Dakahlia', 'Sharqia', 'Red Sea', 'Luxor', 'Aswan'],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman'],
  'Saudi Arabia': ['Riyadh', 'Jeddah', 'Dammam', 'Mecca'],
  'United Kingdom': ['Greater London', 'Greater Manchester', 'West Midlands', 'Scotland'],
  'United States': ['California', 'New York', 'Texas', 'Florida', 'Illinois'],
};

@Component({
  selector: 'app-shipping',
  imports: [RouterLink, Icon, OrderSummary],
  templateUrl: './shipping.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShippingPage {
  private readonly checkout = inject(CheckoutService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);

  protected readonly countries = COUNTRIES;
  protected readonly values = signal<ShippingDetails>(this.initialValues());
  protected readonly touched = signal<Partial<Record<FieldKey, boolean>>>({});
  protected readonly attempted = signal(false);

  protected readonly delivery = this.checkout.delivery;
  protected readonly standardEstimate = this.checkout.estimateLabel('standard');
  protected readonly expressEstimate = this.checkout.estimateLabel('express');

  protected readonly provinces = computed(() => {
    const country = this.values().country;
    return PROVINCES[country] ?? [];
  });

  protected readonly errors = computed<FieldErrors>(() => {
    const v = this.values();
    const list: FieldErrors = {};
    if (!v.email.trim()) list.email = 'Email address is required.';
    else if (!isValidEmail(v.email)) list.email = 'Enter a valid email address.';
    if (!v.phone.trim()) list.phone = 'Phone number is required.';
    else if (v.phone.replace(/\D/g, '').length < 8) list.phone = 'Enter a valid phone number.';
    if (!v.firstName.trim()) list.firstName = 'First name is required.';
    if (!v.lastName.trim()) list.lastName = 'Last name is required.';
    if (!v.street.trim()) list.street = 'Street address is required.';
    if (!v.city.trim()) list.city = 'City is required.';
    if (!v.country.trim()) list.country = 'Select a country.';
    if (this.requireGovernorate() && !v.governorate.trim()) {
      list.governorate = 'Governorate is required.';
    }
    if (!v.postalCode.trim()) list.postalCode = 'Postal code is required.';
    return list;
  });

  protected readonly errorCount = computed(() => Object.keys(this.errors()).length);

  constructor() {
    inject(Title).setTitle('Shipping — Checkout — STRYDE');
  }

  protected requireGovernorate(): boolean {
    return (PROVINCES[this.values().country]?.length ?? 0) > 0;
  }

  protected showError(key: FieldKey): boolean {
    return (this.attempted() || this.touched()[key] === true) && !!this.errors()[key];
  }

  protected errorFor(key: FieldKey): string | undefined {
    return this.showError(key) ? this.errors()[key] : undefined;
  }

  protected set(key: FieldKey, event: Event): void {
    const raw = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.values.update((v) => ({ ...v, [key]: raw }));
    if (key === 'country') {
      this.values.update((v) => ({ ...v, governorate: '' }));
    }
    if (key === 'phone') this.touched.update((t) => ({ ...t, phone: true }));
  }

  protected blur(key: FieldKey): void {
    this.touched.update((t) => ({ ...t, [key]: true }));
  }

  protected setSaveAddress(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.values.update((v) => ({ ...v, saveAddress: checked }));
  }

  protected chooseDelivery(method: DeliveryMethod): void {
    this.delivery.set(method);
  }

  protected selectProvince(event: Event): void {
    this.set('governorate', event);
  }

  protected continueToPayment(): void {
    this.attempted.set(true);
    if (this.errorCount() > 0) {
      this.toast.err('Please fix the highlighted fields to continue');
      const first = document.querySelector<HTMLElement>('.input.invalid');
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      first?.focus({ preventScroll: true });
      return;
    }
    this.checkout.setShipping({ ...this.values() });
    this.toast.ok('Shipping details saved');
    void this.router.navigate(['/checkout/payment']);
  }

  private initialValues(): ShippingDetails {
    const saved = this.checkout.shipping();
    if (saved) return { ...saved };
    const user = this.auth.user();
    return {
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      street: '',
      apt: '',
      city: '',
      governorate: '',
      postalCode: '',
      country: user?.country && COUNTRIES.includes(user.country) ? user.country : 'Egypt',
      saveAddress: true,
    };
  }
}
