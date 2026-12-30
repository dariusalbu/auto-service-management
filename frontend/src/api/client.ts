import type {
  AddToCartRequest,
  AdminUserRequest,
  CartDTO,
  ForgotPasswordRequest,
  InventoryDTO,
  InventorySearchParams,
  InventoryWritePayload,
  LocationSearchParams,
  LoginRequest,
  OrderDTO,
  OrderStatus,
  PageResponse,
  PartDTO,
  RegisterRequest,
  ServiceLocationDTO,
  UserDTO,
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const body = (await response.json()) as Record<string, unknown>;
        const extracted =
          body['Error : '] ?? body['error'] ?? body['message'] ?? body['detail'];
        if (typeof extracted === 'string' && extracted.trim()) {
          message = extracted;
        }
      } else {
        const text = await response.text();
        if (text.trim()) {
          message = text.slice(0, 200);
        }
      }
    } catch {
      // Fallback to default message
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function toQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const authApi = {
  me: () => request<UserDTO>('/api/auth/me'),
  login: (payload: LoginRequest) =>
    request<UserDTO>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  register: (payload: RegisterRequest) =>
    request<UserDTO>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request<void>('/api/auth/logout', {
      method: 'POST',
    }),
  forgotPassword: (payload: ForgotPasswordRequest) =>
    request<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const adminUsersApi = {
  getAll: () => request<UserDTO[]>('/api/admin/users'),
  create: (payload: AdminUserRequest) =>
    request<UserDTO>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: AdminUserRequest) =>
    request<UserDTO>(`/api/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  delete: (id: number) =>
    request<void>(`/api/admin/users/${id}`, {
      method: 'DELETE',
    }),
};

export const partsApi = {
  getAll: () => request<PartDTO[]>('/api/parts'),
  getById: (id: number) => request<PartDTO>(`/api/parts/${id}`),
  create: (part: PartDTO) =>
    request<PartDTO>('/api/parts', {
      method: 'POST',
      body: JSON.stringify(part),
    }),
  update: (id: number, part: PartDTO) =>
    request<PartDTO>(`/api/parts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(part),
    }),
  delete: (id: number) =>
    request<void>(`/api/parts/${id}`, {
      method: 'DELETE',
    }),
};

export const locationsApi = {
  search: (params: LocationSearchParams = {}) =>
    request<PageResponse<ServiceLocationDTO>>(
      `/api/service-locations/search${toQueryString({
        locationName: params.locationName,
        address: params.address,
        city: params.city,
        page: params.page ?? 0,
        size: params.size ?? 10,
      })}`
    ),
  getById: (id: number) =>
    request<ServiceLocationDTO>(`/api/service-locations/${id}`),
  create: (location: ServiceLocationDTO) =>
    request<ServiceLocationDTO>('/api/service-locations', {
      method: 'POST',
      body: JSON.stringify(location),
    }),
  update: (id: number, location: ServiceLocationDTO) =>
    request<ServiceLocationDTO>(`/api/service-locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(location),
    }),
  delete: (id: number) =>
    request<void>(`/api/service-locations/${id}`, {
      method: 'DELETE',
    }),
};

export const inventoryApi = {
  search: (params: InventorySearchParams = {}) =>
    request<PageResponse<InventoryDTO>>(
      `/api/inventory/search${toQueryString({
        partCode: params.partCode,
        partName: params.partName,
        partManufacturer: params.partManufacturer,
        partCategory: params.partCategory,
        minPrice: params.minPrice,
        maxPrice: params.maxPrice,
        locationName: params.locationName,
        locationAddress: params.locationAddress,
        locationCity: params.locationCity,
        inStockOnly: params.inStockOnly ? true : undefined,
        page: params.page ?? 0,
        size: params.size ?? 10,
      })}`
    ),
  getById: (id: number) => request<InventoryDTO>(`/api/inventory/${id}`),
  create: (payload: InventoryWritePayload) =>
    request<InventoryDTO>('/api/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: InventoryWritePayload) =>
    request<InventoryDTO>(`/api/inventory/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  delete: (id: number) =>
    request<void>(`/api/inventory/${id}`, {
      method: 'DELETE',
    }),
};

export const cartApi = {
  get: () => request<CartDTO>('/api/cart'),
  add: (payload: AddToCartRequest) =>
    request<CartDTO>('/api/cart/add', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (payload: AddToCartRequest) =>
    request<CartDTO>('/api/cart/update', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const ordersApi = {
  getMine: () => request<OrderDTO[]>('/api/order'),
  getAllForStaff: () => request<OrderDTO[]>('/api/order/all'),
  create: () =>
    request<OrderDTO>('/api/order', {
      method: 'POST',
    }),
  updateStatus: (id: number, status: OrderStatus) =>
    request<OrderDTO>(`/api/order/${id}/status?status=${encodeURIComponent(status)}`, {
      method: 'PUT',
    }),
  delete: (id: number) =>
    request<void>(`/api/order/${id}`, {
      method: 'DELETE',
    }),
};
