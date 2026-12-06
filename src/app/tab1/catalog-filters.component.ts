import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CatalogFilters, CatalogSort, Distance, emptyCatalogFilters, Strategy, Surface } from './catalog-filtering';

/** One presentation shared by the desktop sidebar and the responsive modal. */
@Component({
  selector: 'app-catalog-filters',
  templateUrl: './catalog-filters.component.html',
  styleUrls: ['./catalog-filters.component.scss'],
  standalone: false,
})
export class CatalogFiltersComponent {
  @Input({ required: true }) filters: CatalogFilters = emptyCatalogFilters();
  @Output() filtersChange = new EventEmitter<CatalogFilters>();
  readonly surfaces: { key: Surface; label: string }[] = [{ key: 'turf', label: 'Turf' }, { key: 'dirt', label: 'Dirt' }];
  readonly distances: { key: Distance; label: string }[] = [{ key: 'short', label: 'Short' }, { key: 'mile', label: 'Mile' }, { key: 'medium', label: 'Medium' }, { key: 'long', label: 'Long' }];
  readonly strategies: { key: Strategy; label: string }[] = [{ key: 'front', label: 'Front' }, { key: 'leader', label: 'Leader' }, { key: 'betweener', label: 'Betweener' }, { key: 'chaser', label: 'Chaser' }];
  private update(filters: CatalogFilters): void { this.filters = filters; this.filtersChange.emit(filters); }
  setRarity(rarity: number | null): void { this.update({ ...this.filters, rarity }); }
  setSort(event: Event): void { this.update({ ...this.filters, sort: (event.target as HTMLSelectElement).value as CatalogSort }); }
  toggle<K extends 'surface' | 'distance' | 'strategy'>(group: K, key: CatalogFilters[K][number], event: Event): void {
    const selected = this.filters[group] as string[];
    const checked = (event.target as HTMLInputElement).checked;
    this.update({ ...this.filters, [group]: checked ? [...selected, key] : selected.filter(value => value !== key) });
  }
  reset(): void { this.update(emptyCatalogFilters()); }
}
