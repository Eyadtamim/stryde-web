import { Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  PROMO_CODES,
  STANDARD_SHIPPING_FEE,
} from '../data/catalog.data';
import { AppliedPromo, CartItem, DeliveryMethod, Product, formatMoney } from '../models/models';
import { readStorage, round2, writeStorage } from './storage';
import { ToastService } from './toast.service';

const CART_KEY = 'stryde.cart.v1';
const PROMO_KEY = 'stryde.promo.v1';
const MAX_QTY = 10;

export interface AddOptions {
  silent?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly toast = inject(ToastService);

  readonly items = signal<CartItem[]>(readStorage<CartItem[]>(CART_KEY, []));
  readonly promo = signal<AppliedPromo | null>(readStorage<AppliedPromo | null>(PROMO_KEY, null));

  readonly count = computed(() => this.items().reduce((sum, item) => sum + item.qty, 0));
  readonly subtotal = computed(() =>
    round2(this.items().reduce((sum, item) => sum + item.price * item.qty, 0)),
  );
  readonly discount = computed(() => {
    const promo = this.promo();
    return promo ? round2(this.subtotal() * promo.percent) : 0;
  });
  readonly total = computed(() => round2(this.subtotal() - this.discount()));
  readonly isEmpty = computed(() => this.items().length === 0);
  readonly amountToFreeShipping = computed(() =>
    Math.max(0, round2(FREE_SHIPPING_THRESHOLD - this.subtotal())),
  );
  readonly freeShippingProgress = computed(() =>
    Math.min(100, Math.round((this.subtotal() / FREE_SHIPPING_THRESHOLD) * 100)),
  );

  constructor() {
    effect(() => writeStorage(CART_KEY, this.items()));
    effect(() => writeStorage(PROMO_KEY, this.promo()));
  }

  add(product: Product, size: string, color: string, qty = 1, options: AddOptions = {}): boolean {
    if (product.soldOut) {
      this.toast.err(`${product.name} is sold out`);
      return false;
    }
    if (!size || !product.sizes.includes(size)) {
      this.toast.err('Please select a size');
      return false;
    }
    if ((product.outOfStockSizes ?? []).includes(size)) {
      this.toast.err(`Size ${size} is out of stock`);
      return false;
    }

    const key = `${product.id}__${size}__${color}`;
    const current = this.items();
    const existing = current.find((item) => item.key === key);

    if (existing) {
      if (existing.qty >= MAX_QTY) {
        this.toast.info(`You can add up to ${MAX_QTY} of this item`);
        return false;
      }
      this.items.set(
        current.map((item) =>
          item.key === key ? { ...item, qty: Math.min(MAX_QTY, item.qty + qty) } : item,
        ),
      );
    } else {
      const item: CartItem = {
        key,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        image: product.images[0],
        price: product.price,
        size,
        color,
        qty: Math.min(MAX_QTY, Math.max(1, qty)),
      };
      this.items.set([...current, item]);
    }

    if (!options.silent) {
      this.toast.ok(`Added to bag — ${product.name} (${size})`);
    }
    return true;
  }

  increment(key: string): void {
    const item = this.items().find((i) => i.key === key);
    if (!item) return;
    if (item.qty >= MAX_QTY) {
      this.toast.info(`You can add up to ${MAX_QTY} of this item`);
      return;
    }
    this.setQty(key, item.qty + 1);
  }

  decrement(key: string): void {
    const item = this.items().find((i) => i.key === key);
    if (!item) return;
    this.setQty(key, item.qty - 1);
  }

  setQty(key: string, qty: number): void {
    if (qty <= 0) {
      this.remove(key);
      return;
    }
    this.items.update((list) =>
      list.map((item) => (item.key === key ? { ...item, qty: Math.min(MAX_QTY, qty) } : item)),
    );
  }

  remove(key: string): void {
    const item = this.items().find((i) => i.key === key);
    if (!item) return;
    this.items.update((list) => list.filter((i) => i.key !== key));
    this.toast.info(`Removed ${item.name} from bag`);
  }

  clear(): void {
    this.items.set([]);
    this.promo.set(null);
  }

  applyPromo(code: string): boolean {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      this.toast.err('Enter a promo code');
      return false;
    }
    const found = PROMO_CODES[normalized];
    if (!found) {
      this.toast.err('Invalid promo code');
      return false;
    }
    if (this.promo()?.code === normalized) {
      this.toast.info('That promo code is already applied');
      return true;
    }
    this.promo.set({ code: normalized, percent: found.percent, label: found.label });
    this.toast.ok(`Promo ${normalized} applied — ${found.label}`);
    return true;
  }

  removePromo(): void {
    this.promo.set(null);
    this.toast.info('Promo code removed');
  }

  shippingFor(method: DeliveryMethod): number {
    if (this.isEmpty()) return 0;
    if (method === 'express') return EXPRESS_SHIPPING_FEE;
    return this.subtotal() >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  }

  shippingLabel(method: DeliveryMethod): string {
    const cost = this.shippingFor(method);
    return cost === 0 ? 'Free' : formatMoney(cost);
  }

  totalFor(method: DeliveryMethod): number {
    return round2(this.total() + this.shippingFor(method));
  }
}
