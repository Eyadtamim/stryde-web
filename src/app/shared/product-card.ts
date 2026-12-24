import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { FavoritesService } from '../core/favorites.service';
import { ToastService } from '../core/toast.service';
import { Product, formatMoney } from '../models/models';
import { Icon } from './icon';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, Icon],
  templateUrl: './product-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  readonly product = input.required<Product>();

  private readonly cart = inject(CartService);
  private readonly favorites = inject(FavoritesService);
  private readonly toast = inject(ToastService);

  protected readonly price = computed(() => formatMoney(this.product().price));
  protected readonly oldPrice = computed(() => {
    const value = this.product().oldPrice;
    return value ? formatMoney(value) : null;
  });
  protected readonly isFav = computed(() => this.favorites.ids().includes(this.product().id));
  protected readonly badgeLabel = computed(() => {
    switch (this.product().badge) {
      case 'BEST SELLER':
        return 'Best seller';
      case 'NEW':
        return 'New';
      case 'EXCLUSIVE':
        return 'Exclusive';
      case 'SOLD OUT':
        return 'Sold out';
      default:
        return '';
    }
  });
  protected readonly badgeClass = computed(() => {
    switch (this.product().badge) {
      case 'NEW':
        return 'pbadge red';
      case 'SOLD OUT':
        return 'pbadge sold';
      default:
        return 'pbadge';
    }
  });

  protected toggleFav(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.favorites.toggle(this.product());
  }

  protected quickAdd(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const product = this.product();
    const size = product.sizes.find((s) => !(product.outOfStockSizes ?? []).includes(s));
    if (!size) {
      this.toast.err(`${product.name} is out of stock`);
      return;
    }
    this.cart.add(product, size, product.colors[0]?.name ?? 'Default');
  }
}
