import { Injectable, computed, effect, signal } from '@angular/core';
import { DeliveryMethod, PaymentDetails, ShippingDetails } from '../models/models';
import { readStorage, writeStorage } from './storage';

const CHECKOUT_KEY = 'stryde.checkout.v1';

interface StoredCheckout {
  shipping: ShippingDetails | null;
  delivery: DeliveryMethod;
}

@Injectable({ providedIn: 'root' })
export class CheckoutService {
  private readonly stored = readStorage<StoredCheckout>(CHECKOUT_KEY, {
    shipping: null,
    delivery: 'standard',
  });

  readonly shipping = signal<ShippingDetails | null>(this.stored.shipping ?? null);
  readonly delivery = signal<DeliveryMethod>(this.stored.delivery === 'express' ? 'express' : 'standard');
  readonly payment = signal<PaymentDetails | null>(null);

  readonly hasShipping = computed(() => this.shipping() !== null);

  constructor() {
    effect(() =>
      writeStorage(CHECKOUT_KEY, {
        shipping: this.shipping(),
        delivery: this.delivery(),
      } satisfies StoredCheckout),
    );
  }

  setShipping(details: ShippingDetails): void {
    this.shipping.set(details);
  }

  setDelivery(method: DeliveryMethod): void {
    this.delivery.set(method);
  }

  setPayment(details: PaymentDetails): void {
    this.payment.set(details);
  }

  reset(): void {
    this.shipping.set(null);
    this.delivery.set('standard');
    this.payment.set(null);
  }

  deliveryLabel(method: DeliveryMethod = this.delivery()): string {
    return method === 'express' ? 'Express delivery' : 'Standard delivery';
  }

  speedNote(method: DeliveryMethod): string {
    return method === 'express' ? '1–2 business days' : '3–5 business days';
  }

  estimateLabel(method: DeliveryMethod): string {
    const from = this.addBusinessDays(new Date(), method === 'express' ? 1 : 3);
    const to = this.addBusinessDays(new Date(), method === 'express' ? 2 : 5);
    return `Arrives ${this.formatRange(from, to)}`;
  }

  private addBusinessDays(start: Date, days: number): Date {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    let added = 0;
    while (added < days) {
      date.setDate(date.getDate() + 1);
      const day = date.getDay();
      if (day !== 0 && day !== 6) added++;
    }
    return date;
  }

  private formatRange(from: Date, to: Date): string {
    const month = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' });
    if (from.getMonth() === to.getMonth()) {
      return `${month(from)} ${from.getDate()} – ${to.getDate()}`;
    }
    return `${month(from)} ${from.getDate()} – ${month(to)} ${to.getDate()}`;
  }
}
