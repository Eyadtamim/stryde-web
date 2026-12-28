import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { FavoritesService } from '../../core/favorites.service';
import { formatMoney } from '../../models/models';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-favorites',
  imports: [RouterLink, Icon],
  templateUrl: './favorites.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FavoritesPage {
  private readonly catalog = inject(CatalogService);
  protected readonly favorites = inject(FavoritesService);

  protected readonly pending = computed(() => !this.catalog.loaded() && !this.catalog.error());

  protected readonly items = computed(() =>
    this.favorites
      .ids()
      .map((id) => this.catalog.byId(id))
      .filter((product): product is NonNullable<typeof product> => !!product),
  );

  protected readonly countLabel = computed(
    () => `${this.items().length} ${this.items().length === 1 ? 'item' : 'items'}`,
  );

  constructor() {
    inject(Title).setTitle('Favorites — STRYDE');
  }

  protected money(value: number): string {
    return formatMoney(value);
  }
}
