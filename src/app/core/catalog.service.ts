import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, tap } from 'rxjs';
import { CATEGORY_CONFIG } from '../data/catalog.data';
import { CategoryConfig, CategorySlug, Product } from '../models/models';
import { apiUrl, imageUrl } from './api.config';

interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  pages: number;
}

interface CategorySummary {
  slug: string;
  title: string;
  tagline: string;
  productCount: number;
}

interface Field {
  text: string;
  weight: number;
}

const byFeatured = (a: Product, b: Product) => a.featuredOrder - b.featuredOrder;

function mapProduct(product: Product): Product {
  return { ...product, images: (product.images ?? []).map(imageUrl) };
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<CategoryConfig[]>([]);
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal('');

  readonly bestSellers = computed(() =>
    this.products()
      .filter((product) => product.bestSeller)
      .sort(byFeatured),
  );

  load(force = false): Observable<Product[]> {
    if (this.loaded() && !force) return of(this.products());

    this.loading.set(true);
    this.error.set('');

    return forkJoin({
      products: this.http.get<ProductListResponse>(apiUrl('/products?limit=100&sort=featured')),
      categories: this.http
        .get<{ items: CategorySummary[] }>(apiUrl('/categories'))
        .pipe(catchError(() => of({ items: [] as CategorySummary[] }))),
    }).pipe(
      map(({ products, categories }) => {
        this.products.set(products.items.map(mapProduct));
        this.categories.set(
          categories.items.map((category) => ({
            slug: category.slug as CategorySlug,
            title: category.title,
            tagline: category.tagline,
          })),
        );
        this.loading.set(false);
        this.loaded.set(true);
        return this.products();
      }),
      catchError(() => {
        this.loading.set(false);
        this.error.set('We could not reach the store right now. Please refresh in a moment.');
        return of(this.products());
      }),
    );
  }

  fetchProduct(slug: string): Observable<Product | undefined> {
    return this.http.get<{ product: Product }>(apiUrl(`/products/${encodeURIComponent(slug)}`)).pipe(
      map((response) => mapProduct(response.product)),
      tap((product) => {
        this.products.update((list) => {
          const index = list.findIndex((item) => item.id === product.id);
          if (index === -1) return [...list, product];
          const next = [...list];
          next[index] = product;
          return next;
        });
      }),
      catchError(() => of(this.bySlug(slug))),
    );
  }

  bySlug(slug: string): Product | undefined {
    return this.products().find((product) => product.slug === slug || product.id === slug);
  }

  byId(id: string): Product | undefined {
    return this.products().find((product) => product.id === id);
  }

  byCategory(slug: CategorySlug): Product[] {
    if (slug === 'bestsellers') return this.bestSellers();
    return this.products()
      .filter((product) => (product.collections ?? []).includes(slug))
      .sort(byFeatured);
  }

  categoryConfig(slug: string): CategoryConfig | undefined {
    return (
      this.categories().find((category) => category.slug === slug) ??
      CATEGORY_CONFIG[slug as CategorySlug]
    );
  }

  categoryCount(slug: CategorySlug): number {
    return this.byCategory(slug).length;
  }

  search(query: string, pool: Product[] = this.products()): Product[] {
    const tokens = query
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length > 0);
    if (tokens.length === 0) return [];

    const scored = pool
      .map((product) => ({
        product,
        score: tokens.reduce((sum, token) => sum + this.score(product, token), 0),
      }))
      .filter((entry) => entry.score > 0);

    scored.sort((a, b) => b.score - a.score || a.product.featuredOrder - b.product.featuredOrder);
    return scored.map((entry) => entry.product);
  }

  private score(product: Product, token: string): number {
    const pattern = new RegExp('(^|[^a-z0-9])' + this.escape(token));
    const fields: Field[] = [
      { text: product.name, weight: 6 },
      { text: product.category, weight: 3 },
      { text: product.type, weight: 3 },
      { text: product.gender, weight: 2 },
      { text: (product.colors ?? []).map((color) => color.name).join(' '), weight: 1.5 },
      { text: (product.collections ?? []).join(' ') + ' ' + (product.badge ?? ''), weight: 1 },
      { text: product.description, weight: 0.6 },
    ];

    let total = 0;
    for (const field of fields) {
      const text = field.text.toLowerCase();
      if (pattern.test(text)) total += field.weight;
    }
    if (token.length >= 4 && fields.some((field) => field.text.toLowerCase().includes(token))) {
      total += 0.5;
    }
    return total;
  }

  private escape(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
