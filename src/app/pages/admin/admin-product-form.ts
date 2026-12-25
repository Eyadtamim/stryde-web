import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminService, ProductInput } from '../../core/admin.service';
import { imageUrl } from '../../core/api.config';
import { friendlyError } from '../../core/errors';
import { ToastService } from '../../core/toast.service';
import { Product } from '../../models/models';

interface ColorInput {
  name: string;
  hex: string;
}

interface FormState {
  name: string;
  slug: string;
  category: string;
  type: string;
  gender: string;
  collections: string[];
  price: string;
  oldPrice: string;
  stock: string;
  description: string;
  images: string[];
  colors: ColorInput[];
  colorTags: string;
  sizes: string;
  outOfStockSizes: string;
  badge: string;
  bestSeller: boolean;
  soldOut: boolean;
  featuredOrder: string;
}

const COLLECTIONS = ['new', 'women', 'men', 'kids', 'sport', 'sale'];
const TYPES = ['Sneakers', 'Running', 'Apparel'];
const GENDERS = ['Women', 'Men', 'Kids'];
const BADGES = ['', 'NEW', 'BEST SELLER', 'EXCLUSIVE', 'SOLD OUT'];

const EMPTY: FormState = {
  name: '',
  slug: '',
  category: '',
  type: 'Sneakers',
  gender: 'Women',
  collections: [],
  price: '',
  oldPrice: '',
  stock: '0',
  description: '',
  images: [],
  colors: [{ name: '', hex: '#111111' }],
  colorTags: '',
  sizes: '',
  outOfStockSizes: '',
  badge: '',
  bestSeller: false,
  soldOut: false,
  featuredOrder: '0',
};

const splitList = (value: string): string[] =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

function fromProduct(product: Product): FormState {
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    type: product.type,
    gender: product.gender,
    collections: [...(product.collections ?? [])],
    price: String(product.price),
    oldPrice: product.oldPrice ? String(product.oldPrice) : '',
    stock: String(product.stock ?? 0),
    description: product.description,
    images: [...(product.images ?? [])],
    colors: (product.colors ?? []).map((color) => ({ name: color.name, hex: color.hex })),
    colorTags: (product.colorTags ?? []).join(', '),
    sizes: (product.sizes ?? []).join(', '),
    outOfStockSizes: (product.outOfStockSizes ?? []).join(', '),
    badge: product.badge ?? '',
    bestSeller: Boolean(product.bestSeller),
    soldOut: Boolean(product.soldOut),
    featuredOrder: String(product.featuredOrder ?? 0),
  };
}

@Component({
  selector: 'app-admin-product-form',
  imports: [RouterLink],
  templateUrl: './admin-product-form.html',
  styleUrl: './admin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminProductForm {
  private readonly admin = inject(AdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly collections = COLLECTIONS;
  protected readonly types = TYPES;
  protected readonly genders = GENDERS;
  protected readonly badges = BADGES;

  protected readonly editingId = signal<string | null>(null);
  protected readonly form = signal<FormState>({ ...EMPTY });
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly imageDraft = signal('');

  protected readonly heading = computed(() =>
    this.editingId() ? 'Edit product' : 'New product',
  );

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      inject(Title).setTitle('New product — STRYDE admin');
      return;
    }

    this.editingId.set(id);
    inject(Title).setTitle('Edit product — STRYDE admin');
    this.admin.getProduct(id).subscribe({
      next: (product) => this.form.set(fromProduct(product)),
      error: () => this.toast.err('Could not load that product'),
    });
  }

  protected set(field: keyof FormState, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
    this.form.update((state) => ({ ...state, [field]: value }));
  }

  protected setFlag(field: 'bestSeller' | 'soldOut', event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.form.update((state) => ({ ...state, [field]: checked }));
  }

  protected toggleCollection(slug: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.form.update((state) => ({
      ...state,
      collections: checked
        ? [...state.collections, slug]
        : state.collections.filter((entry) => entry !== slug),
    }));
  }

  protected hasCollection(slug: string): boolean {
    return this.form().collections.includes(slug);
  }

  protected setColor(index: number, field: keyof ColorInput, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.form.update((state) => ({
      ...state,
      colors: state.colors.map((color, position) =>
        position === index ? { ...color, [field]: value } : color,
      ),
    }));
  }

  protected addColor(): void {
    this.form.update((state) => ({ ...state, colors: [...state.colors, { name: '', hex: '#111111' }] }));
  }

  protected removeColor(index: number): void {
    this.form.update((state) => ({
      ...state,
      colors: state.colors.filter((_, position) => position !== index),
    }));
  }

  protected setImageDraft(event: Event): void {
    this.imageDraft.set((event.target as HTMLInputElement).value);
  }

  protected addImage(): void {
    const url = this.imageDraft().trim();
    if (!url) return;
    this.form.update((state) => ({ ...state, images: [...state.images, url] }));
    this.imageDraft.set('');
  }

  protected removeImage(index: number): void {
    this.form.update((state) => ({
      ...state,
      images: state.images.filter((_, position) => position !== index),
    }));
  }

  protected upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploading.set(true);
    this.admin.uploadImage(file).subscribe({
      next: (uploaded) => {
        this.form.update((state) => ({ ...state, images: [...state.images, uploaded.path] }));
        this.uploading.set(false);
        input.value = '';
        this.toast.ok('Image uploaded');
      },
      error: (error) => {
        this.uploading.set(false);
        input.value = '';
        this.toast.err(friendlyError(error, 'That image could not be uploaded. Try another file.'));
      },
    });
  }

  protected preview(path: string): string {
    return imageUrl(path);
  }

  protected save(): void {
    if (this.saving()) return;

    const state = this.form();
    if (!state.name.trim() || !state.category.trim()) {
      this.toast.err('Name and category are required');
      return;
    }

    const input: ProductInput = {
      name: state.name.trim(),
      slug: state.slug.trim() || undefined,
      category: state.category.trim(),
      type: state.type,
      gender: state.gender,
      collections: state.collections,
      price: Number(state.price) || 0,
      oldPrice: state.oldPrice ? Number(state.oldPrice) : null,
      stock: Number(state.stock) || 0,
      description: state.description.trim(),
      images: state.images,
      colors: state.colors.filter((color) => color.name.trim()),
      colorTags: splitList(state.colorTags),
      sizes: splitList(state.sizes),
      outOfStockSizes: splitList(state.outOfStockSizes),
      badge: state.badge || null,
      bestSeller: state.bestSeller,
      soldOut: state.soldOut,
      featuredOrder: Number(state.featuredOrder) || 0,
    };

    const id = this.editingId();
    this.saving.set(true);
    const request = id ? this.admin.updateProduct(id, input) : this.admin.createProduct(input);

    request.subscribe({
      next: (product) => {
        this.saving.set(false);
        this.toast.ok(`${product.name} saved`);
        void this.router.navigate(['/admin/products']);
      },
      error: (error) => {
        this.saving.set(false);
        this.toast.err(friendlyError(error, 'Could not save that product. Try again in a moment.'));
      },
    });
  }
}
