import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Geolocation, PermissionStatus } from '@capacitor/geolocation';
import { Coordinates } from '../models/real-world-location.model';

export interface DeviceLocation extends Coordinates {
  accuracy: number;
  timestamp: number;
  approximate: boolean;
}

export type LocationErrorKind = 'denied' | 'blocked' | 'disabled' | 'timeout' | 'unavailable' | 'unsupported' | 'configuration';
export interface LocationFailure { kind: LocationErrorKind; message: string; }

const MESSAGES: Record<LocationErrorKind, string> = {
  denied: 'No concediste acceso a tu ubicación. Puedes seguir explorando los lugares o volver a intentarlo. Si el permiso está bloqueado, habilítalo en Ajustes de Android → Aplicaciones → esta aplicación → Permisos → Ubicación, o en los permisos del sitio del navegador.',
  blocked: 'El permiso de ubicación está bloqueado. En Android ve a Ajustes → Aplicaciones → esta aplicación → Permisos → Ubicación y permite el acceso mientras se usa. En el navegador revisa los permisos de este sitio. Después vuelve a intentarlo.',
  disabled: 'La ubicación del dispositivo está desactivada. Actívala en los ajustes de Ubicación de Android y vuelve a intentarlo. Puedes explorar sin GPS.',
  timeout: 'Se agotó el tiempo para obtener tu ubicación. Busca un lugar con mejor señal y vuelve a intentarlo.',
  unavailable: 'El dispositivo no pudo determinar tu ubicación. Revisa la señal GPS y los servicios de ubicación. Sin Internet puede tardar más. Puedes volver a intentarlo.',
  unsupported: 'Este navegador no permite obtener la ubicación. Usa HTTPS o localhost y un navegador compatible. El catálogo sigue disponible.',
  configuration: 'No se pudo acceder al servicio de ubicación. Revisa la instalación de la aplicación y los servicios de Google Play. El catálogo sigue disponible.'
};

export function locationFailure(error: unknown): LocationFailure {
  const code = (error as { code?: string | number } | null)?.code;
  let kind: LocationErrorKind;
  switch (code) {
    case 1: case 'OS-PLUG-GLOC-0003': kind = 'denied'; break;
    case 'blocked': case 'OS-PLUG-GLOC-0008': kind = 'blocked'; break;
    case 'OS-PLUG-GLOC-0007': case 'OS-PLUG-GLOC-0009': case 'OS-PLUG-GLOC-0017': kind = 'disabled'; break;
    case 3: case 'OS-PLUG-GLOC-0010': kind = 'timeout'; break;
    case 'unsupported': kind = 'unsupported'; break;
    case 'OS-PLUG-GLOC-0014': case 'OS-PLUG-GLOC-0015': case 'OS-PLUG-GLOC-0018': kind = 'configuration'; break;
    default: kind = 'unavailable';
  }
  return { kind, message: MESSAGES[kind] };
}

/** Distancia de gran círculo; no representa una ruta ni requiere red. */
export function haversineKm(from: Coordinates, to: Coordinates): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const deltaLat = radians(to.latitude - from.latitude);
  const deltaLon = radians(to.longitude - from.longitude);
  const a = Math.sin(deltaLat / 2) ** 2 + Math.cos(radians(from.latitude)) *
    Math.cos(radians(to.latitude)) * Math.sin(deltaLon / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

@Injectable({ providedIn: 'root' })
export class GeolocationService {
  readonly status = signal<'idle' | 'loading' | 'success' | 'error'>('idle');
  readonly position = signal<DeviceLocation | null>(null);
  readonly error = signal<LocationFailure | null>(null);
  private pending?: Promise<void>;

  /** Solo comprueba; nunca muestra un diálogo. No todos los navegadores implementan Permissions API. */
  async checkPermissions(): Promise<PermissionStatus | null> {
    if (Capacitor.isNativePlatform()) return Geolocation.checkPermissions();
    try {
      const result = await navigator.permissions.query({ name: 'geolocation' });
      return { location: result.state, coarseLocation: result.state };
    } catch {
      return null;
    }
  }

  /** Llamar exclusivamente como consecuencia de una acción explícita del usuario. */
  obtainLocation(): Promise<void> {
    if (this.pending) return this.pending;
    this.status.set('loading');
    this.position.set(null);
    this.error.set(null);
    this.pending = this.locate().finally(() => { this.pending = undefined; });
    return this.pending;
  }

  private async locate(): Promise<void> {
    try {
      let approximatePermission = false;
      if (Capacitor.isNativePlatform()) {
        let permissions = await this.checkPermissions();
        if (permissions?.coarseLocation !== 'granted' && permissions?.location !== 'granted') {
          if (permissions?.coarseLocation === 'denied') throw { code: 'blocked' };
          permissions = await Geolocation.requestPermissions({ permissions: ['location'] });
        }
        if (permissions?.coarseLocation !== 'granted' && permissions?.location !== 'granted') {
          throw { code: 'OS-PLUG-GLOC-0003' };
        }
        approximatePermission = permissions.location !== 'granted';
      } else if (!navigator.geolocation || !window.isSecureContext) {
        throw { code: 'unsupported' };
      }
      // En web getCurrentPosition usa el diálogo del navegador; requestPermissions no está soportado.
      const result = await Geolocation.getCurrentPosition({
        enableHighAccuracy: !approximatePermission,
        timeout: 20000,
        maximumAge: 0,
        enableLocationFallback: true
      });
      const { latitude, longitude, accuracy } = result.coords;
      if (![latitude, longitude, accuracy].every(Number.isFinite) ||
          Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || accuracy < 0) {
        throw { code: 2 };
      }
      this.position.set({ latitude, longitude, accuracy, timestamp: result.timestamp,
        approximate: approximatePermission || accuracy > 1000 });
      this.status.set('success');
    } catch (error) {
      this.error.set(locationFailure(error));
      this.status.set('error');
    }
  }
}
