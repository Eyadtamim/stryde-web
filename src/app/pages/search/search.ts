import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { Icon } from '../../shared/icon';
import { ProductCard } from '../../shared/product-card';

@Component({
  selector: 'app-search',
  imports: [RouterLink, Icon, ProductCard],
  templateUrl: './search.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchPage {
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  protected readonly query = signal('');
  protected readonly draft = signal('');
  protected readonly submitted = signal(false);

  protected readonly suggestions = [
    'sneakers',
    'hoodie',
    'tee',
    'running',
    'sale',
    'red',
    'kids',
    'under $50',
  ];

  protected readonly results = computed(() => this.catalog.search(this.query()));
  protected readonly hasQuery = computed(() => this.query().trim().length > 0);
  protected readonly pending = computed(() => !this.catalog.loaded() && !this.catalog.error());

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const q = (params.get('q') ?? '').trim();
      this.query.set(q);
      this.draft.set(q);
      this.submitted.set(false);
      this.title.setTitle(q ? `Search: ${q} — STRYDE` : 'Search — STRYDE');
    });
  }

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
    this.submitted.set(false);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.run(this.draft());
  }

  protected run(term: string): void {
    const q = term.trim();
    this.submitted.set(true);
    this.draft.set(q);
    void this.router.navigate(['/search'], { queryParams: q ? { q } : {} });
  }

  protected clear(): void {
    this.draft.set('');
    this.run('');
  }

  protected useSuggestion(term: string): void {
    this.run(term);
  }
}
