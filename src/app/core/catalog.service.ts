import { Injectable } from '@angular/core';
import { CATEGORY_CONFIG, PRODUCTS } from '../data/catalog.data';
import { CategoryConfig, CategorySlug, Product } from '../models/models';

interface Field {
  text: string;
  weight: number;
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  readonly products: Product[] = PRODUCTS;

  readonly bestSellers: Product[] = PRODUCTS.filter((p) => p.bestSeller).sort(
    (a, b) => a.featuredOrder - b.featuredOrder,
  );

  bySlug(slug: string): Product | undefined {
    return PRODUCTS.find((p) => p.slug === slug || p.id === slug);
  }

  byId(id: string): Product | undefined {
    return PRODUCTS.find((p) => p.id === id);
  }

  byCategory(slug: CategorySlug): Product[] {
    if (slug === 'bestsellers') return this.bestSellers;
    return PRODUCTS.filter((p) => p.collections.includes(slug)).sort(
      (a, b) => a.featuredOrder - b.featuredOrder,
    );
  }

  categoryConfig(slug: string): CategoryConfig | undefined {
    return CATEGORY_CONFIG[slug as CategorySlug];
  }

  categoryCount(slug: CategorySlug): number {
    return this.byCategory(slug).length;
  }

  search(query: string, pool: Product[] = PRODUCTS): Product[] {
    const tokens = query
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length > 0);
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
      { text: product.colors.map((c) => c.name).join(' '), weight: 1.5 },
      { text: product.collections.join(' ') + ' ' + (product.badge ?? ''), weight: 1 },
      { text: product.description, weight: 0.6 },
    ];

    let total = 0;
    for (const field of fields) {
      const text = field.text.toLowerCase();
      if (pattern.test(text)) total += field.weight;
    }
    if (token.length >= 4 && fields.some((f) => f.text.toLowerCase().includes(token))) {
      total += 0.5;
    }
    return total;
  }

  private escape(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
