import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { DeliveryMethod, Order, PayMethod, ShippingDetails } from '../models/models';
import { apiUrl } from './api.config';
import { AuthService } from './auth.service';

export interface PlaceOrderPayload {
  items: { productId: string; size: string; color: string; qty: number }[];
  shipping: ShippingDetails;
  delivery: { method: DeliveryMethod };
  payment: { method: PayMethod; brand?: string; last4?: string };
  promoCode: string | null;
}

export interface TrackStep {
  label: string;
  detail: string;
  done: boolean;
  current: boolean;
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly orders = signal<Order[]>([]);
  readonly loading = signal(false);

  constructor() {
    effect(() => {
      const user = this.auth.user();
      untracked(() => {
        if (user) this.loadMine();
        else this.orders.set([]);
      });
    });
  }

  loadMine(): void {
    if (!this.auth.isLoggedIn()) return;
    this.loading.set(true);
    this.http.get<{ items: Order[] }>(apiUrl('/orders')).subscribe({
      next: (response) => {
        this.orders.set(response.items ?? []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  placeOrder(payload: PlaceOrderPayload): Observable<Order | null> {
    return this.http.post<{ order: Order }>(apiUrl('/orders'), payload).pipe(
      tap((response) => this.orders.update((list) => [response.order, ...list])),
      map((response) => response.order),
      catchError(() => of(null)),
    );
  }

  byId(id: string): Order | undefined {
    return this.orders().find((order) => order.id === id || order.orderNumber === id);
  }

  forEmail(email: string): Order[] {
    const target = email.trim().toLowerCase();
    return this.orders()
      .filter((order) => order.email.toLowerCase() === target)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  trackSteps(order: Order): TrackStep[] {
    const steps: Array<{ label: string; detail: string }> = [
      { label: 'Order confirmed', detail: 'We received your order and payment.' },
      { label: 'Packed', detail: 'Your items are being prepared at our fulfilment centre.' },
      { label: 'Shipped', detail: `${order.deliveryLabel} — ${order.deliveryEstimate.toLowerCase()}.` },
      { label: 'Delivered', detail: `On its way to ${order.shipping.street}, ${order.shipping.city}.` },
    ];
    return steps.map((step, index) => ({
      ...step,
      done: index <= order.statusStep,
      current: index === order.statusStep,
    }));
  }
}
