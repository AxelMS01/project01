import { vi } from 'vitest';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { GeolocationService, haversineKm, locationFailure } from './geolocation.service';

vi.mock('@capacitor/geolocation', () => ({ Geolocation: {
  checkPermissions: vi.fn(), requestPermissions: vi.fn(), getCurrentPosition: vi.fn()
} }));

const precise = { location: 'granted', coarseLocation: 'granted' } as const;
const prompt = { location: 'prompt', coarseLocation: 'prompt' } as const;
const position = { coords: { latitude: 19.4326, longitude: -99.1332, accuracy: 20 }, timestamp: 123456 };

describe('Ubicación bajo demanda', () => {
  let service: GeolocationService;
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.mocked(Geolocation.checkPermissions).mockResolvedValue(precise);
    vi.mocked(Geolocation.getCurrentPosition).mockResolvedValue(position as never);
    service = new GeolocationService();
  });
  afterEach(() => vi.restoreAllMocks());

  it('no pide permisos al construir y comparte una solicitud en curso', async () => {
    expect(Geolocation.checkPermissions).not.toHaveBeenCalled();
    const first = service.obtainLocation();
    expect(service.obtainLocation()).toBe(first);
    expect(service.status()).toBe('loading');
    await first;
    expect(Geolocation.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(service.position()?.latitude).toBe(19.4326);
    expect(service.status()).toBe('success');
  });

  it('solicita permiso nativo y respeta la elección aproximada', async () => {
    vi.mocked(Geolocation.checkPermissions).mockResolvedValue(prompt);
    vi.mocked(Geolocation.requestPermissions).mockResolvedValue({ location: 'denied', coarseLocation: 'granted' });
    await service.obtainLocation();
    expect(Geolocation.requestPermissions).toHaveBeenCalledWith({ permissions: ['location'] });
    expect(Geolocation.getCurrentPosition).toHaveBeenCalledWith(expect.objectContaining({ enableHighAccuracy: false }));
    expect(service.position()?.approximate).toBe(true);
    // No volver a solicitar ubicación precisa si ya se concedió la aproximada.
    vi.mocked(Geolocation.checkPermissions).mockResolvedValue({ location: 'denied', coarseLocation: 'granted' });
    await service.obtainLocation();
    expect(Geolocation.requestPermissions).toHaveBeenCalledTimes(1);
  });

  it('mantiene el catálogo independiente ante denegación y bloqueo', async () => {
    vi.mocked(Geolocation.checkPermissions).mockResolvedValue(prompt);
    vi.mocked(Geolocation.requestPermissions).mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });
    await service.obtainLocation();
    expect(service.error()?.kind).toBe('denied');
    expect(Geolocation.getCurrentPosition).not.toHaveBeenCalled();
    vi.mocked(Geolocation.checkPermissions).mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });
    await service.obtainLocation();
    expect(service.error()?.kind).toBe('blocked');
    expect(service.error()?.message).toContain('Ajustes');
  });

  it('elimina coordenadas anteriores ante un error y permite recuperar la operación', async () => {
    await service.obtainLocation();
    vi.mocked(Geolocation.getCurrentPosition).mockRejectedValueOnce({ code: 'OS-PLUG-GLOC-0010' });
    await service.obtainLocation();
    expect(service.position()).toBeNull();
    expect(service.error()?.kind).toBe('timeout');
    await service.obtainLocation();
    expect(service.status()).toBe('success');
  });

  it('usa getCurrentPosition en web sin ejecutar permisos nativos', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
    vi.stubGlobal('isSecureContext', true);
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {} });
    try {
      await service.obtainLocation();
      expect(Geolocation.requestPermissions).not.toHaveBeenCalled();
      expect(Geolocation.checkPermissions).not.toHaveBeenCalled();
      expect(service.status()).toBe('success');
    } finally { vi.unstubAllGlobals(); }
  });

  it('rechaza coordenadas inválidas sin exponerlas', async () => {
    vi.mocked(Geolocation.getCurrentPosition).mockResolvedValue({ ...position, coords: { ...position.coords, latitude: NaN } } as never);
    await service.obtainLocation();
    expect(service.position()).toBeNull();
    expect(service.error()?.kind).toBe('unavailable');
  });

  it.each([
    ['OS-PLUG-GLOC-0007', 'disabled'], ['OS-PLUG-GLOC-0009', 'disabled'],
    ['OS-PLUG-GLOC-0017', 'disabled'], ['OS-PLUG-GLOC-0010', 'timeout'],
    ['OS-PLUG-GLOC-0002', 'unavailable'], ['OS-PLUG-GLOC-0015', 'configuration'],
    ['OS-PLUG-GLOC-0018', 'configuration'], [1, 'denied'], [2, 'unavailable'], [3, 'timeout']
  ])('traduce el error %s a %s', (code, kind) => {
    expect(locationFailure({ code }).kind).toBe(kind);
  });
});

describe('Haversine', () => {
  it('calcula cero, simetría, antípodas y una distancia conocida', () => {
    const origin = { latitude: 0, longitude: 0 };
    const east = { latitude: 0, longitude: 1 };
    expect(haversineKm(origin, origin)).toBe(0);
    expect(haversineKm(origin, east)).toBeCloseTo(111.195, 2);
    expect(haversineKm(origin, east)).toBe(haversineKm(east, origin));
    expect(haversineKm(origin, { latitude: 0, longitude: 180 })).toBeCloseTo(20015.114, 2);
  });
});
