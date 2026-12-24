import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Product } from '../models/models';
import { readStorage, writeStorage } from './storage';
import { ToastService } from './toast.service';

const FAVORITES_KEY = 'stryde.favorites.v1';

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly toast = inject(ToastService);

  readonly ids = signal<string[]>(readStorage<string[]>(FAVORITES_KEY, []));
  readonly count = computed(() => this.ids().length);

  constructor() {
    effect(() => writeStorage(FAVORITES_KEY, this.ids()));
  }

  has(productId: string): boolean {
    return this.ids().includes(productId);
  }

  toggle(product: Product): void {
    if (this.has(product.id)) {
      this.ids.update((list) => list.filter((id) => id !== product.id));
      this.toast.info(`Removed from favorites — ${product.name}`);
    } else {
      this.ids.update((list) => [...list, product.id]);
      this.toast.ok(`Added to favorites — ${product.name}`);
    }
  }

  remove(productId: string, productName?: string): void {
    if (!this.has(productId)) return;
    this.ids.update((list) => list.filter((id) => id !== productId));
    this.toast.info(productName ? `Removed from favorites — ${productName}` : 'Removed from favorites');
  }

  clear(): void {
    this.ids.set([]);
  }
}
