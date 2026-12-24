import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { ToastService } from '../../core/toast.service';
import { readStorage, writeStorage } from '../../core/storage';
import { formatMoney } from '../../models/models';
import { Icon } from '../../shared/icon';

interface OutfitItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  size: string;
  color: string;
}

interface Outfit {
  name: string;
  items: OutfitItem[];
  total: number;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'ai';
  text: string;
  lead?: string;
  outfit?: Outfit;
}

interface FitProfile {
  height: number;
  weight: number;
  usualSize: string;
  fit: string;
}

interface FitDraft {
  height: string;
  weight: string;
  usualSize: string;
  fit: string;
}

const FIT_KEY = 'stryde.fit.v1';
const DEFAULT_FIT: FitProfile = { height: 178, weight: 72, usualSize: 'L', fit: 'Regular' };
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const FITS = ['Slim', 'Regular', 'Relaxed'];
const QUICK_PROMPTS = ['Build a running kit', "What's my size?", 'Style my hoodie', 'Gift under $100'];
const TRENDING_PROMPTS = [
  'Running shoes that fit wide feet',
  'What should I layer for 12°C?',
  'Complete my hoodie look',
];

@Component({
  selector: 'app-ai-stylist',
  imports: [RouterLink, Icon],
  templateUrl: './ai-stylist.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiStylistPage {
  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly chatBody = viewChild<ElementRef<HTMLDivElement>>('chatBody');
  private readonly chatInput = viewChild<ElementRef<HTMLInputElement>>('chatInput');
  private seq = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected readonly quickPrompts = QUICK_PROMPTS;
  protected readonly trendingPrompts = TRENDING_PROMPTS;
  protected readonly sizes = SIZES;
  protected readonly fits = FITS;

  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly typing = signal(false);
  protected readonly input = signal('');
  protected readonly addedIds = signal<number[]>([]);

  protected readonly fit = signal<FitProfile>(this.normalizeFit(readStorage<FitProfile>(FIT_KEY, DEFAULT_FIT)));
  protected readonly editOpen = signal(false);
  protected readonly fitDraft = signal<FitDraft>(this.toDraft(this.fit()));
  protected readonly fitError = signal('');

  protected readonly fitAccuracy = computed(() => {
    const f = this.fit();
    let score = 86;
    if (f.height >= 160 && f.height <= 195) score += 3;
    if (f.weight >= 55 && f.weight <= 95) score += 3;
    if (SIZES.includes(f.usualSize)) score += 2;
    return Math.min(98, score);
  });

  protected readonly styleMatch = computed(() => {
    const f = this.fit();
    const complete = f.height > 0 && f.weight > 0 && SIZES.includes(f.usualSize);
    return complete ? 88 : 82;
  });

  constructor() {
    inject(Title).setTitle('STRYDE AI Stylist — Own Your Pace');

    effect(() => writeStorage(FIT_KEY, this.fit()));
    this.destroyRef.onDestroy(() => {
      if (this.timer) clearTimeout(this.timer);
    });

    const weekend = this.buildWeekend();
    this.messages.set([
      {
        id: ++this.seq,
        role: 'user',
        text: 'Style me a casual weekend look — size L, keep it under $180.',
      },
      {
        id: ++this.seq,
        role: 'ai',
        lead: "Done — here's a 2-piece look that works all weekend.",
        text: " The Stryde Wedge keeps it clean and the Essential Tee layers easily under a jacket. Fit match 94% based on your Fit Profile and 12k similar members.",
        outfit: weekend,
      },
    ]);
  }

  protected onInput(event: Event): void {
    this.input.set((event.target as HTMLInputElement).value);
  }

  protected send(event?: Event, preset?: string): void {
    event?.preventDefault();
    const raw = (preset ?? this.input()).trim();
    if (!raw || this.typing()) return;
    this.input.set('');
    this.messages.update((list) => [...list, { id: ++this.seq, role: 'user', text: raw }]);
    this.typing.set(true);
    this.scrollSoon();

    this.timer = setTimeout(() => {
      const reply = this.buildReply(raw);
      this.messages.update((list) => [...list, { id: ++this.seq, role: 'ai', ...reply }]);
      this.typing.set(false);
      this.scrollSoon();
    }, 700 + Math.min(600, raw.length * 14));
  }

  protected ask(prompt: string): void {
    this.send(undefined, prompt);
  }

  protected isAdded(messageId: number): boolean {
    return this.addedIds().includes(messageId);
  }

  protected addOutfit(messageId: number, outfit: Outfit): void {
    let added = 0;
    for (const item of outfit.items) {
      const product = this.catalog.byId(item.productId);
      if (!product) continue;
      if (this.cart.add(product, item.size, item.color, 1, { silent: true })) added++;
    }
    if (!added) {
      this.toast.err('Those pieces are unavailable right now');
      return;
    }
    this.addedIds.update((ids) => [...ids, messageId]);
    this.toast.ok(`Added ${added} ${added === 1 ? 'item' : 'items'} to your bag — ${this.money(outfit.total)}`);
    this.scrollSoon();
  }

  protected editFit(): void {
    this.fitDraft.set(this.toDraft(this.fit()));
    this.fitError.set('');
    this.editOpen.update((open) => !open);
  }

  protected cancelFit(): void {
    this.editOpen.set(false);
    this.fitError.set('');
  }

  protected setFitDraft(field: keyof FitDraft, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.fitDraft.update((d) => ({ ...d, [field]: value }));
    this.fitError.set('');
  }

  protected saveFit(event: Event): void {
    event.preventDefault();
    const d = this.fitDraft();
    const height = Number(d.height);
    const weight = Number(d.weight);
    if (!Number.isFinite(height) || height < 120 || height > 230) {
      this.fitError.set('Height should be between 120 and 230 cm.');
      return;
    }
    if (!Number.isFinite(weight) || weight < 30 || weight > 200) {
      this.fitError.set('Weight should be between 30 and 200 kg.');
      return;
    }
    this.fit.set({ height: Math.round(height), weight: Math.round(weight), usualSize: d.usualSize, fit: d.fit });
    this.editOpen.set(false);
    this.fitError.set('');
    this.toast.ok('Fit Profile updated — your recommendations just got sharper');
  }

  private buildReply(raw: string): { lead: string; text: string; outfit?: Outfit } {
    const t = raw.toLowerCase();
    const size = this.fit().usualSize;
    const shoeSize = this.shoeSizeFor(this.fit());

    if (/\b(my size|what size|which size|fit advice|size guide|how do i fit|true to size)\b/.test(t)) {
      return {
        lead: `You're a size ${size} in apparel and EU ${shoeSize} in sneakers.`,
        text: ` That's based on your Fit Profile (${this.fit().height} cm, ${this.fit().weight} kg, ${this.fit().fit.toLowerCase()} fit). Tops and hoodies are cut relaxed — go true to size, or size down for a closer fit. Sneakers fit true to size; if you're between sizes, go up. Want me to build a look in your sizes?`,
      };
    }

    if (/\b(hoodie|hood|layer|jacket|sweatshirt|12°|cold)\b/.test(t)) {
      return {
        lead: 'Hoodie season, sorted.',
        text: ' The Essential Hoodie in Heather Grey is a relaxed, heavyweight layer — the Court Classic in White keeps the bottom half clean and easy to style. Fit match 94% based on your Fit Profile.',
        outfit: this.buildOutfit('Weekend hoodie layer', [
          ['p-hoodie', 'L', 'Heather Grey'],
          ['p-court-classic', '42', 'White'],
        ]),
      };
    }

    if (/\b(run|running|jog|10k|5k|marathon|sport|gym|training|tempo)\b/.test(t)) {
      return {
        lead: 'Built for tempo days and easy miles.',
        text: ' The Velocity Runner in Crimson brings responsive cushioning, and the Pace Tee in Black is sweat-wicking and cut for movement. Fit match 94% based on your Fit Profile.',
        outfit: this.buildOutfit('Running kit', [
          ['p-velocity', '38', 'Crimson'],
          ['p-pace-tee', 'M', 'Black'],
        ]),
      };
    }

    if (/\b(sneakers?|footwear|shoes?|kicks|trainers)\b/.test(t)) {
      const budget = this.parseBudget(t);
      const wantsRed = /\bred\b/.test(t);

      if (budget !== null && budget < 90) {
        return {
          lead: `Adult sneakers start at $90, so $${budget} is just shy.`,
          text: ' The Court Classic in White is the closest at $90 — clean, classic and true to size if you can stretch a little.',
          outfit: this.buildOutfit('Closest sneaker pick', [['p-court-classic', '42', 'White']]),
        };
      }

      if (wantsRed && budget !== null && budget < 110) {
        return {
          lead: `Red under $${budget} is a tight ask — here’s the smart compromise.`,
          text: ' The Court Low in Black / Red is the pair you really want at $110, just over budget. The Court Classic in White is $90 and keeps you under budget — clean, classic and true to size.',
          outfit: this.buildOutfit('Under-budget sneaker pick', [['p-court-classic', '42', 'White']]),
        };
      }

      if (wantsRed) {
        return {
          lead: 'Red sneakers, coming right up.',
          text: ' The Court Low in Black / Red is the pair — an everyday classic with just enough pop. Fits true to size.',
          outfit: this.buildOutfit('Red sneaker rotation', [['p-court-low', '42', 'Black / Red']]),
        };
      }

      if (budget !== null && budget < 105) {
        return {
          lead: 'Fresh sneakers under budget — sorted.',
          text: ' The Court Classic in White is the cleanest pick on budget — perforated leather, cupsole and an easy fit true to size.',
          outfit: this.buildOutfit('Under-budget sneaker pick', [['p-court-classic', '42', 'White']]),
        };
      }

      return {
        lead: 'Two fresh rotations for your feet.',
        text: ' The Court Low in Black / Red is an everyday classic, while the Air Low in Pastel Multi adds a pop of colour. Both fit true to size.',
        outfit: this.buildOutfit('Sneaker rotation', [
          ['p-court-low', '42', 'Black / Red'],
          ['p-air-low', '40', 'Pastel Multi'],
        ]),
      };
    }

    if (/\b(tee|t-shirt|tshirt|shirt|top)\b/.test(t)) {
      return {
        lead: 'Tees that do the heavy lifting.',
        text: ' The Essential Tee in White and the Core Tee in STRYDE Black cover every casual day — pair them with the Wedge to unlock free shipping.',
        outfit: this.buildOutfit('Everyday tee duo', [
          ['p-essential-tee', 'L', 'White'],
          ['p-core-tee', 'L', 'STRYDE Black'],
        ]),
      };
    }

    if (/\bwedge\b/.test(t)) {
      return {
        lead: 'The Wedge is a wardrobe hero.',
        text: ' Its low-profile wedge sole cushions every step — wear it with the Essential Tee in White for an effortless weekend fit.',
        outfit: this.buildOutfit('Wedge weekend look', [
          ['p-wedge', '38', 'White / Amber'],
          ['p-essential-tee', 'L', 'White'],
        ]),
      };
    }

    if (/\b(aero|glide)\b/.test(t)) {
      return {
        lead: 'Light, fast and easy to style.',
        text: ' The Aero Runner in White / Orange pairs with the Core Tee in STRYDE Black for quick miles or quick errands.',
        outfit: this.buildOutfit('Aero running look', [
          ['p-aero', '38', 'White / Orange'],
          ['p-core-tee', 'L', 'STRYDE Black'],
        ]),
      };
    }

    if (/under\s*\$?\s*100|below\s*\$?\s*100|less than\s*\$?\s*100|\bgift\b|\bpresent\b/.test(t)) {
      return {
        lead: 'A gift that lands every time — under $100.',
        text: ' Two STRYDE staples: the Core Tee in STRYDE Black and the Essential Hoodie in Heather Grey. Free returns within 30 days make sizing a no-brainer.',
        outfit: this.buildOutfit('Gift set under $100', [
          ['p-core-tee', 'L', 'STRYDE Black'],
          ['p-hoodie', 'M', 'Heather Grey'],
        ]),
      };
    }

    if (/\b(budget|cheap|afford|sale|discount|save|under\s*\$?\s*150|below\s*\$?\s*150)\b/.test(t)) {
      return {
        lead: 'Easy on the wallet, big on style.',
        text: ' The Pace Tee in Black pairs with the Court Classic in White for a clean everyday look — and it still ships free.',
        outfit: this.buildOutfit('Everyday budget look', [
          ['p-pace-tee', 'M', 'Black'],
          ['p-court-classic', '42', 'White'],
        ]),
      };
    }

    if (/\b(weekend|casual|look|outfit|style me|styl(e|ing)|dinner|date|hang|hello|hi|hey)\b/.test(t)) {
      return {
        lead: "Done — here's a 2-piece look that works all weekend.",
        text: ' The Stryde Wedge keeps it clean and the Essential Tee layers easily under a jacket. Fit match 94% based on your Fit Profile and 12k similar members.',
        outfit: this.buildWeekend(),
      };
    }

    return {
      lead: 'I can build a look, nail your size or hunt down a gift.',
      text: " Try “Build a running kit”, “Style my hoodie”, “Gift under $100” or ask “What's my size?” — I'll match everything to your Fit Profile.",
    };
  }

  private buildWeekend(): Outfit {
    return this.buildOutfit('Weekend casual look', [
      ['p-wedge', '38', 'White / Amber'],
      ['p-essential-tee', 'L', 'White'],
    ]);
  }

  private buildOutfit(name: string, lines: Array<[string, string, string]>): Outfit {
    const fit = this.fit();
    const shoeSize = this.shoeSizeFor(fit);
    const items: OutfitItem[] = [];
    for (const [id, size, color] of lines) {
      const product = this.catalog.byId(id);
      if (!product) continue;
      const inStock = (s: string) => product.sizes.includes(s) && !(product.outOfStockSizes ?? []).includes(s);
      const preferred = product.type === 'Apparel' ? fit.usualSize : shoeSize;
      const validSize = inStock(preferred) ? preferred : inStock(size) ? size : (product.sizes.find(inStock) ?? product.sizes[0]);
      const validColor = product.colors.some((c) => c.name === color) ? color : (product.colors[0]?.name ?? '');
      items.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.images[0],
        price: product.price,
        size: validSize,
        color: validColor,
      });
    }
    const total = items.reduce((sum, item) => sum + item.price, 0);
    return { name, items, total };
  }

  private parseBudget(raw: string): number | null {
    const match = raw.match(/(?:under|below|less than|within|max(?:imum)?|budget(?: of)?)\s*\$?\s*(\d+)/);
    return match ? Number(match[1]) : null;
  }

  private shoeSizeFor(fit: FitProfile): string {
    return fit.height >= 185 ? '43' : fit.height < 170 ? '41' : '42';
  }

  protected money(value: number): string {
    return formatMoney(value);
  }

  protected outfitFooter(outfit: Outfit): string {
    const free = outfit.total >= 75;
    return `Total ${formatMoney(outfit.total)} · ${free ? 'Free delivery' : 'Standard delivery ' + formatMoney(7.95)}`;
  }

  private scrollSoon(): void {
    setTimeout(() => {
      const el = this.chatBody()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 40);
  }

  private normalizeFit(raw: FitProfile): FitProfile {
    return {
      height: Number(raw?.height) || DEFAULT_FIT.height,
      weight: Number(raw?.weight) || DEFAULT_FIT.weight,
      usualSize: SIZES.includes(raw?.usualSize) ? raw.usualSize : DEFAULT_FIT.usualSize,
      fit: FITS.includes(raw?.fit) ? raw.fit : DEFAULT_FIT.fit,
    };
  }

  private toDraft(fit: FitProfile): FitDraft {
    return {
      height: String(fit.height),
      weight: String(fit.weight),
      usualSize: fit.usualSize,
      fit: fit.fit,
    };
  }
}
