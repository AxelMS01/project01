export interface LocationDecisionContext {
  hasLocation: boolean;
  hasInternet: boolean;
}

export type LocationDecisionAction =
  | 'catalog-only'
  | 'distances-and-map'
  | 'distances-with-map-warning';

export interface LocationDecision {
  ruleId: 'R1' | 'R2' | 'R3';
  action: LocationDecisionAction;
  distanceOrderingEnabled: boolean;
  mapNeedsInternet: boolean;
  message: string;
}

/** Evalúa las reglas de negocio de la pantalla sin consultar APIs externas. */
export function evaluateLocationRules(context: LocationDecisionContext): LocationDecision {
  if (!context.hasLocation) {
    return {
      ruleId: 'R1',
      action: 'catalog-only',
      distanceOrderingEnabled: false,
      mapNeedsInternet: true,
      message: 'Catálogo disponible; obtén una ubicación para calcular distancias.'
    };
  }

  if (context.hasInternet) {
    return {
      ruleId: 'R2',
      action: 'distances-and-map',
      distanceOrderingEnabled: true,
      mapNeedsInternet: false,
      message: 'Distancias, orden por proximidad y mapa disponibles.'
    };
  }

  return {
    ruleId: 'R3',
    action: 'distances-with-map-warning',
    distanceOrderingEnabled: true,
    mapNeedsInternet: true,
    message: 'Distancias disponibles; el mapa necesita Internet para cargar mosaicos.'
  };
}
