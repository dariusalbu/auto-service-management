import type { PartCategory, PartDTO } from '../types/api';

const CATEGORY_IMAGE_MAP: Record<PartCategory, string> = {
  BRAKES: '/parts/brakes.jpg',
  WHEELS_TIRES: '/parts/brakes.jpg',

  FILTERS: '/parts/filters.jpg',
  ENGINE_OILS_FLUIDS: '/parts/filters.jpg',
  FUEL_SYSTEM: '/parts/filters.jpg',
  WIPERS_WASHERS: '/parts/filters.jpg',

  BATTERIES: '/parts/electrical.jpg',
  ELECTRICITY: '/parts/electrical.jpg',
  IGNITION: '/parts/electrical.jpg',
  LIGHTING: '/parts/electrical.jpg',
  HEATING_AIR_CONDITIONING: '/parts/electrical.jpg',

  ENGINE: '/parts/engine.jpg',
  ENGINE_COOLING: '/parts/engine.jpg',
  EXHAUST: '/parts/engine.jpg',
  TRANSMISSION: '/parts/engine.jpg',
  DRIVETRAIN: '/parts/engine.jpg',
  SUSPENSION: '/parts/engine.jpg',
  STEERING: '/parts/engine.jpg',
  BODY: '/parts/engine.jpg',
  INTERIOR: '/parts/engine.jpg',
  ACCESSORIES: '/parts/engine.jpg',
  UNIVERSAL: '/parts/engine.jpg',
};

export function getPartImageUrl(part?: PartDTO | null): string {
  if (!part) return '/parts/engine.jpg';
  if (part.thumbnailUrl && part.thumbnailUrl.trim()) {
    return part.thumbnailUrl;
  }
  if (part.images && part.images.length > 0 && part.images[0]?.imageUrl) {
    return part.images[0].imageUrl;
  }
  if (part.category && CATEGORY_IMAGE_MAP[part.category]) {
    return CATEGORY_IMAGE_MAP[part.category];
  }
  return '/parts/engine.jpg';
}

export function splitPrice(amount?: number | null): { whole: string; decimals: string } {
  if (amount == null || Number.isNaN(amount)) {
    return { whole: '—', decimals: '' };
  }
  const fixed = amount.toFixed(2);
  const [whole, decimals] = fixed.split('.');
  return {
    whole: Number(whole).toLocaleString('en-US'),
    decimals,
  };
}
