import type { PartCategory, PartDTO } from '../types/api';

const CATEGORY_IMAGE_MAP: Record<PartCategory, string> = {
  BRAKES: '/parts/brakes.jpg',
  WHEELS_TIRES: '/parts/brake-discs.jpg',

  FILTERS: '/parts/air-filter.jpg',
  ENGINE_OILS_FLUIDS: '/parts/engine-oil.jpg',
  FUEL_SYSTEM: '/parts/filters.jpg',

  WIPERS_WASHERS: '/parts/wipers.jpg',
  IGNITION: '/parts/spark-plugs.jpg',
  LIGHTING: '/parts/bulbs.jpg',
  ENGINE_COOLING: '/parts/radiator.jpg',
  TRANSMISSION: '/parts/clutch.jpg',
  EXHAUST: '/parts/oxygen-sensor.jpg',

  BATTERIES: '/parts/electrical.jpg',
  ELECTRICITY: '/parts/electrical.jpg',
  HEATING_AIR_CONDITIONING: '/parts/radiator.jpg',

  ENGINE: '/parts/engine.jpg',
  DRIVETRAIN: '/parts/clutch.jpg',
  SUSPENSION: '/parts/engine.jpg',
  STEERING: '/parts/engine.jpg',
  BODY: '/parts/engine.jpg',
  INTERIOR: '/parts/engine.jpg',
  ACCESSORIES: '/parts/engine.jpg',
  UNIVERSAL: '/parts/engine.jpg',
};

export function getFallbackPartImageUrl(part?: PartDTO | null): string {
  if (!part) return '/parts/engine.jpg';

  const name = part.name?.toLowerCase() ?? '';
  if (name.includes('oil filter') || name.includes('fuel filter')) {
    return '/parts/filters.jpg';
  }
  if (name.includes('air filter') || name.includes('pollen') || name.includes('cabin')) {
    return '/parts/air-filter.jpg';
  }
  if (name.includes('engine oil') || name.includes('5w-30') || name.includes('coolant') || name.includes('antifreeze')) {
    return '/parts/engine-oil.jpg';
  }
  if (name.includes('brake disc') || name.includes('rotor')) {
    return '/parts/brake-discs.jpg';
  }
  if (name.includes('brake pad') || name.includes('brake')) {
    return '/parts/brakes.jpg';
  }
  if (name.includes('spark plug') || name.includes('iridium')) {
    return '/parts/spark-plugs.jpg';
  }
  if (name.includes('battery')) {
    return '/parts/electrical.jpg';
  }
  if (name.includes('alternator')) {
    return '/parts/electrical.jpg';
  }
  if (name.includes('shock absorber') || name.includes('strut')) {
    return '/parts/engine.jpg';
  }
  if (name.includes('bulb') || name.includes('h7') || name.includes('headlight')) {
    return '/parts/bulbs.jpg';
  }
  if (name.includes('wiper')) {
    return '/parts/wipers.jpg';
  }
  if (name.includes('radiator')) {
    return '/parts/radiator.jpg';
  }
  if (name.includes('clutch') || name.includes('flywheel')) {
    return '/parts/clutch.jpg';
  }
  if (name.includes('oxygen') || name.includes('lambda')) {
    return '/parts/oxygen-sensor.jpg';
  }

  if (part.category && CATEGORY_IMAGE_MAP[part.category]) {
    return CATEGORY_IMAGE_MAP[part.category];
  }
  return '/parts/engine.jpg';
}

export function getPartImageUrl(part?: PartDTO | null): string {
  if (!part) return '/parts/engine.jpg';

  const remoteUrl =
    (part.thumbnailUrl && part.thumbnailUrl.trim()) ||
    (part.images && part.images.length > 0 ? part.images[0]?.imageUrl : '');

  // Only use explicit absolute/http URLs directly; local /uploads/ files may not exist
  if (remoteUrl && /^https?:\/\//i.test(remoteUrl)) {
    return remoteUrl;
  }

  return getFallbackPartImageUrl(part);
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
