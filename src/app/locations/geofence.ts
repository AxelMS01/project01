import type { LatLngLiteral, Point } from 'leaflet';

export const DEFAULT_GEOFENCE_COLOR = '#087f72';
export const GEOFENCE_LABEL_LIMIT = 60;

export interface Geofence {
  id: number;
  label: string;
  color: string;
  vertices: LatLngLiteral[];
  active: boolean;
}

export function isGeofence(value: unknown): value is Geofence {
  const fence = value as Partial<Geofence> | null;
  return !!fence && Number.isSafeInteger(fence.id) &&
    typeof fence.label === 'string' && !!fence.label.trim() && fence.label.length <= GEOFENCE_LABEL_LIMIT &&
    typeof fence.color === 'string' && /^#[\da-f]{6}$/i.test(fence.color) && typeof fence.active === 'boolean' &&
    Array.isArray(fence.vertices) && fence.vertices.length >= 3 && fence.vertices.every(vertex =>
      vertex && Number.isFinite(vertex.lat) && Math.abs(vertex.lat) <= 90 && Number.isFinite(vertex.lng));
}

// Leaflet traza lados rectos en la proyección del mapa. Validar en ese mismo plano.
export function isSimplePolygon(points: Point[]): boolean {
  if (points.length < 3) return false;
  const origin = points[0];
  let twiceArea = 0;
  for (let index = 1; index < points.length - 1; index++) {
    twiceArea += cross(origin, points[index], points[index + 1]);
  }
  if (Math.abs(twiceArea) < 1e-14) return false;

  for (let first = 0; first < points.length; first++) {
    const next = (first + 1) % points.length;
    if (points[first].equals(points[next])) return false;
    for (let second = first + 2; second < points.length; second++) {
      const end = (second + 1) % points.length;
      if (end === first) continue;
      if (intersects(points[first], points[next], points[second], points[end])) return false;
    }
  }
  return true;
}

function cross(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSegment(a: Point, b: Point, p: Point): boolean {
  return p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x) &&
    p.y >= Math.min(a.y, b.y) && p.y <= Math.max(a.y, b.y);
}

function intersects(a: Point, b: Point, c: Point, d: Point): boolean {
  const ac = Math.sign(cross(a, b, c));
  const ad = Math.sign(cross(a, b, d));
  const ca = Math.sign(cross(c, d, a));
  const cb = Math.sign(cross(c, d, b));
  return ac * ad < 0 && ca * cb < 0 ||
    ac === 0 && onSegment(a, b, c) || ad === 0 && onSegment(a, b, d) ||
    ca === 0 && onSegment(c, d, a) || cb === 0 && onSegment(c, d, b);
}
