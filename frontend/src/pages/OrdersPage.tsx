import { useCallback, useEffect, useState } from 'react';
import {
  ShoppingCart,
  ReceiptText,
  Trash2,
  RefreshCw,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { ordersApi } from '../api/client';
import { useToast } from '../components/Toast';
import { useCart } from '../context/CartContext';
import { formatCurrency, type OrderDTO } from '../types/api';

export function OrdersPage() {
  const { showToast } = useToast();
  const { cart, loading: cartLoading, lastError, placeOrder } = useCart();

  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const data = await ordersApi.getAll();
      setOrders(data);
    } catch (err) {
      setOrdersError(
        err instanceof Error ? err.message : 'Unable to load order history.'
      );
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleCheckout = async () => {
    try {
      const created = await placeOrder();
      showToast(`Order #${created.id} placed (${formatCurrency(created.totalPrice)}).`);
      await loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to place order.', 'error');
    }
  };

  const handleDeleteOrder = async (orderId: number) => {
    setDeletingId(orderId);
    try {
      await ordersApi.delete(orderId);
      showToast(`Order #${orderId} deleted.`);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete order.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const cartItems = cart?.cartItemDTOList ?? [];
  const cartTotal = cartItems.reduce(
    (sum, item) => sum + (item.partDTO?.price ?? 0) * item.quantity,
    0
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Cart &amp; Orders</h1>
          <p className="page-subtitle">
            Review items added from Inventory, place orders, and inspect order history.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void loadOrders()}
          disabled={loadingOrders}
        >
          <RefreshCw size={15} />
          Refresh Orders
        </button>
      </div>

      {(ordersError || lastError) && (
        <div className="alert alert-warning">
          <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Authentication required on backend:</strong>{' '}
            {ordersError ?? lastError}. Both <code>/api/cart/*</code> and{' '}
            <code>/api/order</code> rely on an authenticated Spring Security{' '}
            <code>Principal</code> (email). Once login/authentication is enabled in{' '}
            <code>SecurityConfig</code>, cart &amp; order actions will persist directly to
            PostgreSQL.
          </div>
        </div>
      )}

      <div className="split-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShoppingCart size={17} />
              Current Cart
            </h2>
            {cartItems.length > 0 && (
              <span className="badge badge-blue">{cartItems.length} item(s)</span>
            )}
          </div>

          {cartItems.length === 0 ? (
            <div className="empty-state">
              <ShoppingCart size={28} />
              <h3>Your cart is empty</h3>
              <p>
                Go to <strong>Inventory</strong> and click the cart icon on any in-stock
                item to add it here.
              </p>
            </div>
          ) : (
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: 12,
                    borderBottom: '1px solid var(--border)',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{item.partDTO?.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      {item.partDTO?.code} · Qty: {item.quantity} ×{' '}
                      {formatCurrency(item.partDTO?.price)}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600 }}>
                    {formatCurrency((item.partDTO?.price ?? 0) * item.quantity)}
                  </div>
                </div>
              ))}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 4,
                  fontSize: 16,
                  fontWeight: 700,
                }}
              >
                <span>Total</span>
                <span>{formatCurrency(cartTotal)}</span>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                disabled={cartLoading}
                onClick={() => void handleCheckout()}
              >
                <CheckCircle2 size={16} />
                {cartLoading ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ReceiptText size={17} />
              Order History
            </h2>
            <span className="badge badge-neutral">{orders.length} total</span>
          </div>

          {loadingOrders ? (
            <div className="empty-state">
              <p>Loading orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <ReceiptText size={28} />
              <h3>No orders yet</h3>
              <p>Placed orders will appear here with line items and purchase prices.</p>
            </div>
          ) : (
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {orders.map((order) => (
                <div
                  key={order.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: 14,
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 10,
                      gap: 10,
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 700 }}>Order #{order.id}</span>
                      <span
                        style={{
                          marginLeft: 10,
                          fontSize: 12.5,
                          color: 'var(--text-muted)',
                        }}
                      >
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleString()
                          : ''}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <strong style={{ fontSize: 15 }}>
                        {formatCurrency(order.totalPrice)}
                      </strong>
                      <button
                        type="button"
                        className="btn btn-ghost danger"
                        title="Delete order"
                        disabled={deletingId === order.id}
                        onClick={() => void handleDeleteOrder(order.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {order.orderItemList?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {order.orderItemList.map((line) => (
                        <div
                          key={line.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 13,
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <span>
                            {line.quantity} × {line.partDTO?.name ?? 'Part'} (
                            <span className="mono">{line.partDTO?.code}</span>)
                          </span>
                          <span>
                            {formatCurrency(line.priceAtPurchase * line.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
