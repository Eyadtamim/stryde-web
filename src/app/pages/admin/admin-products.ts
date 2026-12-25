import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';
import { imageUrl } from '../../core/api.config';
import { ToastService } from '../../core/toast.service';
import { Product, formatMoney } from '../../models/models';

@Component({
  selector: 'app-admin-products',
  imports: [RouterLink],
  templateUrl: './admin-products.html',
  styleUrl: './admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminProducts {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(false);
  protected readonly term = signal('');

  constructor() {
    inject(Title).setTitle('Products — STRYDE admin');
    this.reload();
  }

  protected reload(): void {
    this.loading.set(true);
    this.admin.listProducts(this.term()).subscribe({
      next: (items) => {
        this.products.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.toast.err('Could not load products');
      },
    });
  }

  protected search(event: Event): void {
    this.term.set((event.target as HTMLInputElement).value);
    this.reload();
  }

  protected remove(product: Product): void {
    const confirmed = window.confirm(`Delete ${product.name}? It disappears from the storefront.`);
    if (!confirmed) return;

    this.admin.deleteProduct(product.id).subscribe({
      next: () => {
        this.toast.ok(`${product.name} deleted`);
        this.reload();
      },
      error: () => this.toast.err('Could not delete that product'),
    });
  }

  protected money(value: number): string {
    return formatMoney(value);
  }

  protected thumb(product: Product): string {
    return imageUrl(product.images[0] ?? '');
  }
}
