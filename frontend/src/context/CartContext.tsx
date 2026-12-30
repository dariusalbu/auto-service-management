import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { cartApi, ordersApi } from '../api/client';
import { useAuth } from './AuthContext';
import type { CartDTO, OrderDTO } from '../types/api';

interface CartContextValue {
  cart: CartDTO | null;
  itemCount: number;
  loading: boolean;
  lastError: string | null;
  refreshCart: () => Promise<void>;
  addToCart: (partId: number, serviceLocationId: number, quantity: number) => Promise<CartDTO>;
  removeFromCart: (partId: number, serviceLocationId: number, quantity: number) => Promise<CartDTO>;
  placeOrder: () => Promise<OrderDTO>;
  clearError: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState<CartDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(null);
      return;
    }
    try {
      const data = await cartApi.get();
      setCart(data);
    } catch {
      setCart(null);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (partId: number, serviceLocationId: number, quantity: number) => {
      setLoading(true);
      setLastError(null);
      try {
        const updated = await cartApi.add({ partId, serviceLocationId, quantity });
        setCart(updated);
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to add item to cart';
        setLastError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const removeFromCart = useCallback(
    async (partId: number, serviceLocationId: number, quantity: number) => {
      setLoading(true);
      setLastError(null);
      try {
        const updated = await cartApi.update({ partId, serviceLocationId, quantity });
        setCart(updated);
        return updated;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to update cart';
        setLastError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const placeOrder = useCallback(async () => {
    setLoading(true);
    setLastError(null);
    try {
      const order = await ordersApi.create();
      setCart((prev) => (prev ? { ...prev, cartItemDTOList: [] } : null));
      return order;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to place order';
      setLastError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const itemCount =
    cart?.cartItemDTOList?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        loading,
        lastError,
        refreshCart,
        addToCart,
        removeFromCart,
        placeOrder,
        clearError: () => setLastError(null),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
