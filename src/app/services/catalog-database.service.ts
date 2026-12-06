import { Injectable } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Uma } from '../models/uma.model';

export interface CatalogSnapshot {
  data: Uma[];
  timestamp: string;
}

interface CatalogDatabasePlugin {
  save(snapshot: CatalogSnapshot): Promise<void>;
  read(): Promise<{ found: boolean; data?: unknown; timestamp?: unknown }>;
  clear(): Promise<void>;
}

const database = registerPlugin<CatalogDatabasePlugin>('CatalogDatabase');

/** SQLite is native to Android; the existing web cache remains available in browsers. */
@Injectable({ providedIn: 'root' })
export class CatalogDatabaseService {
  isAndroid(): boolean { return Capacitor.getPlatform() === 'android'; }
  save(snapshot: CatalogSnapshot): Promise<void> { return database.save(snapshot); }
  read(): Promise<{ found: boolean; data?: unknown; timestamp?: unknown }> { return database.read(); }
  clear(): Promise<void> { return database.clear(); }
}
