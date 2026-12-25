import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { formatMoney } from '../../models/models';
import { Icon } from '../../shared/icon';
import { OrderSummary } from '../../shared/order-summary';
import { ProductCard } from '../../shared/product-card';

@Component({
  selector: 'app-bag',
  imports: [RouterLink, Icon, OrderSummary, ProductCard],
  templateUrl: './bag.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BagPage {
  private readonly router = inject(Router);
  private readonly catalog = inject(CatalogService);
  protected readonly cart = inject(CartService);

  protected readonly suggestions = computed(() => this.catalog.bestSellers().slice(0, 4));
  protected readonly itemCountLabel = computed(
    () => `${this.cart.count()} ${this.cart.count() === 1 ? 'item' : 'items'}`,
  );

  constructor() {
    inject(Title).setTitle('Shopping bag — STRYDE');
  }

  protected lineTotal(price: number, qty: number): string {
    return formatMoney(price * qty);
  }

  protected unitPrice(price: number): string {
    return formatMoney(price);
  }

  protected checkout(): void {
    void this.router.navigate(['/checkout/shipping']);
  }
}
