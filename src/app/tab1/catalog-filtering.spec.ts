import { describe, expect, it } from 'vitest';
import { Uma, UmaAptitudes } from '../models/uma.model';
import { emptyCatalogFilters, filterCatalog } from './catalog-filtering';

const keys: (keyof UmaAptitudes)[] = ['turf', 'dirt', 'short', 'mile', 'medium', 'long', 'front', 'leader', 'betweener', 'chaser'];
const aptitudes = Object.fromEntries(keys.map(key => [key, 'G'])) as unknown as UmaAptitudes;
const uma = (id: number, name: string, rarity: number, ranks: Partial<UmaAptitudes>, speed = 50): Uma => ({
  id, name, rarity, imageUrl: '', baseStats: { speed, stamina: 0, power: 0, guts: 0, wit: 0 },
  growthRates: { speed: 0, stamina: 0, power: 0, guts: 0, wit: 0 }, aptitudes: { ...aptitudes, ...ranks }
});
const list = [uma(1, 'Águila', 1, { turf: 'A', short: 'S', front: 'A' }, 20), uma(2, 'Bravo', 5, { dirt: 'A', mile: 'A', leader: 'A' }, 80), uma(3, 'Charlie', 3, { turf: 'B', long: 'A', chaser: 'A' }, 40)];

describe('Filtros del catálogo', () => {
  it.each(keys)('filtra %s por rangos A o S, excluyendo B y G', key => {
    const group = ['turf', 'dirt'].includes(key) ? 'surface' : ['short', 'mile', 'medium', 'long'].includes(key) ? 'distance' : 'strategy';
    const candidates = [uma(1, 'A', 1, { [key]: 'A' }), uma(2, 'S', 2, { [key]: 's' }), uma(3, 'B', 3, { [key]: 'B' }), uma(4, 'G', 3, {})];
    expect(filterCatalog(candidates, { ...emptyCatalogFilters(), [group]: [key] }).map(item => item.name)).toEqual(['A', 'S']);
  });

  it('combina alternativas dentro del grupo y cruza grupos diferentes', () => {
    expect(filterCatalog(list, { ...emptyCatalogFilters(), surface: ['turf', 'dirt'] }).map(item => item.id)).toEqual([1, 2]);
    expect(filterCatalog(list, { ...emptyCatalogFilters(), surface: ['turf', 'dirt'], distance: ['mile'], strategy: ['leader'] }).map(item => item.id)).toEqual([2]);
    expect(filterCatalog(list, { ...emptyCatalogFilters(), surface: ['dirt'], distance: ['short'] })).toEqual([]);
  });

  it('busca sin distinguir acentos ni mayúsculas y filtra todas las rarezas', () => {
    expect(filterCatalog(list, { ...emptyCatalogFilters(), search: '  AGUILA ' }).map(item => item.id)).toEqual([1]);
    for (const rarity of [1, 2, 3, 4, 5]) {
      expect(filterCatalog(list, { ...emptyCatalogFilters(), rarity })).toEqual(list.filter(item => item.rarity === rarity));
    }
  });

  it('ordena por nombre, rareza y velocidad sin alterar el catálogo original', () => {
    const ids = (sort: ReturnType<typeof emptyCatalogFilters>['sort']) => filterCatalog(list, { ...emptyCatalogFilters(), sort }).map(item => item.id);
    expect(ids('name-asc')).toEqual([1, 2, 3]);
    expect(ids('name-desc')).toEqual([3, 2, 1]);
    expect(ids('rarity-desc')).toEqual([2, 3, 1]);
    expect(ids('rarity-asc')).toEqual([1, 3, 2]);
    expect(ids('speed-desc')).toEqual([2, 3, 1]);
    expect(list.map(item => item.id)).toEqual([1, 2, 3]);
  });
});
