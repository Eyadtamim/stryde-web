import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { CategorySlug } from '../../models/models';
import { Icon } from '../../shared/icon';
import { ProductCard } from '../../shared/product-card';

interface Tile {
  slug: CategorySlug;
  title: string;
  img: string;
  count: number;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, ProductCard],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly catalog = inject(CatalogService);

  protected readonly bestSellers = computed(() => this.catalog.bestSellers().slice(0, 4));
  protected readonly showAllTiles = signal(false);

  constructor() {
    inject(Title).setTitle('STRYDE — Own Your Pace');
  }

  private readonly allTiles = computed<Tile[]>(() => [
    { slug: 'women', title: 'Women', img: '/images/tile-women.jpg', count: this.catalog.categoryCount('women') },
    { slug: 'men', title: 'Men', img: '/images/tile-men.jpg', count: this.catalog.categoryCount('men') },
    { slug: 'kids', title: 'Kids', img: '/images/tile-kids.jpg', count: this.catalog.categoryCount('kids') },
    { slug: 'sport', title: 'Sport', img: '/images/tile-sport.jpg', count: this.catalog.categoryCount('sport') },
    { slug: 'new', title: 'New arrivals', img: '/images/k-p1.jpg', count: this.catalog.categoryCount('new') },
    { slug: 'sale', title: 'Sale', img: '/images/s-p3.jpg', count: this.catalog.categoryCount('sale') },
  ]);

  protected readonly tiles = computed(() =>
    this.showAllTiles() ? this.allTiles() : this.allTiles().slice(0, 4),
  );

  protected toggleTiles(): void {
    this.showAllTiles.update((value) => !value);
  }

  protected scrollToCategories(): void {
    document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
