import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { formatDateShort } from '../../core/format';
import { OrdersService } from '../../core/orders.service';
import { formatMoney } from '../../models/models';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-confirmation',
  imports: [RouterLink, Icon],
  templateUrl: './confirmation.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationPage {
  private readonly orders = inject(OrdersService);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);

  protected readonly orderId = signal('');
  protected readonly tracking = signal(false);

  protected readonly order = computed(() => this.orders.byId(this.orderId()));
  protected readonly steps = computed(() => {
    const order = this.order();
    return order ? this.orders.trackSteps(order) : [];
  });
  protected readonly placedOn = computed(() => {
    const order = this.order();
    return order ? formatDateShort(order.createdAt) : '';
  });

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') ?? '';
      this.orderId.set(id);
      this.tracking.set(false);
      this.title.setTitle(`Order ${id} — STRYDE`);
    });
  }

  protected money(value: number): string {
    return formatMoney(value);
  }

  protected toggleTracking(): void {
    this.tracking.update((open) => !open);
  }

  protected lineTotal(price: number, qty: number): string {
    return formatMoney(price * qty);
  }
}
