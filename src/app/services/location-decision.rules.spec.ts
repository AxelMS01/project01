import { describe, expect, it } from 'vitest';
import { evaluateLocationRules } from './location-decision.rules';

describe('Reglas de decisión de Lugares', () => {
  it('R1: sin ubicación conserva el catálogo y deshabilita distancias', () => {
    const result = evaluateLocationRules({ hasLocation: false, hasInternet: true });

    expect(result).toMatchObject({
      ruleId: 'R1',
      action: 'catalog-only',
      distanceOrderingEnabled: false
    });
  });

  it('R2: con ubicación e Internet habilita distancias y mapa', () => {
    const result = evaluateLocationRules({ hasLocation: true, hasInternet: true });

    expect(result).toMatchObject({
      ruleId: 'R2',
      action: 'distances-and-map',
      distanceOrderingEnabled: true,
      mapNeedsInternet: false
    });
  });

  it('R3: con ubicación sin Internet conserva distancias y avisa del mapa', () => {
    const result = evaluateLocationRules({ hasLocation: true, hasInternet: false });

    expect(result).toMatchObject({
      ruleId: 'R3',
      action: 'distances-with-map-warning',
      distanceOrderingEnabled: true,
      mapNeedsInternet: true
    });
  });
});
