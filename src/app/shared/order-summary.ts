import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { DeliveryMethod, formatMoney } from '../models/models';
import { Icon } from './icon';

@Component({
  selector: 'app-order-summary',
  imports: [Icon, RouterLink],
  templateUrl: './order-summary.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderSummary {
  protected readonly cart = inject(CartService);

  readonly mode = input<'bag' | 'checkout'>('bag');
  readonly delivery = input<DeliveryMethod>('standard');
  readonly ctaLabel = input('Proceed to checkout');
  readonly ctaDisabled = input(false);
  readonly busy = input(false);
  readonly cta = output<void>();

  protected readonly promoInput = signal('');
  protected readonly modeLabel = computed(() => (this.mode() === 'bag' ? 'Estimated total' : 'Total'));
  protected readonly shippingText = computed(() =>
    this.mode() === 'bag' ? this.cart.shippingLabel('standard') : this.cart.shippingLabel(this.delivery()),
  );
  protected readonly totalText = computed(() =>
    formatMoney(this.cart.totalFor(this.mode() === 'bag' ? 'standard' : this.delivery())),
  );
  protected readonly freeShipGap = computed(() => formatMoney(this.cart.amountToFreeShipping()));

  protected money(value: number): string {
    return formatMoney(value);
  }

  protected lineTotal(price: number, qty: number): string {
    return formatMoney(price * qty);
  }

  protected onPromoInput(event: Event): void {
    this.promoInput.set((event.target as HTMLInputElement).value);
  }

  protected applyPromo(event?: Event): void {
    event?.preventDefault();
    if (this.cart.applyPromo(this.promoInput())) this.promoInput.set('');
  }

  protected applyHint(code: string): void {
    this.promoInput.set(code);
    this.applyPromo();
  }

  protected removePromo(): void {
    this.cart.removePromo();
  }
}
