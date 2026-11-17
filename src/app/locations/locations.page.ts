import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { FormsModule } from '@angular/forms';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonSpinner } from '@ionic/angular';
import type * as Leaflet from 'leaflet';
import { REAL_WORLD_LOCATIONS } from '../data/real-world-locations';
import { RealWorldLocation, googleMapsUrl } from '../models/real-world-location.model';
import { GeolocationService, haversineKm } from '../services/geolocation.service';
import { ConnectionService } from '../services/connection.service';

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
  readonly geo = inject(GeolocationService);
  readonly connection = inject(ConnectionService);
  readonly order = signal<'name' | 'distance'>('name');
  readonly selected = signal<RealWorldLocation | null>(null);
  readonly mapError = signal('');
  readonly mapReady = signal(false);
  readonly mapsUrl = googleMapsUrl;
  readonly locations = computed(() => {
    const position = this.geo.position();
    const places = REAL_WORLD_LOCATIONS.map(place => ({ ...place,
      distance: position ? haversineKm(position, place) : null
    }));
    return places.sort((a, b) => this.order() === 'distance' && position
      ? a.distance! - b.distance! : a.name.localeCompare(b.name, 'es'));
  });
  private map?: Leaflet.Map;
  private tiles?: Leaflet.TileLayer;
  private markers = new Map<string, Leaflet.CircleMarker>();
  private initializing = false;
  private destroyed = false;

  async obtainLocation(): Promise<void> {
    await this.geo.obtainLocation();
    if (!this.geo.position()) this.order.set('name');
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
      this.map = L.map(this.mapContainer.nativeElement).setView([36.3, 138], 5);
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
      this.mapReady.set(true);
      this.map.invalidateSize();
      const selected = this.selected();
      if (selected) this.focusPlace(selected);
    } catch {
      this.map?.remove();
      this.map = undefined;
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

  retryMap(): void {
    this.mapError.set('');
    if (this.map) { this.tiles?.redraw(); this.map.invalidateSize(); }
    else void this.ionViewDidEnter();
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
