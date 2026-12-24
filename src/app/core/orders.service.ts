import { Injectable, effect, signal } from '@angular/core';
import { Order, ShippingDetails } from '../models/models';
import { readStorage, writeStorage } from './storage';

const ORDERS_KEY = 'stryde.orders.v1';

export type OrderDraft = Omit<Order, 'id' | 'createdAt' | 'status' | 'statusStep'>;

export interface TrackStep {
  label: string;
  detail: string;
  done: boolean;
  current: boolean;
}

const DEMO_ADDRESS: ShippingDetails = {
  email: 'ziad@example.com',
  phone: '+20 100 123 4567',
  firstName: 'Ziad',
  lastName: 'As-Sahi',
  street: '12 Nile Corniche',
  apt: 'Apt 4B',
  city: 'Cairo',
  governorate: 'Cairo',
  postalCode: '11511',
  country: 'Egypt',
  saveAddress: true,
};

const DEMO_ORDERS: Order[] = [
  {
    id: 'STR-28471',
    createdAt: '2026-12-18T10:24:00.000Z',
    email: DEMO_ADDRESS.email,
    shipping: DEMO_ADDRESS,
    delivery: 'standard',
    deliveryLabel: 'Standard delivery',
    deliveryEstimate: 'Arrives Dec 22 – 24',
    paymentLabel: 'Visa •••• 4242',
    paymentLast4: '4242',
    items: [
      {
        productId: 'p-wedge',
        slug: 'stryde-wedge',
        name: 'Stryde Wedge',
        category: "Women's Sneakers",
        image: '/images/s-p1.jpg',
        price: 120,
        size: '38',
        color: 'White / Amber',
        qty: 1,
      },
      {
        productId: 'p-essential-tee',
        slug: 'stryde-essential-tee',
        name: 'Stryde Essential Tee',
        category: "Women's Apparel",
        image: '/images/s-p4.jpg',
        price: 35,
        size: 'L',
        color: 'White',
        qty: 1,
      },
    ],
    subtotal: 155,
    discount: 0,
    promoCode: null,
    shippingCost: 0,
    total: 155,
    status: 'Delivered',
    statusStep: 3,
  },
  {
    id: 'STR-27309',
    createdAt: '2026-12-02T16:05:00.000Z',
    email: DEMO_ADDRESS.email,
    shipping: DEMO_ADDRESS,
    delivery: 'standard',
    deliveryLabel: 'Standard delivery',
    deliveryEstimate: 'Arrives Dec 06 – 08',
    paymentLabel: 'Visa •••• 4242',
    paymentLast4: '4242',
    items: [
      {
        productId: 'p-court-low',
        slug: 'stryde-court-low',
        name: 'Stryde Court Low',
        category: "Men's Sneakers",
        image: '/images/s-p2.jpg',
        price: 110,
        size: '42',
        color: 'Black / Red',
        qty: 1,
      },
    ],
    subtotal: 110,
    discount: 0,
    promoCode: null,
    shippingCost: 0,
    total: 110,
    status: 'Delivered',
    statusStep: 3,
  },
  {
    id: 'STR-26984',
    createdAt: '2026-11-21T09:40:00.000Z',
    email: DEMO_ADDRESS.email,
    shipping: DEMO_ADDRESS,
    delivery: 'standard',
    deliveryLabel: 'Standard delivery',
    deliveryEstimate: 'Arrives Nov 25 – 27',
    paymentLabel: 'Apple Pay',
    paymentLast4: '',
    items: [
      {
        productId: 'p-hoodie',
        slug: 'stryde-essential-hoodie',
        name: 'Stryde Essential Hoodie',
        category: "Men's Apparel",
        image: '/images/k-p4.jpg',
        price: 65,
        size: 'L',
        color: 'Black',
        qty: 1,
      },
    ],
    subtotal: 65,
    discount: 0,
    promoCode: null,
    shippingCost: 0,
    total: 65,
    status: 'Delivered',
    statusStep: 3,
  },
];

@Injectable({ providedIn: 'root' })
export class OrdersService {
  readonly orders = signal<Order[]>(readStorage<Order[] | null>(ORDERS_KEY, null) ?? DEMO_ORDERS);

  constructor() {
    effect(() => writeStorage(ORDERS_KEY, this.orders()));
  }

  byId(id: string): Order | undefined {
    return this.orders().find((order) => order.id === id);
  }

  forEmail(email: string): Order[] {
    const target = email.trim().toLowerCase();
    return this.orders()
      .filter((order) => order.email.toLowerCase() === target)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  create(draft: OrderDraft): Order {
    const order: Order = {
      ...draft,
      id: this.nextId(),
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
      statusStep: 0,
    };
    this.orders.update((list) => [order, ...list]);
    return order;
  }

  trackSteps(order: Order): TrackStep[] {
    const steps: Array<{ label: string; detail: string }> = [
      { label: 'Order confirmed', detail: 'We received your order and payment.' },
      {
        label: 'Packed',
        detail: 'Your items are being prepared at our fulfilment centre.',
      },
      {
        label: 'Shipped',
        detail: `${order.deliveryLabel} — ${order.deliveryEstimate.toLowerCase()}.`,
      },
      {
        label: 'Delivered',
        detail: `On its way to ${order.shipping.street}, ${order.shipping.city}.`,
      },
    ];
    return steps.map((step, index) => ({
      ...step,
      done: index <= order.statusStep,
      current: index === order.statusStep,
    }));
  }

  private nextId(): string {
    const existing = new Set(this.orders().map((order) => order.id));
    let id = '';
    do {
      id = 'STR-' + Math.floor(10000 + Math.random() * 89999);
    } while (existing.has(id));
    return id;
  }
}
