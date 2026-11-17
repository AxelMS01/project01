export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type LocationRelation = 'historical-horse' | 'depicted-in-work' | 'official-collaboration';

export interface RealWorldLocation extends Coordinates {
  id: string;
  name: string;
  city: string;
  prefecture: string;
  country: string;
  category: 'racecourse' | 'station' | 'monument' | 'shrine' | 'museum' | 'scene';
  description: string;
  character: string;
  work: string;
  relation: LocationRelation;
  relationNote: string;
  imageUrl?: string;
  sources: ReadonlyArray<{ label: string; url: string }>;
  coordinateNote: string;
}

export function googleMapsUrl(place: Coordinates): string {
  return `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;
}
