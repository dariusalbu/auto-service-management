import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ShoppingCart,
  ReceiptText,
  Trash2,
  RefreshCw,
  CheckCircle2,
  LogIn,
  Minus,
  Plus,
  ClipboardList,
} from 'lucide-react';
import { ordersApi } from '../api/client';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import {
  ORDER_STATUSES,
  formatCurrency,
  type OrderDTO,
  type OrderStatus,
} from '../types/api';

const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  PENDING: 'badge-warning',
  PROCESSING: 'badge-blue',
  COMPLETED: 'badge-success',
  CANCELLED: 'badge-danger',
};

export function OrdersPage() {
  const { isAuthenticated, isEmployee } = useAuth();
  const { t, tOrderStatus } = useI18n();
  const { showToast } = useToast();
  const {
    cart,
    loading: cartLoading,
    addToCart,
    removeFromCart,
    placeOrder,
    refreshCart,
  } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab =
    isEmployee && searchParams.get('tab') === 'staff' ? 'staff' : 'mine';

  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders([]);
      setLoadingOrders(false);
      return;
    }
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const data =
        activeTab === 'staff'
          ? await ordersApi.getAllForStaff()
          : await ordersApi.getMine();
      setOrders(data);
    } catch (err) {
      setOrdersError(
        err instanceof Error ? err.message : 'Unable to load order history.'
      );
    } finally {
      setLoadingOrders(false);
    }
  }, [isAuthenticated, activeTab]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  if (!isAuthenticated) {
    return (
      <div className="card empty-state" style={{ maxWidth: 480, margin: '24px auto' }}>
        <ShoppingCart size={30} />
        <h3>{t('orders.signInPrompt')}</h3>
        <div
          style={{
            marginTop: 18,
            display: 'flex',
            gap: 10,
            justifyContent: 'center',
          }}
        >
          <Link to="/login" className="btn btn-primary">
            <LogIn size={15} />
            {t('nav.signIn')}
          </Link>
          <Link to="/register" className="btn btn-secondary">
            {t('orders.createAccount')}
          </Link>
        </div>
      </div>
    );
  }

  const handleCheckout = async () => {
    try {
      const created = await placeOrder();
      showToast(`#${created.id} — ${formatCurrency(created.totalPrice)}`);
      await loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to place order.', 'error');
    }
  };

  const handleIncrementItem = async (
    partId?: number,
    serviceLocationId?: number
  ) => {
    if (!partId || !serviceLocationId) return;
    try {
      await addToCart(partId, serviceLocationId, 1);
      showToast('OK');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update cart.', 'error');
    }
  };

  const handleDecrementItem = async (
    partId?: number,
    serviceLocationId?: number,
    qty = 1
  ) => {
    if (!partId || !serviceLocationId) return;
    try {
      await removeFromCart(partId, serviceLocationId, qty);
      showToast('OK');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update cart.', 'error');
    }
  };

  const handleStatusChange = async (orderId: number, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      const updated = await ordersApi.updateStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      showToast(`#${orderId} -> ${tOrderStatus(nextStatus)}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to update order status.',
        'error'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: number) => {
    setDeletingId(orderId);
    try {
      await ordersApi.delete(orderId);
      showToast(`#${orderId}`);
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
          <h1 className="page-title">
            {activeTab === 'staff' ? t('orders.staffTitle') : t('orders.title')}
          </h1>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {isEmployee && (
            <>
              <button
                type="button"
                className={`btn btn-sm ${
                  activeTab === 'mine' ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => setSearchParams({})}
              >
                <ShoppingCart size={14} />
                {t('orders.myTab')}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${
                  activeTab === 'staff' ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => setSearchParams({ tab: 'staff' })}
              >
                <ClipboardList size={14} />
                {t('orders.staffTab')}
              </button>
            </>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              void loadOrders();
              void refreshCart();
            }}
            disabled={loadingOrders}
          >
            <RefreshCw size={14} />
            {t('common.refresh')}
          </button>
        </div>
      </div>

      {ordersError && <div className="alert alert-danger">{ordersError}</div>}

      <div className={activeTab === 'staff' ? '' : 'split-grid'}>
        {activeTab === 'mine' && (
          <div className="card">
            <div className="card-header">
              <h2
                className="card-title"
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <ShoppingCart size={17} />
                {t('orders.currentCart')}
              </h2>
              {cartItems.length > 0 && (
                <span className="badge badge-blue">
                  {t('orders.itemsCount', { count: cartItems.length })}
                </span>
              )}
            </div>

            {cartItems.length === 0 ? (
              <div className="empty-state">
                <ShoppingCart size={28} />
                <h3>{t('orders.cartEmpty')}</h3>
              </div>
            ) : (
              <div
                className="card-body"
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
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
                        {item.partDTO?.code}
                        {item.serviceLocationName
                          ? ` · ${item.serviceLocationName}`
                          : ''}{' '}
                        · {item.quantity} × {formatCurrency(item.partDTO?.price)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 600 }}>
                        {formatCurrency((item.partDTO?.price ?? 0) * item.quantity)}
                      </span>
                      {item.serviceLocationId && (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            title="-1"
                            disabled={cartLoading}
                            onClick={() =>
                              void handleDecrementItem(
                                item.partDTO?.id,
                                item.serviceLocationId,
                                1
                              )
                            }
                          >
                            <Minus size={14} />
                          </button>
                          <span style={{ minWidth: 20, textAlign: 'center', fontWeight: 600 }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            title="+1"
                            disabled={cartLoading}
                            onClick={() =>
                              void handleIncrementItem(
                                item.partDTO?.id,
                                item.serviceLocationId
                              )
                            }
                          >
                            <Plus size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost danger"
                            title={t('common.delete')}
                            disabled={cartLoading}
                            onClick={() =>
                              void handleDecrementItem(
                                item.partDTO?.id,
                                item.serviceLocationId,
                                item.quantity
                              )
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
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
                  <span>{t('orders.total')}</span>
                  <span>{formatCurrency(cartTotal)}</span>
                </div>

                <button
                  type="button"
                  className="btn btn-buy"
                  disabled={cartLoading}
                  onClick={() => void handleCheckout()}
                >
                  <CheckCircle2 size={16} />
                  {cartLoading ? t('orders.placingOrder') : t('orders.placeOrder')}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="card">
          <div className="card-header">
            <h2
              className="card-title"
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <ReceiptText size={17} />
              {activeTab === 'staff'
                ? t('orders.allClientOrders')
                : t('orders.orderHistory')}
            </h2>
            <span className="badge badge-neutral">
              {t('orders.totalCount', { count: orders.length })}
            </span>
          </div>

          {loadingOrders ? (
            <div className="empty-state">
              <p>{t('orders.loading')}</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <ReceiptText size={28} />
              <h3>{t('orders.noOrders')}</h3>
            </div>
          ) : (
            <div
              className="card-body"
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              {orders.map((order) => {
                const status = order.status ?? 'PENDING';
                return (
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
                        flexWrap: 'wrap',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontWeight: 700 }}>
                          {t('orders.orderNumber', { id: order.id })}
                        </span>
                        <span className={`badge ${ORDER_STATUS_BADGE[status]}`}>
                          {tOrderStatus(status)}
                        </span>
                        {activeTab === 'staff' && order.userEmail && (
                          <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                            {order.userEmail}
                          </span>
                        )}
                        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleString()
                            : ''}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {activeTab === 'staff' && (
                          <select
                            className="select"
                            style={{ width: 155, height: 32, fontSize: 12.5 }}
                            value={status}
                            disabled={updatingId === order.id}
                            onChange={(e) =>
                              void handleStatusChange(
                                order.id,
                                e.target.value as OrderStatus
                              )
                            }
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {tOrderStatus(s)}
                              </option>
                            ))}
                          </select>
                        )}
                        <strong style={{ fontSize: 15 }}>
                          {formatCurrency(order.totalPrice)}
                        </strong>
                        <button
                          type="button"
                          className="btn btn-ghost danger"
                          title={t('common.delete')}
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
                              {line.quantity} × {line.partDTO?.name ?? t('common.part')} (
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
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
