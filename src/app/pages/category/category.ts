import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { PRICE_RANGES } from '../../data/catalog.data';
import { CategorySlug, Product } from '../../models/models';
import { Icon } from '../../shared/icon';
import { ProductCard } from '../../shared/product-card';
import { SizeGuide } from '../../shared/size-guide';

type Panel = 'category' | 'size' | 'color' | 'price' | 'sort';
type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'name';
type ChipKey = 'category' | 'size' | 'color' | 'price';

interface Chip {
  key: ChipKey;
  value: string;
  label: string;
}

interface Option {
  value: string;
  label: string;
  count: number;
  hex?: string;
}

const PAGE_SIZE = 8;
const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const COLOR_META: Record<string, { label: string; hex: string }> = {
  white: { label: 'White', hex: '#f4f4f4' },
  black: { label: 'Black', hex: '#151515' },
  red: { label: 'Red', hex: '#d71920' },
  pink: { label: 'Pink', hex: '#f3c6d3' },
  pastel: { label: 'Pastel', hex: '#e7c9e8' },
  blue: { label: 'Blue', hex: '#9db8f0' },
  grey: { label: 'Grey', hex: '#a9a9a9' },
  brown: { label: 'Brown / Tan', hex: '#c98a3c' },
  orange: { label: 'Orange', hex: '#f07a3c' },
  yellow: { label: 'Yellow', hex: '#f2d14b' },
};
const TYPE_ORDER = ['Sneakers', 'Running', 'Apparel'];

function sizeRank(size: string): number {
  const index = SIZE_ORDER.indexOf(size.toUpperCase());
  if (index >= 0) return index;
  const numeric = Number(size);
  return Number.isFinite(numeric) ? 100 + numeric : 999;
}

@Component({
  selector: 'app-category',
  imports: [RouterLink, Icon, ProductCard, SizeGuide],
  templateUrl: './category.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryPage {
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);

  protected readonly slug = signal('');
  protected readonly config = computed(() => this.catalog.categoryConfig(this.slug()));
  protected readonly pending = computed(() => !this.catalog.loaded() && !this.catalog.error());
  protected readonly baseProducts = computed<Product[]>(() =>
    this.config() ? this.catalog.byCategory(this.slug() as CategorySlug) : [],
  );

  protected readonly types = signal<string[]>([]);
  protected readonly sizes = signal<string[]>([]);
  protected readonly colors = signal<string[]>([]);
  protected readonly prices = signal<string[]>([]);
  protected readonly sort = signal<SortKey>('featured');
  protected readonly openPanel = signal<Panel | null>(null);
  protected readonly visibleCount = signal(PAGE_SIZE);
  protected readonly guideOpen = signal(false);

  protected readonly sortOptions: Array<{ value: SortKey; label: string }> = [
    { value: 'featured', label: 'Featured' },
    { value: 'newest', label: 'Newest' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'name', label: 'Name: A–Z' },
  ];

  protected readonly typeOptions = computed<Option[]>(() => {
    const pool = this.baseProducts();
    return [...new Set(pool.map((p) => p.type))]
      .sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b))
      .map((type) => ({
        value: type,
        label: type,
        count: pool.filter((p) => p.type === type).length,
      }));
  });

  protected readonly sizeOptions = computed<Option[]>(() => {
    const pool = this.baseProducts();
    return [...new Set(pool.flatMap((p) => p.sizes))]
      .sort((a, b) => sizeRank(a) - sizeRank(b))
      .map((size) => ({
        value: size,
        label: size,
        count: pool.filter((p) => p.sizes.includes(size)).length,
      }));
  });

  protected readonly colorOptions = computed<Option[]>(() => {
    const pool = this.baseProducts();
    return [...new Set(pool.flatMap((p) => p.colorTags))].map((color) => {
      const meta = COLOR_META[color] ?? { label: color, hex: '#ccc' };
      return {
        value: color,
        label: meta.label,
        hex: meta.hex,
        count: pool.filter((p) => p.colorTags.includes(color)).length,
      };
    });
  });

  protected readonly priceOptions = computed<Option[]>(() =>
    PRICE_RANGES.map((range) => ({
      value: range.id,
      label: range.label,
      count: this.baseProducts().filter((p) => p.price >= range.min && p.price <= range.max).length,
    })),
  );

  protected readonly hasFilters = computed(
    () =>
      this.types().length + this.sizes().length + this.colors().length + this.prices().length > 0,
  );

  protected readonly filtered = computed<Product[]>(() => {
    const types = this.types();
    const sizes = this.sizes();
    const colors = this.colors();
    const prices = this.prices();
    const ranges = PRICE_RANGES.filter((range) => prices.includes(range.id));

    const matched = this.baseProducts().filter((product) => {
      if (types.length && !types.includes(product.type)) return false;
      if (sizes.length && !sizes.some((size) => product.sizes.includes(size))) return false;
      if (colors.length && !colors.some((color) => product.colorTags.includes(color))) return false;
      if (ranges.length && !ranges.some((r) => product.price >= r.min && product.price <= r.max)) {
        return false;
      }
      return true;
    });

    return this.sortList(matched, this.sort());
  });

  protected readonly visibleProducts = computed(() =>
    this.filtered().slice(0, this.visibleCount()),
  );
  protected readonly hasMore = computed(() => this.filtered().length > this.visibleCount());
  protected readonly remainingCount = computed(() =>
    Math.max(0, this.filtered().length - this.visibleCount()),
  );

  protected readonly sortLabel = computed(
    () => this.sortOptions.find((option) => option.value === this.sort())?.label ?? 'Featured',
  );

  protected readonly chips = computed<Chip[]>(() => {
    const list: Chip[] = [];
    for (const value of this.types()) list.push({ key: 'category', value, label: `Category: ${value}` });
    for (const value of this.sizes()) list.push({ key: 'size', value, label: `Size: ${value}` });
    for (const value of this.colors()) {
      list.push({ key: 'color', value, label: `Color: ${COLOR_META[value]?.label ?? value}` });
    }
    for (const value of this.prices()) {
      const range = PRICE_RANGES.find((r) => r.id === value);
      if (range) list.push({ key: 'price', value, label: range.label });
    }
    return list;
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const next = params.get('slug') ?? '';
      if (next !== this.slug()) {
        this.slug.set(next);
        this.resetState();
        const config = this.catalog.categoryConfig(next);
        this.title.setTitle(config ? `${config.title} — STRYDE` : 'Page not found — STRYDE');
      }
    });
  }

  protected togglePanel(panel: Panel): void {
    this.openPanel.update((current) => (current === panel ? null : panel));
  }

  protected closePanel(): void {
    this.openPanel.set(null);
  }

  protected toggleType(value: string): void {
    this.types.update((list) => this.toggle(list, value));
    this.afterFilterChange();
  }

  protected toggleSize(value: string): void {
    this.sizes.update((list) => this.toggle(list, value));
    this.afterFilterChange();
  }

  protected toggleColor(value: string): void {
    this.colors.update((list) => this.toggle(list, value));
    this.afterFilterChange();
  }

  protected togglePrice(value: string): void {
    this.prices.update((list) => this.toggle(list, value));
    this.afterFilterChange();
  }

  protected setSort(value: SortKey): void {
    this.sort.set(value);
    this.openPanel.set(null);
    this.visibleCount.set(PAGE_SIZE);
  }

  protected clearFilters(): void {
    this.types.set([]);
    this.sizes.set([]);
    this.colors.set([]);
    this.prices.set([]);
    this.visibleCount.set(PAGE_SIZE);
    this.openPanel.set(null);
  }

  protected clearSort(): void {
    this.sort.set('featured');
  }

  protected removeChip(chip: Chip): void {
    const map = {
      category: this.types,
      size: this.sizes,
      color: this.colors,
      price: this.prices,
    };
    map[chip.key].update((list) => list.filter((value) => value !== chip.value));
    this.afterFilterChange();
  }

  protected loadMore(): void {
    this.visibleCount.update((count) => count + PAGE_SIZE);
  }

  private resetState(): void {
    this.clearFilters();
    this.sort.set('featured');
    this.visibleCount.set(PAGE_SIZE);
    this.guideOpen.set(false);
  }

  private afterFilterChange(): void {
    this.visibleCount.set(PAGE_SIZE);
  }

  private toggle(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  private sortList(list: Product[], sort: SortKey): Product[] {
    const sorted = [...list];
    switch (sort) {
      case 'newest':
        return sorted.sort(
          (a, b) => b.createdAt.localeCompare(a.createdAt) || a.featuredOrder - b.featuredOrder,
        );
      case 'price-asc':
        return sorted.sort((a, b) => a.price - b.price || a.featuredOrder - b.featuredOrder);
      case 'price-desc':
        return sorted.sort((a, b) => b.price - a.price || a.featuredOrder - b.featuredOrder);
      case 'name':
        return sorted.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return sorted.sort((a, b) => a.featuredOrder - b.featuredOrder);
    }
  }
}
