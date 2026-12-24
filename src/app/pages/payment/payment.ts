import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CheckoutService } from '../../core/checkout.service';
import { OrdersService } from '../../core/orders.service';
import { ToastService } from '../../core/toast.service';
import {
  cardBrand,
  cardLast4,
  cardNumberValid,
  cvcValid,
  digitsOnly,
  expiryValid,
  formatCardNumber,
  formatExpiry,
  paymentLabel,
} from '../../core/format';
import { DeliveryMethod, OrderItem, PayMethod, PaymentDetails } from '../../models/models';
import { Icon } from '../../shared/icon';
import { OrderSummary } from '../../shared/order-summary';

type CardField = 'cardNumber' | 'cardName' | 'expiry' | 'cvc';
type CardErrors = Partial<Record<CardField, string>>;

@Component({
  selector: 'app-payment',
  imports: [RouterLink, Icon, OrderSummary],
  templateUrl: './payment.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentPage {
  private readonly checkout = inject(CheckoutService);
  private readonly orders = inject(OrdersService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly shipping = this.checkout.shipping;
  protected readonly delivery = this.checkout.delivery;
  protected readonly standardEstimate = this.checkout.estimateLabel('standard');
  protected readonly expressEstimate = this.checkout.estimateLabel('express');

  protected readonly method = signal<PayMethod>('card');
  protected readonly cardNumber = signal('');
  protected readonly cardName = signal('');
  protected readonly expiry = signal('');
  protected readonly cvc = signal('');
  protected readonly saveCard = signal(true);
  protected readonly touched = signal<Partial<Record<CardField, boolean>>>({});
  protected readonly attempted = signal(false);
  protected readonly processing = signal(false);

  protected readonly brand = computed(() => cardBrand(this.cardNumber()));
  protected readonly cardTail = computed(() => cardLast4(this.cardNumber()));

  protected readonly cardErrors = computed<CardErrors>(() => {
    if (this.method() !== 'card') return {};
    const list: CardErrors = {};
    if (!cardNumberValid(this.cardNumber())) list.cardNumber = 'Enter a valid card number (13–19 digits).';
    if (!this.cardName().trim()) list.cardName = 'Name on card is required.';
    if (!expiryValid(this.expiry())) list.expiry = 'Enter a valid future expiry date (MM / YY).';
    if (!cvcValid(this.cvc())) list.cvc = 'CVC must be 3 or 4 digits.';
    return list;
  });

  protected readonly hasErrors = computed(() => Object.keys(this.cardErrors()).length > 0);

  constructor() {
    inject(Title).setTitle('Payment — Checkout — STRYDE');
  }

  protected showError(field: CardField): boolean {
    return (this.attempted() || this.touched()[field] === true) && !!this.cardErrors()[field];
  }

  protected errorFor(field: CardField): string | undefined {
    return this.showError(field) ? this.cardErrors()[field] : undefined;
  }

  protected chooseMethod(method: PayMethod): void {
    if (this.processing()) return;
    this.method.set(method);
    this.attempted.set(false);
  }

  protected chooseDelivery(method: DeliveryMethod): void {
    this.checkout.setDelivery(method);
  }

  protected onCardNumber(event: Event): void {
    this.cardNumber.set(formatCardNumber((event.target as HTMLInputElement).value));
  }

  protected onCardName(event: Event): void {
    this.cardName.set((event.target as HTMLInputElement).value.toUpperCase());
  }

  protected onExpiry(event: Event): void {
    this.expiry.set(formatExpiry((event.target as HTMLInputElement).value));
  }

  protected onCvc(event: Event): void {
    const max = this.brand() === 'Amex' ? 4 : 4;
    this.cvc.set(digitsOnly((event.target as HTMLInputElement).value).slice(0, max));
  }

  protected onSaveCard(event: Event): void {
    this.saveCard.set((event.target as HTMLInputElement).checked);
  }

  protected blur(field: CardField): void {
    this.touched.update((t) => ({ ...t, [field]: true }));
  }

  protected placeOrder(): void {
    if (this.processing()) return;

    const shipping = this.shipping();
    if (!shipping) {
      this.toast.info('Add your shipping details to continue');
      void this.router.navigate(['/checkout/shipping']);
      return;
    }

    this.attempted.set(true);
    if (this.hasErrors()) {
      this.toast.err('Check your payment details and try again');
      const first = document.querySelector<HTMLElement>('.input.invalid');
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      first?.focus({ preventScroll: true });
      return;
    }

    const details: PaymentDetails = {
      method: this.method(),
      cardNumber: this.method() === 'card' ? this.cardNumber() : '',
      cardName: this.method() === 'card' ? this.cardName().trim() : '',
      expiry: this.method() === 'card' ? this.expiry() : '',
      cvc: this.method() === 'card' ? this.cvc() : '',
      saveCard: this.method() === 'card' ? this.saveCard() : false,
    };
    this.checkout.setPayment(details);
    this.processing.set(true);

    const delivery = this.delivery();
    const items: OrderItem[] = this.cart.items().map((item) => ({
      productId: item.productId,
      slug: item.slug,
      name: item.name,
      category: item.category,
      image: item.image,
      price: item.price,
      size: item.size,
      color: item.color,
      qty: item.qty,
    }));
    const subtotal = this.cart.subtotal();
    const discount = this.cart.discount();
    const promo = this.cart.promo();
    const shippingCost = this.cart.shippingFor(delivery);
    const total = this.cart.totalFor(delivery);
    const deliveryLabel = this.checkout.deliveryLabel(delivery);
    const deliveryEstimate = this.checkout.estimateLabel(delivery);

    setTimeout(() => {
      const order = this.orders.create({
        email: shipping.email,
        shipping,
        delivery,
        deliveryLabel,
        deliveryEstimate,
        paymentLabel: paymentLabel(details),
        paymentLast4: details.method === 'card' ? cardLast4(details.cardNumber) : '',
        items,
        subtotal,
        discount,
        promoCode: promo?.code ?? null,
        shippingCost,
        total,
      });
      this.cart.clear();
      this.checkout.reset();
      this.processing.set(false);
      this.toast.ok(`Order ${order.id} confirmed — thank you!`);
      void this.router.navigate(['/confirmation', order.id]);
    }, 1500);
  }
}
