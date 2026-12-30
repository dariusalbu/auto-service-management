export const PART_CATEGORIES = [
  'ENGINE',
  'ENGINE_COOLING',
  'ENGINE_OILS_FLUIDS',
  'EXHAUST',
  'FUEL_SYSTEM',
  'FILTERS',
  'TRANSMISSION',
  'DRIVETRAIN',
  'BRAKES',
  'SUSPENSION',
  'STEERING',
  'IGNITION',
  'ELECTRICITY',
  'BATTERIES',
  'LIGHTING',
  'BODY',
  'WIPERS_WASHERS',
  'INTERIOR',
  'HEATING_AIR_CONDITIONING',
  'WHEELS_TIRES',
  'ACCESSORIES',
  'UNIVERSAL',
] as const;

export type PartCategory = (typeof PART_CATEGORIES)[number];

export type StockStatus =
  | 'IN_STOCK'
  | 'LOW_STOCK'
  | 'OUT_OF_STOCK'
  | 'DISCONTINUED';

export const USER_ROLES = [
  'CLIENT',
  'MECHANIC',
  'RECEPTIONIST',
  'STOCK_MANAGER',
  'MANAGER',
  'ADMIN',
] as const;

export type Role = (typeof USER_ROLES)[number];

export const ORDER_STATUSES = [
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface UserDTO {
  id: number;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  role: Role;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
  newPassword: string;
}

export interface AdminUserRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  password?: string;
  role: Role;
}

export interface PartImageDTO {
  id: number;
  imageUrl: string;
}

export interface PartDTO {
  id?: number;
  code: string;
  name: string;
  manufacturer: string;
  category: PartCategory;
  price: number;
  active?: boolean;
  thumbnailUrl?: string | null;
  images?: PartImageDTO[] | null;
}

export interface ServiceLocationDTO {
  id?: number;
  locationName: string;
  address: string;
  city: string;
}

export interface InventoryDTO {
  id?: number;
  serviceLocation: ServiceLocationDTO;
  part: PartDTO;
  currentStock: number;
  stockStatus?: StockStatus;
}

export interface InventoryWritePayload {
  serviceLocation: { id: number };
  part: { id: number };
  currentStock: number;
}

export interface AddToCartRequest {
  partId: number;
  serviceLocationId: number;
  quantity: number;
}

export interface CartItemDTO {
  id: number;
  partDTO: PartDTO;
  serviceLocationId?: number;
  serviceLocationName?: string;
  quantity: number;
}

export interface CartDTO {
  id: number | null;
  userId: number;
  cartItemDTOList: CartItemDTO[];
}

export interface OrderItemDTO {
  id: number;
  partDTO: PartDTO;
  priceAtPurchase: number;
  quantity: number;
}

export interface OrderDTO {
  id: number;
  userId: number;
  userEmail?: string;
  totalPrice: number;
  createdAt: string;
  status?: OrderStatus;
  orderItemList: OrderItemDTO[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface InventorySearchParams {
  partCode?: string;
  partName?: string;
  partManufacturer?: string;
  partCategory?: PartCategory | '';
  minPrice?: string;
  maxPrice?: string;
  locationName?: string;
  locationAddress?: string;
  locationCity?: string;
  inStockOnly?: boolean;
  page?: number;
  size?: number;
}

export interface LocationSearchParams {
  locationName?: string;
  address?: string;
  city?: string;
  page?: number;
  size?: number;
}

export function formatCategory(category?: string | null): string {
  if (!category) return 'Uncategorized';
  return category
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function formatRole(role?: Role | null): string {
  if (!role) return 'Guest';
  return role
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function formatCurrency(amount?: number | null): string {
  if (amount == null || Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'RON',
    minimumFractionDigits: 2,
  }).format(amount);
}
