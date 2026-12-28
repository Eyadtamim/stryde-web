import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { FavoritesService } from '../../core/favorites.service';
import { ToastService } from '../../core/toast.service';
import { Product, formatMoney } from '../../models/models';
import { Icon } from '../../shared/icon';
import { ProductCard } from '../../shared/product-card';
import { SizeGuide } from '../../shared/size-guide';

interface GalleryView {
  position: string;
  zoom: number;
  label: string;
}

const VIEWS: GalleryView[] = [
  { position: '50% 50%', zoom: 1, label: 'Full view' },
  { position: '50% 18%', zoom: 1.7, label: 'Upper detail' },
  { position: '50% 82%', zoom: 1.8, label: 'Sole detail' },
];

@Component({
  selector: 'app-product',
  imports: [RouterLink, Icon, ProductCard, SizeGuide],
  templateUrl: './product.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPage {
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly favorites = inject(FavoritesService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);

  protected readonly product = signal<Product | undefined>(undefined);
  protected readonly loading = signal(true);
  protected readonly view = signal(0);
  protected readonly selectedColor = signal('');
  protected readonly selectedSize = signal<string | null>(null);
  protected readonly sizeError = signal(false);
  protected readonly guideOpen = signal(false);
  protected readonly views = VIEWS;

  protected readonly eyebrow = computed(() => {
    const p = this.product();
    if (!p) return '';
    return `${p.gender}'s ${p.type === 'Apparel' ? 'Apparel' : p.category.replace(/^.*'s\s*/, '')}`;
  });

  protected readonly breadcrumbType = computed(() => {
    const p = this.product();
    if (!p) return '';
    return p.type === 'Apparel' ? 'Clothing' : 'Shoes';
  });

  protected readonly categoryLink = computed(() => {
    const p = this.product();
    return p ? ['/category', p.gender.toLowerCase()] : ['/'];
  });

  protected readonly priceText = computed(() => {
    const p = this.product();
    return p ? formatMoney(p.price) : '';
  });

  protected readonly oldPriceText = computed(() => {
    const p = this.product();
    return p?.oldPrice ? formatMoney(p.oldPrice) : null;
  });

  protected readonly savePercent = computed(() => {
    const p = this.product();
    if (!p?.oldPrice) return 0;
    return Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100);
  });

  protected readonly ctaLabel = computed(
    () => `Add to bag — ${this.product() ? formatMoney(this.product()!.price) : ''}`,
  );

  protected readonly isFav = computed(() => {
    const p = this.product();
    return p ? this.favorites.has(p.id) : false;
  });

  protected readonly activeColor = computed(() => {
    const p = this.product();
    const name = this.selectedColor();
    return p?.colors.find((c) => c.name === name) ?? p?.colors[0];
  });

  protected readonly inStockSizes = computed(() => {
    const p = this.product();
    if (!p) return [];
    return p.sizes.filter((size) => !(p.outOfStockSizes ?? []).includes(size));
  });

  protected readonly isOutOfStockSize = (size: string): boolean => {
    const p = this.product();
    return !!p && (p.outOfStockSizes ?? []).includes(size);
  };

  protected readonly canAdd = computed(() => {
    const p = this.product();
    return !!p && !p.soldOut && !!this.selectedSize();
  });

  protected readonly related = computed<Product[]>(() => {
    const current = this.product();
    if (!current) return [];
    const scored = this.catalog.products()
      .filter((p) => p.id !== current.id)
      .map((p) => ({
        p,
        score:
          (p.type === current.type ? 3 : 0) +
          (p.gender === current.gender ? 2 : 0) +
          (p.collections.some((c) => current.collections.includes(c)) ? 1 : 0) +
          (p.price >= current.price - 40 && p.price <= current.price + 40 ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score || a.p.featuredOrder - b.p.featuredOrder);
    return scored.slice(0, 4).map((entry) => entry.p);
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const slug = params.get('slug') ?? '';
      const cached = this.catalog.bySlug(slug);
      if (cached) this.applyProduct(cached);
      else {
        this.product.set(undefined);
        this.loading.set(true);
      }

      this.catalog.fetchProduct(slug).subscribe((fetched) => {
        this.loading.set(false);
        if (!fetched) {
          this.product.set(undefined);
          this.selectedSize.set(null);
          this.title.setTitle('Product not found — STRYDE');
          return;
        }
        if (this.product()?.id === fetched.id) {
          this.product.set(fetched);
          return;
        }
        this.applyProduct(fetched);
      });
    });
  }

  private applyProduct(found: Product): void {
    this.product.set(found);
    this.view.set(0);
    this.sizeError.set(false);
    this.guideOpen.set(false);
    this.selectedColor.set(found.colors[0]?.name ?? '');
    const available = found.sizes.filter((size) => !(found.outOfStockSizes ?? []).includes(size));
    const preferred = available.includes('L') ? 'L' : available.includes('M') ? 'M' : available[0] ?? null;
    this.selectedSize.set(found.soldOut ? null : preferred);
    this.title.setTitle(`${found.name} — STRYDE`);
  }

  protected setView(index: number): void {
    this.view.set(index);
  }

  protected selectColor(name: string): void {
    this.selectedColor.set(name);
  }

  protected selectSize(size: string): void {
    const p = this.product();
    if (!p || this.isOutOfStockSize(size)) return;
    this.selectedSize.set(size);
    this.sizeError.set(false);
  }

  protected addToBag(): void {
    const p = this.product();
    if (!p) return;
    if (p.soldOut) {
      this.toast.err(`${p.name} is sold out`);
      return;
    }
    const size = this.selectedSize();
    if (!size) {
      this.sizeError.set(true);
      this.toast.err('Please select a size');
      return;
    }
    const color = this.activeColor()?.name ?? 'Default';
    const added = this.cart.add(p, size, color);
    if (added) this.sizeError.set(false);
  }

  protected toggleFav(): void {
    const p = this.product();
    if (p) this.favorites.toggle(p);
  }

  protected mainTransform(): string {
    const v = VIEWS[this.view()];
    return `scale(${v.zoom})`;
  }

  protected mainPosition(): string {
    return VIEWS[this.view()].position;
  }
}
