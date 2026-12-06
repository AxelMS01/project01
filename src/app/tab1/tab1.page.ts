import { Component, OnInit, OnDestroy, ChangeDetectorRef, HostListener, inject } from '@angular/core';
import { ImageCacheService } from '../services/image-cache.service';
import { ToastController } from '@ionic/angular';
import { dataErrorMessage } from '../services/data-error';
import { UmaService } from '../services/uma.service';
import { AuthService } from '../services/auth.service';
import { UmaCard } from './uma-card.component';
import { UmaAptitudes, UmaStats } from '../models/uma.model';
import { CatalogFilters, emptyCatalogFilters, filterCatalog } from './catalog-filtering';


@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: false,
})
export class Tab1Page implements OnInit, OnDestroy {
  filtersOpen = false;
  filterFocus: 'filters' | 'rarity' | 'sort' = 'filters';
  filters: CatalogFilters = emptyCatalogFilters();
  filteredUmas: UmaCard[] = [];
  addUmaOpen = false;
  savingUma = false;
  umaForm = { name: '', rarity: 3, speed: 0, stamina: 0, power: 0, guts: 0, wit: 0 };
  selectedImage: File | null = null;
  imagePreview: string | null = null;
  createError: string | null = null;
  editUmaOpen = false;
  editingUmaId: number | null = null;
  editingUmaName = '';
  editingUmaImageUrl: string | null = null;
  selectedEditImage: File | null = null;
  editImagePreview: string | null = null;
  editError: string | null = null;
  editForm = {
    name: '', rarity: 3,
    baseStats: { speed: 0, stamina: 0, power: 0, guts: 0, wit: 0 } as UmaStats,
    maxStats: { speed: null, stamina: null, power: null, guts: null, wit: null } as { [K in keyof UmaStats]: number | null },
    growthRates: { speed: 0, stamina: 0, power: 0, guts: 0, wit: 0 } as UmaStats,
    aptitudes: { turf: 'G', dirt: 'G', short: 'G', mile: 'G', medium: 'G', long: 'G', front: 'G', leader: 'G', betweener: 'G', chaser: 'G' } as UmaAptitudes
  };
  readonly aptitudeFields: { key: keyof UmaAptitudes; label: string }[] = [
    { key: 'turf', label: 'Turf' }, { key: 'dirt', label: 'Dirt' }, { key: 'short', label: 'Short' },
    { key: 'mile', label: 'Mile' }, { key: 'medium', label: 'Medium' }, { key: 'long', label: 'Long' },
    { key: 'front', label: 'Front' }, { key: 'leader', label: 'Leader' }, { key: 'betweener', label: 'Betweener' }, { key: 'chaser', label: 'Chaser' }
  ];
  readonly aptitudeRanks = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S'];
  readonly statFields: { key: 'speed' | 'stamina' | 'power' | 'guts' | 'wit'; label: string }[] = [
    { key: 'speed', label: 'Speed' }, { key: 'stamina', label: 'Stamina' }, { key: 'power', label: 'Power' },
    { key: 'guts', label: 'Guts' }, { key: 'wit', label: 'Wit' }
  ];
  readonly editStatGroups: { key: 'baseStats' | 'maxStats' | 'growthRates'; label: string }[] = [
    { key: 'baseStats', label: 'Estadísticas base' }, { key: 'maxStats', label: 'Estadísticas a 5 estrellas' }, { key: 'growthRates', label: 'Growth rates (%)' }
  ];

  @HostListener('window:resize')
  onViewportResize() {
    if (window.innerWidth >= 1200) this.filtersOpen = false;
  }

  readonly imageCache = inject(ImageCacheService);
  imageStatus: string | null = null;
  umas: UmaCard[] = [];

  updateFilters(filters: CatalogFilters): void {
    this.filters = filters;
    this.filteredUmas = filterCatalog(this.umas, filters);
  }

  updateSearch(search: string): void { this.updateFilters({ ...this.filters, search }); }

  openFilters(section: 'filters' | 'rarity' | 'sort' = 'filters'): void {
    this.filterFocus = section;
    this.filtersOpen = true;
  }

  focusFilterSection(): void {
    const selector = this.filterFocus === 'sort' ? '.sort-label select' : this.filterFocus === 'rarity' ? '.rarity-filter button' : '.filters-heading button';
    document.querySelector<HTMLElement>(`ion-modal.filter-modal ${selector}`)?.focus();
  }
  cargando: boolean = true;
  isOffline: boolean = false;
  showOfflineBanner: boolean = false;
  cacheTime: string | null = null;
  errorMensaje: string | null = null;
  statusMessage: string | null = null;
  private loadingRequest = false;
  private destroyed = false;

  // Listener para detectar cuando el dispositivo se vuelve a conectar a la red o cable
  private onlineListener = () => {
    console.log('Reconexión detectada. Sincronizando datos automáticamente...');
    this.cargarUmas(false, true);
  };

  constructor(
    private umaService: UmaService,
    public authService: AuthService,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    window.addEventListener('online', this.onlineListener);
    await this.cargarUmas();
  }

  ngOnDestroy() {
    window.removeEventListener('online', this.onlineListener);
    this.destroyed = true;
  }

  /**
   * Evento para refrescar la lista con pull-to-refresh
   */
  async doRefresh(event: any) {
    await this.cargarUmas(true);
    event.target.complete();
  }

  chooseImage(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.selectedImage = file;
    this.imagePreview = file ? URL.createObjectURL(file) : null;
  }

  async saveUma() {
    if (this.savingUma || !this.selectedImage) return;
    this.savingUma = true;
    this.createError = null;
    const form = new FormData();
    Object.entries(this.umaForm).forEach(([key, value]) => form.append(key, String(value)));
    form.append('image', this.selectedImage);
    try {
      await this.umaService.createUma(form);
      this.addUmaOpen = false;
      this.umaForm = { name: '', rarity: 3, speed: 0, stamina: 0, power: 0, guts: 0, wit: 0 };
      this.selectedImage = null;
      this.imagePreview = null;
      await this.cargarUmas(true);
    } catch (error) {
      this.createError = dataErrorMessage(error);
    } finally {
      this.savingUma = false;
    }
  }

  beginEdit(uma: UmaCard) {
    this.editingUmaId = uma.id;
    this.editingUmaName = uma.name;
    this.editingUmaImageUrl = uma.imageUrl;
    this.selectedEditImage = null;
    this.editImagePreview = null;
    this.editForm = {
      name: uma.name,
      rarity: uma.rarity,
      baseStats: { ...uma.baseStats },
      maxStats: {
        speed: uma.maxStats?.speed ?? null, stamina: uma.maxStats?.stamina ?? null,
        power: uma.maxStats?.power ?? null, guts: uma.maxStats?.guts ?? null, wit: uma.maxStats?.wit ?? null
      },
      growthRates: { ...uma.growthRates },
      aptitudes: { ...uma.aptitudes }
    };
    this.editError = null;
    this.editUmaOpen = true;
  }

  chooseEditImage(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.selectedEditImage = file;
    this.editImagePreview = file ? URL.createObjectURL(file) : null;
  }

  async saveEdit() {
    if (this.savingUma || this.editingUmaId === null) return;
    this.savingUma = true;
    this.editError = null;
    try {
      await this.umaService.updateUma({ id: this.editingUmaId, ...this.editForm });
      if (this.selectedEditImage) {
        await this.umaService.replaceUmaImage(this.editingUmaId, this.selectedEditImage);
      }
      this.selectedEditImage = null;
      this.editImagePreview = null;
      this.editUmaOpen = false;
      await this.cargarUmas(true);
    } catch (error) {
      this.editError = dataErrorMessage(error);
      await this.cargarUmas();
    } finally {
      this.savingUma = false;
    }
  }

  /**
   * Carga de datos con sincronización y fallback offline automático
   */
  async cargarUmas(isManualRefresh = false, isAutoSync = false) {
    if (this.loadingRequest) return;
    this.loadingRequest = true;
    this.cargando = true;
    this.errorMensaje = null;
    this.imageStatus = null;
    this.cdr.detectChanges();

    try {
      // UmaService resuelve el GET /backend/api.php o recupera la copia local.
      const result = await this.umaService.getUmas();
      if (this.destroyed) return;
      // PHP envía rarity; se normaliza para el botón rareza_base★ de cada tarjeta.
      // Cada carga empieza en la rareza inicial, incluso después de actualizar.
      this.umas = result.data.map(uma => ({
        ...uma,
        rareza_base: uma.rareza_base ?? uma.rarity,
        statMode: 'base'
      }));
      this.filteredUmas = filterCatalog(this.umas, this.filters);
      this.isOffline = result.fromCache;
      this.cacheTime = result.timestamp || null;

      this.showOfflineBanner = result.fromCache;
      this.statusMessage = result.warning || null;
      this.imageStatus = result.imageStatus || null;

      if (!result.fromCache && (isManualRefresh || isAutoSync)) {
        const toast = await this.toastCtrl.create({
          message: isAutoSync ? '✅ Conexión recuperada: Datos sincronizados.' : '✅ Datos actualizados con el servidor.',
          duration: 2500,
          position: 'top',
          color: 'success'
        });
        await toast.present();
      } else if (result.fromCache && isManualRefresh) {
        const toast = await this.toastCtrl.create({
          message: 'No se pudo actualizar. Mostrando la última copia guardada.',
          duration: 3000,
          position: 'top',
          color: 'warning'
        });
        await toast.present();
      }
    } catch (error) {
      console.error('Error al conectar y no hay caché disponible:', error);
      this.errorMensaje = dataErrorMessage(error);
    } finally {
      this.cargando = false;
      this.loadingRequest = false;
      if (!this.destroyed) this.cdr.detectChanges();
    }
  }

  /**
   * Retorna el color del ion-badge de Ionic según el rango de aptitud
   */
  getAptitudeColor(rank: string): string {
    if (!rank) return 'medium';
    switch (rank.toUpperCase()) {
      case 'S':
      case 'A':
        return 'success';
      case 'B':
      case 'C':
        return 'warning';
      case 'D':
      case 'E':
        return 'tertiary';
      default:
        return 'medium';
    }
  }
}
