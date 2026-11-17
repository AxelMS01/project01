import { RealWorldLocation } from '../models/real-world-location.model';

// Referencias consultadas el 17/11/2026. Los puntos representan el recinto, no su entrada.
export const REAL_WORLD_LOCATIONS: ReadonlyArray<RealWorldLocation> = [
  {
    id: 'tokyo-racecourse', name: 'Tokyo Racecourse', city: 'Fuchū', prefecture: 'Tokio', country: 'Japón',
    latitude: 35.6625, longitude: 139.4850, category: 'racecourse',
    description: 'Sede del Japanese Derby y la Japan Cup. Permite descubrir el contexto de las carreras del caballo que inspiró a Special Week.',
    character: 'Special Week', work: 'Uma Musume: Pretty Derby', relation: 'historical-horse',
    relationNote: 'Vínculo histórico con el caballo real; no se atribuye una escena concreta del anime.',
    coordinateNote: 'Punto aproximado del recinto contrastado con la cartografía pública; no indica un acceso.',
    sources: [
      { label: 'JRA · Tokyo Racecourse', url: 'https://japanracing.jp/en/racing/go_racing/jra_racecourses/j01.html' },
      { label: 'JRA · Japan Cup 1999 (Special Week)', url: 'https://japanracing.jp/en/japancup/jc/past_pdf/1999.pdf' },
      { label: 'Referencia de coordenadas · Tokyo', url: 'https://en.wikipedia.org/wiki/Tokyo_Racecourse' }
    ]
  },
  {
    id: 'nakayama-racecourse', name: 'Nakayama Racecourse', city: 'Funabashi', prefecture: 'Chiba', country: 'Japón',
    latitude: 35.7256, longitude: 139.9625, category: 'racecourse',
    description: 'Sede del Arima Kinen, una carrera vinculada a la trayectoria del caballo Tokai Teio, inspiración del personaje.',
    character: 'Tokai Teio', work: 'Uma Musume: Pretty Derby Season 2', relation: 'historical-horse',
    relationNote: 'Vínculo histórico con el caballo real; no se atribuye una escena concreta del anime.',
    coordinateNote: 'Punto aproximado del recinto contrastado con la cartografía pública; no indica un acceso.',
    sources: [
      { label: 'JRA · Nakayama Racecourse', url: 'https://japanracing.jp/en/racing/go_racing/jra_racecourses/j02.html' },
      { label: 'JRA · Historial del Arima Kinen', url: 'https://www.jra.go.jp/datafile/seiseki/g1/arima/' },
      { label: 'Referencia de coordenadas · Nakayama', url: 'https://en.wikipedia.org/wiki/Nakayama_Racecourse' }
    ]
  },
  {
    id: 'kyoto-racecourse', name: 'Kyoto Racecourse', city: 'Kioto (Fushimi)', prefecture: 'Kioto', country: 'Japón',
    latitude: 34.90667, longitude: 135.7250, category: 'racecourse',
    description: 'Hipódromo asociado al Tennō Shō de primavera y a la trayectoria del caballo Mejiro McQueen.',
    character: 'Mejiro McQueen', work: 'Uma Musume: Pretty Derby Season 2', relation: 'historical-horse',
    relationNote: 'Vínculo histórico con el caballo real; no se atribuye una escena concreta del anime.',
    coordinateNote: 'Punto aproximado del recinto contrastado con Wikidata; no indica un acceso.',
    sources: [
      { label: 'JRA · Acceso a Kyoto Racecourse', url: 'https://www.jra.go.jp/facilities/race/kyoto/access/' },
      { label: 'JRA · Historial del Tennō Shō de primavera', url: 'https://www.jra.go.jp/datafile/seiseki/g1/haruten/' },
      { label: 'Wikidata · Coordenadas', url: 'https://www.wikidata.org/wiki/Q6452200' }
    ]
  },
  {
    id: 'kasamatsu-racecourse', name: 'Kasamatsu Racecourse', city: 'Kasamatsu', prefecture: 'Gifu', country: 'Japón',
    latitude: 35.372167, longitude: 136.767528, category: 'racecourse',
    description: 'Hipódromo relacionado con la etapa inicial del caballo Oguri Cap. El recinto también ha celebrado colaboraciones oficiales con Cinderella Gray.',
    character: 'Oguri Cap', work: 'Uma Musume: Cinderella Gray', relation: 'historical-horse',
    relationNote: 'Historia del caballo real y colaboración oficial documentada; no se afirma una aparición en un episodio específico.',
    coordinateNote: 'Punto aproximado del recinto corregido al contrastar la referencia pública; no indica un acceso.',
    sources: [
      { label: 'Kasamatsu · Colaboración oficial Cinderella Gray', url: 'https://www.kasamatsu-keiba.com/resources/pdfs/news/2024/1713675868_944c12dd70633bb966c9.pdf' },
      { label: 'Referencia de coordenadas · Kasamatsu', url: 'https://en.wikipedia.org/wiki/Kasamatsu_Racecourse' }
    ]
  }
];
