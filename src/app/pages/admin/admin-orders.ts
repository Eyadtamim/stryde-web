import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { AdminService } from '../../core/admin.service';
import { ToastService } from '../../core/toast.service';
import { Order, formatMoney } from '../../models/models';

const STATUSES = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.html',
  styleUrl: './admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminOrders {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly orders = signal<Order[]>([]);
  protected readonly loading = signal(false);
  protected readonly filter = signal('');
  protected readonly statuses = STATUSES;

  constructor() {
    inject(Title).setTitle('Orders — STRYDE admin');
    this.reload();
  }

  protected reload(): void {
    this.loading.set(true);
    this.admin.listOrders(this.filter()).subscribe({
      next: (items) => {
        this.orders.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.err('Could not load orders');
      },
    });
  }

  protected setFilter(event: Event): void {
    this.filter.set((event.target as HTMLSelectElement).value);
    this.reload();
  }

  protected changeStatus(order: Order, event: Event): void {
    const status = (event.target as HTMLSelectElement).value;
    if (status === order.status) return;

    this.admin.updateOrderStatus(order.orderNumber, status).subscribe({
      next: (updated) => {
        this.orders.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item)),
        );
        this.toast.ok(`Order ${updated.id} marked ${updated.status}`);
      },
      error: () => this.toast.err('Could not update that order'),
    });
  }

  protected money(value: number): string {
    return formatMoney(value);
  }

  protected placedOn(iso: string): string {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
}
