# Reglas de decisión para geolocalización

## Variables de contexto

La pantalla evalúa dos variables booleanas, actualizadas desde el estado real de la aplicación:

| Variable | Significado | Fuente |
| --- | --- | --- |
| `hasLocation` | Existe una lectura de ubicación válida en memoria. | `GeolocationService.position()` |
| `hasInternet` | El navegador o dispositivo reporta conexión. | `ConnectionService.online()` |

La posición se solicita únicamente después de la acción del usuario. No se persiste ni se envía al backend.

## Reglas

| Regla | Condición | Decisión |
| --- | --- | --- |
| R1 | `hasLocation = false` | Mantener el catálogo; deshabilitar el orden por distancia y permitir solicitar ubicación. |
| R2 | `hasLocation = true` y `hasInternet = true` | Mostrar distancias, habilitar el orden por proximidad y permitir usar el mapa con mosaicos. |
| R3 | `hasLocation = true` y `hasInternet = false` | Mostrar distancias y orden por proximidad; avisar que el mapa necesita Internet. |

## Diagrama de reglas

```mermaid
flowchart TD
    A[Estado de Lugares] --> B{¿Existe ubicación válida?}
    B -- No --> R1[R1: catálogo disponible\nDistancia deshabilitada]
    B -- Sí --> C{¿Hay conexión a Internet?}
    C -- Sí --> R2[R2: distancias + orden\nMapa disponible]
    C -- No --> R3[R3: distancias + orden\nAviso: mapa requiere Internet]
```

## Código funcional

La evaluación está centralizada en [`location-decision.rules.ts`](../src/app/services/location-decision.rules.ts) y se usa en [`locations.page.ts`](../src/app/locations/locations.page.ts). Esto evita que la plantilla repita condiciones distintas para el mismo estado.

## Evidencia de escenarios de prueba

La evidencia automatizada está en [`location-decision.rules.spec.ts`](../src/app/services/location-decision.rules.spec.ts):

1. **R1:** sin ubicación, el catálogo permanece disponible y el orden por distancia queda deshabilitado.
2. **R2:** con ubicación e Internet, se habilitan distancias, proximidad y mapa.
3. **R3:** con ubicación sin Internet, se conservan distancias y proximidad, pero se marca la dependencia de red del mapa.

Ejecutar desde `C:\unit01\project01`:

```powershell
npx ng test --watch=false --include='src/app/services/location-decision.rules.spec.ts'
```

## Cómo ayudó la IA

La IA ayudó a transformar la descripción funcional de la pantalla en variables observables y reglas mutuamente excluyentes. También propuso separar la evaluación pura de la interfaz para que cada combinación pudiera probarse sin GPS, red real ni permisos del sistema. La decisión final fue revisar y conservar tres comportamientos: el catálogo nunca depende de la ubicación, las distancias sí dependen de una lectura válida y los mosaicos del mapa dependen de Internet. La persona desarrolladora validó que las reglas fueran compatibles con la implementación existente y dejó los escenarios automatizados como evidencia reproducible.
