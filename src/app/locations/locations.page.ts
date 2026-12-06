import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { FormsModule } from '@angular/forms';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonSpinner } from '@ionic/angular';
import type * as Leaflet from 'leaflet';
import { REAL_WORLD_LOCATIONS } from '../data/real-world-locations';
import { RealWorldLocation, googleMapsUrl } from '../models/real-world-location.model';
import { AuthService } from '../services/auth.service';
import { GeolocationService, haversineKm } from '../services/geolocation.service';
import { ConnectionService } from '../services/connection.service';
import { evaluateLocationRules } from '../services/location-decision.rules';
import { DEFAULT_GEOFENCE_COLOR, GEOFENCE_LABEL_LIMIT, Geofence, isGeofence, isSimplePolygon } from './geofence';

registerLocaleData(localeEs);

@Component({
  selector: 'app-locations',
  standalone: true,
  imports: [CommonModule, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonSpinner],
  providers: [GeolocationService],
  templateUrl: './locations.page.html',
  styleUrls: ['./locations.page.scss']
})
export class LocationsPage implements OnDestroy {
  @ViewChild('mapContainer', { static: true }) private mapContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('mapSection', { static: true }) private mapSection!: ElementRef<HTMLElement>;
  @ViewChild('mapHeading', { static: true }) private mapHeading!: ElementRef<HTMLElement>;
  readonly geo = inject(GeolocationService);
  readonly connection = inject(ConnectionService);
  readonly order = signal<'name' | 'distance'>('name');
  readonly selected = signal<RealWorldLocation | null>(null);
  readonly mapError = signal('');
  readonly mapReady = signal(false);
  readonly mapLocationRequested = signal(false);
  readonly geofences = signal<Geofence[]>([]);
  readonly drawing = signal(false);
  readonly draftVertices = signal<Leaflet.LatLng[]>([]);
  readonly draftLabel = signal('');
  readonly draftColor = signal(DEFAULT_GEOFENCE_COLOR);
  readonly labelLimit = GEOFENCE_LABEL_LIMIT;
  readonly draftError = signal('');
  readonly storageError = signal('');
  readonly geofenceStatus = signal('');
  readonly mapsUrl = googleMapsUrl;
  readonly decision = computed(() => evaluateLocationRules({
    hasLocation: this.geo.position() !== null,
    hasInternet: this.connection.online()
  }));
  readonly locations = computed(() => {
    const position = this.geo.position();
    const places = REAL_WORLD_LOCATIONS.map(place => ({ ...place,
      distance: position ? haversineKm(position, place) : null
    }));
    return places.sort((a, b) => this.order() === 'distance' && position
      ? a.distance! - b.distance! : a.name.localeCompare(b.name, 'es'));
  });
  private readonly auth = inject(AuthService);
  private storageKey = '';
  private leaflet?: typeof Leaflet;
  private map?: Leaflet.Map;
  private tiles?: Leaflet.TileLayer;
  private geofenceLayer?: Leaflet.LayerGroup;
  private draftLayer?: Leaflet.LayerGroup;
  private deviceMarker?: Leaflet.CircleMarker;
  private markers = new Map<string, Leaflet.CircleMarker>();
  private initializing = false;
  private destroyed = false;

  async obtainLocation(): Promise<void> {
    this.mapLocationRequested.set(false);
    await this.geo.obtainLocation();
    const position = this.geo.position();
    if (!position) {
      this.order.set('name');
      this.deviceMarker?.remove();
      this.deviceMarker = undefined;
    } else {
      this.deviceMarker?.setLatLng([position.latitude, position.longitude]);
    }
  }

  ionViewWillEnter(): void {
    const user = this.auth.getCurrentUser();
    const id = String(user?.id ?? '');
    const key = /^-?\d+$/.test(id) ? `geofences.v1.${id}` : '';
    if (key !== this.storageKey) {
      this.clearDraft();
      this.geofenceStatus.set('');
    }
    this.storageKey = key;
    try {
      this.geofences.set(this.readGeofences());
      this.storageError.set('');
    } catch {
      this.geofences.set([]);
      this.storageError.set('No se pudieron leer las geocercas de esta sesión en el dispositivo.');
    }
    this.renderGeofences();
  }

  // Ionic conserva las pestañas: recalcular dimensiones después de cada transición.
  async ionViewDidEnter(): Promise<void> {
    if (this.map) { this.map.invalidateSize(); return; }
    if (this.initializing) return;
    this.initializing = true;
    try {
      // Leaflet 1.9 publica CommonJS; el build de Angular expone su API como default.
      const { default: L } = await import('leaflet');
      if (this.destroyed) return;
      this.leaflet = L;
      this.map = L.map(this.mapContainer.nativeElement).setView([36.3, 138], 5);
      this.map.createPane('geofences').style.zIndex = '390';
      this.geofenceLayer = L.layerGroup().addTo(this.map);
      this.draftLayer = L.layerGroup().addTo(this.map);
      this.map.on('click', (event: Leaflet.LeafletMouseEvent) => this.addVertex(event.latlng));
      this.map.zoomControl.setPosition('topright');
      this.tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
        maxZoom: 19
      });
      this.tiles.on('tileerror', () => this.mapError.set('No se pudieron cargar algunos mosaicos. Revisa Internet y pulsa Reintentar mapa. Las tarjetas y los marcadores siguen disponibles.'));
      this.tiles.addTo(this.map);
      for (const place of REAL_WORLD_LOCATIONS) {
        const popup = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = place.name;
        const detail = document.createElement('p');
        detail.textContent = `${place.city}, ${place.prefecture} · ${place.character}`;
        popup.append(title, detail);
        const marker = L.circleMarker([place.latitude, place.longitude], {
          radius: 9, color: '#ffffff', weight: 2, fillColor: '#1766b7', fillOpacity: 1
        }).addTo(this.map).bindPopup(popup);
        // CircleMarker usa SVG; hacerlo accesible también con teclado.
        const element = marker.getElement();
        element?.setAttribute('tabindex', '0');
        element?.setAttribute('role', 'button');
        element?.setAttribute('aria-label', `Seleccionar ${place.name}`);
        element?.addEventListener('keydown', event => {
          if (['Enter', ' '].includes((event as KeyboardEvent).key)) {
            event.preventDefault(); this.selected.set(place); marker.openPopup();
          }
        });
        marker.on('click', () => this.selected.set(place));
        this.markers.set(place.id, marker);
      }
      this.renderGeofences();
      this.mapReady.set(true);
      this.map.invalidateSize();
      const selected = this.selected();
      if (selected) this.focusPlace(selected);
    } catch {
      this.map?.remove();
      this.map = undefined;
      this.geofenceLayer = undefined;
      this.draftLayer = undefined;
      this.markers.clear();
      this.mapReady.set(false);
      this.mapError.set('No se pudo iniciar el mapa. Puedes reintentarlo o abrir cualquier lugar en Google Maps.');
    } finally {
      this.initializing = false;
    }
  }

  showOnMap(place: RealWorldLocation): void {
    this.selected.set(place);
    this.focusPlace(place);
    this.mapSection.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  openGeofences(): void {
    this.mapHeading.nativeElement.focus({ preventScroll: true });
    this.mapSection.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async centerOnDevice(): Promise<void> {
    this.mapLocationRequested.set(true);
    if (!this.geo.position()) await this.geo.obtainLocation();
    const position = this.geo.position();
    if (!position || !this.map || !this.leaflet || this.destroyed) return;
    const point: Leaflet.LatLngTuple = [position.latitude, position.longitude];
    this.map.setView(point, 16);
    if (this.deviceMarker) {
      this.deviceMarker.setLatLng(point);
    } else {
      this.deviceMarker = this.leaflet.circleMarker(point, {
        radius: 8, color: '#ffffff', weight: 2, fillColor: '#1766b7', fillOpacity: 1, interactive: false
      }).bindTooltip('Tu ubicación', { permanent: true, direction: 'right', offset: [8, 0] }).addTo(this.map);
    }
  }

  startGeofence(): void {
    if (!this.mapReady()) return;
    this.map?.closePopup();
    this.geofenceStatus.set('');
    this.drawing.set(true);
  }

  addMapCenter(): void {
    if (this.map) this.addVertex(this.map.getCenter());
  }

  undoVertex(): void {
    this.draftVertices.update(vertices => vertices.slice(0, -1));
    this.draftError.set('');
    this.renderDraft();
  }

  clearDraft(): void {
    this.drawing.set(false);
    this.draftVertices.set([]);
    this.draftLabel.set('');
    this.draftColor.set(DEFAULT_GEOFENCE_COLOR);
    this.draftError.set('');
    this.draftLayer?.clearLayers();
  }

  changeDraftColor(color: string): void {
    this.draftColor.set(color);
    this.renderDraft();
  }

  saveGeofence(): void {
    const map = this.map;
    if (!this.drawing() || !map) return;
    const label = this.draftLabel().trim();
    if (!label || label.length > this.labelLimit) {
      this.draftError.set(`Escribe una etiqueta de hasta ${this.labelLimit} caracteres.`);
      return;
    }
    const points = this.draftVertices();
    if (!isSimplePolygon(points.map(point => map.project(point, 0)))) {
      this.draftError.set('Traza un perímetro de al menos tres vértices, con área y sin cruces entre lados.');
      return;
    }
    const vertices = points.map(({ lat, lng }) => ({ lat, lng }));
    const saved = this.updateGeofences(fences => {
      const id = fences.reduce((maxId, fence) => Math.max(maxId, fence.id), 0) + 1;
      return [...fences, { id, label, color: this.draftColor(), vertices, active: true }];
    });
    if (!saved) return;
    this.clearDraft();
    this.geofenceStatus.set(`Geocerca guardada: ${label}`);
  }

  toggleGeofence(fence: Geofence, control: HTMLInputElement): void {
    const active = control.checked;
    if (!this.updateGeofences(fences => fences.map(item => item.id === fence.id ? { ...item, active } : item))) {
      control.checked = fence.active;
    }
  }

  focusGeofence(fence: Geofence): void {
    if (!this.map || !this.leaflet) return;
    this.map.fitBounds(this.leaflet.latLngBounds(fence.vertices), { maxZoom: 18, padding: [24, 24] });
    this.openGeofences();
  }

  retryMap(): void {
    this.mapError.set('');
    if (this.map) { this.tiles?.redraw(); this.map.invalidateSize(); }
    else void this.ionViewDidEnter();
  }

  private addVertex(point: Leaflet.LatLng): void {
    if (!this.drawing()) return;
    this.map?.closePopup();
    if (this.draftVertices().some(vertex => vertex.equals(point))) {
      this.draftError.set('Ya hay un vértice en ese punto. Selecciona otro o guarda para cerrar la valla.');
      return;
    }
    this.draftError.set('');
    this.draftVertices.update(vertices => [...vertices, point]);
    this.renderDraft();
  }

  private readGeofences(): Geofence[] {
    if (!this.storageKey) throw new Error('Geofences require a signed-in user');
    const saved: unknown = JSON.parse(localStorage.getItem(this.storageKey) ?? '[]');
    if (!Array.isArray(saved) || !saved.every(isGeofence)) throw new Error('Invalid geofence data');
    return saved;
  }

  private updateGeofences(change: (fences: Geofence[]) => Geofence[]): boolean {
    try {
      const fences = change(this.readGeofences());
      localStorage.setItem(this.storageKey, JSON.stringify(fences));
      this.geofences.set(fences);
    } catch {
      this.storageError.set('No se pudo guardar el cambio en este dispositivo. Vuelve a intentarlo.');
      return false;
    }
    this.storageError.set('');
    this.renderGeofences();
    return true;
  }

  private renderGeofences(): void {
    const L = this.leaflet;
    const layer = this.geofenceLayer;
    if (!L || !layer) return;
    layer.clearLayers();
    for (const fence of this.geofences().filter(item => item.active)) {
      const label = document.createElement('span');
      label.textContent = fence.label;
      L.polygon(fence.vertices, {
        color: fence.color, weight: 3, fillOpacity: 0.18, className: 'geofence-boundary',
        pane: 'geofences', interactive: false
      }).bindTooltip(label, { permanent: true, direction: 'center', className: 'geofence-tooltip' }).addTo(layer);
    }
  }

  private renderDraft(): void {
    const L = this.leaflet;
    const layer = this.draftLayer;
    if (!L || !layer) return;
    const vertices = this.draftVertices();
    const color = this.draftColor();
    layer.clearLayers();
    if (vertices.length >= 2) {
      L.polyline(vertices, { color, weight: 3, className: 'geofence-draft-line', interactive: false }).addTo(layer);
    }
    if (vertices.length >= 3) {
      L.polyline([vertices[vertices.length - 1], vertices[0]], {
        color, weight: 3, dashArray: '6 6', interactive: false
      }).addTo(layer);
    }
    for (const vertex of vertices) {
      L.circleMarker(vertex, {
        radius: 6, color: '#ffffff', weight: 2, fillColor: color, fillOpacity: 1,
        className: 'geofence-draft-node', interactive: false
      }).addTo(layer);
    }
  }

  private focusPlace(place: RealWorldLocation): void {
    this.map?.setView([place.latitude, place.longitude], 13);
    this.markers.get(place.id)?.openPopup();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.map?.remove();
    this.markers.clear();
  }
}
