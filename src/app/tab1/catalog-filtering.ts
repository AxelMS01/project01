import { Uma, UmaAptitudes } from '../models/uma.model';

export type Surface = 'turf' | 'dirt';
export type Distance = 'short' | 'mile' | 'medium' | 'long';
export type Strategy = 'front' | 'leader' | 'betweener' | 'chaser';
export type CatalogSort = 'default' | 'name-asc' | 'name-desc' | 'rarity-desc' | 'rarity-asc' | 'speed-desc';
export interface CatalogFilters {
  search: string;
  rarity: number | null;
  surface: Surface[];
  distance: Distance[];
  strategy: Strategy[];
  sort: CatalogSort;
}

export function emptyCatalogFilters(): CatalogFilters {
  return { search: '', rarity: null, surface: [], distance: [], strategy: [], sort: 'default' };
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
}

function matchesGroup(aptitudes: UmaAptitudes, selected: (keyof UmaAptitudes)[]): boolean {
  return selected.length === 0 || selected.some(key => ['A', 'S'].includes((aptitudes[key] || '').toUpperCase()));
}

/** OR within each aptitude group; AND between groups. Always preserves the source list. */
export function filterCatalog<T extends Uma>(umas: T[], filters: CatalogFilters): T[] {
  const query = normalize(filters.search);
  const result = umas.filter(uma =>
    (!query || normalize(uma.name).includes(query)) &&
    (filters.rarity === null || (uma.rareza_base ?? uma.rarity) === filters.rarity) &&
    matchesGroup(uma.aptitudes, filters.surface) &&
    matchesGroup(uma.aptitudes, filters.distance) &&
    matchesGroup(uma.aptitudes, filters.strategy)
  );
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  switch (filters.sort) {
    case 'name-asc': return result.sort(byName);
    case 'name-desc': return result.sort((a, b) => byName(b, a));
    case 'rarity-desc': return result.sort((a, b) => (b.rareza_base ?? b.rarity) - (a.rareza_base ?? a.rarity) || byName(a, b));
    case 'rarity-asc': return result.sort((a, b) => (a.rareza_base ?? a.rarity) - (b.rareza_base ?? b.rarity) || byName(a, b));
    case 'speed-desc': return result.sort((a, b) => b.baseStats.speed - a.baseStats.speed || byName(a, b));
    default: return result;
  }
}
