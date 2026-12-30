import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  RotateCcw,
  Boxes,
  ShoppingCart,
} from 'lucide-react';
import { inventoryApi, locationsApi, partsApi } from '../api/client';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { getPartImageUrl } from '../utils/partMedia';
import {
  PART_CATEGORIES,
  formatCurrency,
  type InventoryDTO,
  type InventorySearchParams,
  type PageResponse,
  type PartCategory,
  type PartDTO,
  type ServiceLocationDTO,
} from '../types/api';

const INITIAL_FILTERS: InventorySearchParams = {
  partCode: '',
  partName: '',
  partManufacturer: '',
  partCategory: '',
  minPrice: '',
  maxPrice: '',
  locationName: '',
  locationAddress: '',
  locationCity: '',
  inStockOnly: false,
  page: 0,
  size: 10,
};

interface StockFormState {
  partId: string;
  serviceLocationId: string;
  currentStock: string;
}

export function InventoryPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isEmployee } = useAuth();
  const { t, tCategory } = useI18n();
  const { showToast } = useToast();
  const { addToCart } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFromUrl: InventorySearchParams = {
    ...INITIAL_FILTERS,
    partName: searchParams.get('partName') ?? '',
    partCategory: (searchParams.get('partCategory') as PartCategory | '') ?? '',
  };

  const [filters, setFilters] = useState<InventorySearchParams>(initialFromUrl);
  const [appliedFilters, setAppliedFilters] =
    useState<InventorySearchParams>(initialFromUrl);

  const [pageData, setPageData] = useState<PageResponse<InventoryDTO> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [allParts, setAllParts] = useState<PartDTO[]>([]);
  const [allLocations, setAllLocations] = useState<ServiceLocationDTO[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryDTO | null>(null);
  const [stockForm, setStockForm] = useState<StockFormState>({
    partId: '',
    serviceLocationId: '',
    currentStock: '0',
  });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<InventoryDTO | null>(null);

  const [cartTarget, setCartTarget] = useState<InventoryDTO | null>(null);
  const [cartQty, setCartQty] = useState('1');

  const loadInventory = useCallback(async (params: InventorySearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await inventoryApi.search(params);
      setPageData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLookups = useCallback(async () => {
    try {
      const [parts, locPage] = await Promise.all([
        partsApi.getAll(),
        locationsApi.search({ page: 0, size: 200 }),
      ]);
      setAllParts(parts);
      setAllLocations(locPage.content);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    void loadInventory(appliedFilters);
  }, [appliedFilters, loadInventory]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAppliedFilters({ ...filters, page: 0 });
  };

  const handleResetFilters = () => {
    setSearchParams({});
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
  };

  const openCreateModal = () => {
    if (allParts.length === 0 || allLocations.length === 0) {
      void loadLookups();
    }
    setEditingItem(null);
    setStockForm({
      partId: allParts[0]?.id ? String(allParts[0].id) : '',
      serviceLocationId: allLocations[0]?.id ? String(allLocations[0].id) : '',
      currentStock: '10',
    });
    setModalOpen(true);
  };

  const openEditModal = (item: InventoryDTO) => {
    setEditingItem(item);
    setStockForm({
      partId: item.part?.id ? String(item.part.id) : '',
      serviceLocationId: item.serviceLocation?.id ? String(item.serviceLocation.id) : '',
      currentStock: String(item.currentStock ?? 0),
    });
    setModalOpen(true);
  };

  const handleSaveStock = async (e: FormEvent) => {
    e.preventDefault();
    const partId = Number(stockForm.partId);
    const serviceLocationId = Number(stockForm.serviceLocationId);
    const currentStock = Number(stockForm.currentStock);

    if (!partId || !serviceLocationId || Number.isNaN(currentStock) || currentStock < 0) {
      showToast('Select a part, service location, and valid stock quantity.', 'error');
      return;
    }

    const payload = {
      part: { id: partId },
      serviceLocation: { id: serviceLocationId },
      currentStock,
    };

    setSubmitting(true);
    try {
      if (editingItem?.id != null) {
        await inventoryApi.update(editingItem.id, payload);
        showToast(t('common.saveChanges'));
      } else {
        await inventoryApi.create(payload);
        showToast(t('inventory.createEntry'));
      }
      setModalOpen(false);
      await loadInventory(appliedFilters);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save stock.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setSubmitting(true);
    try {
      await inventoryApi.delete(deleteTarget.id);
      showToast(t('common.delete'));
      setDeleteTarget(null);
      await loadInventory(appliedFilters);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete stock.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCartSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast(t('orders.signInPrompt'), 'error');
      setCartTarget(null);
      navigate('/login');
      return;
    }
    if (!cartTarget?.part?.id || !cartTarget?.serviceLocation?.id) return;
    const qty = Number(cartQty);
    if (!Number.isInteger(qty) || qty <= 0) {
      showToast('Enter a positive integer quantity.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addToCart(cartTarget.part.id, cartTarget.serviceLocation.id, qty);
      showToast(`+ ${qty} × ${cartTarget.part.name}`);
      setCartTarget(null);
      setCartQty('1');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not add to cart.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('inventory.title')}</h1>
        </div>
        {isEmployee && (
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            {t('inventory.addStock')}
          </button>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form className="card filters-card" onSubmit={handleFilterSubmit}>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="inv-code">
              {t('inventory.partCode')}
            </label>
            <input
              id="inv-code"
              className="input"
              placeholder="BRK-100"
              value={filters.partCode ?? ''}
              onChange={(e) => setFilters({ ...filters, partCode: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inv-name">
              {t('inventory.partName')}
            </label>
            <input
              id="inv-name"
              className="input"
              value={filters.partName ?? ''}
              onChange={(e) => setFilters({ ...filters, partName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inv-mfg">
              {t('common.manufacturer')}
            </label>
            <input
              id="inv-mfg"
              className="input"
              value={filters.partManufacturer ?? ''}
              onChange={(e) =>
                setFilters({ ...filters, partManufacturer: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inv-cat">
              {t('common.category')}
            </label>
            <select
              id="inv-cat"
              className="select"
              value={filters.partCategory ?? ''}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  partCategory: e.target.value as PartCategory | '',
                })
              }
            >
              <option value="">{t('parts.allCategories')}</option>
              {PART_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {tCategory(cat)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inv-min-price">
              {t('inventory.minPrice')}
            </label>
            <input
              id="inv-min-price"
              className="input"
              type="number"
              min="0"
              step="0.01"
              value={filters.minPrice ?? ''}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inv-max-price">
              {t('inventory.maxPrice')}
            </label>
            <input
              id="inv-max-price"
              className="input"
              type="number"
              min="0"
              step="0.01"
              value={filters.maxPrice ?? ''}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inv-loc-name">
              {t('inventory.locationName')}
            </label>
            <input
              id="inv-loc-name"
              className="input"
              value={filters.locationName ?? ''}
              onChange={(e) => setFilters({ ...filters, locationName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inv-loc-city">
              {t('inventory.city')}
            </label>
            <input
              id="inv-loc-city"
              className="input"
              value={filters.locationCity ?? ''}
              onChange={(e) => setFilters({ ...filters, locationCity: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inv-loc-addr">
              {t('inventory.address')}
            </label>
            <input
              id="inv-loc-addr"
              className="input"
              value={filters.locationAddress ?? ''}
              onChange={(e) =>
                setFilters({ ...filters, locationAddress: e.target.value })
              }
            />
          </div>
        </div>

        <div className="filters-actions">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={Boolean(filters.inStockOnly)}
              onChange={(e) =>
                setFilters({ ...filters, inStockOnly: e.target.checked })
              }
            />
            {t('inventory.inStockOnly')}
          </label>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetFilters}
            >
              <RotateCcw size={14} />
              {t('common.reset')}
            </button>
            <button type="submit" className="btn btn-primary">
              <Search size={14} />
              {t('inventory.searchBtn')}
            </button>
          </div>
        </div>
      </form>

      <div className="card">
        {loading ? (
          <div className="empty-state">
            <p>{t('inventory.loading')}</p>
          </div>
        ) : !pageData || pageData.content.length === 0 ? (
          <div className="empty-state">
            <Boxes size={28} />
            <h3>{t('inventory.empty')}</h3>
            <p>{t('inventory.emptyHint')}</p>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('common.part')}</th>
                    <th>{t('common.category')}</th>
                    <th>{t('inventory.serviceLocation')}</th>
                    <th>{t('common.price')}</th>
                    <th>{t('common.stock')}</th>
                    <th>{t('common.status')}</th>
                    <th style={{ textAlign: 'right' }}>{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.content.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="part-cell">
                          <img
                            className="part-thumb"
                            src={getPartImageUrl(item.part)}
                            alt={item.part?.name ?? 'Part'}
                            loading="lazy"
                          />
                          <div>
                            <div style={{ fontWeight: 600 }}>{item.part?.name ?? '—'}</div>
                            <div className="mono" style={{ color: 'var(--text-muted)' }}>
                              {item.part?.code ?? '—'}
                              {item.part?.manufacturer ? ` · ${item.part.manufacturer}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-blue">
                          {tCategory(item.part?.category)}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>
                          {item.serviceLocation?.locationName ?? '—'}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {[item.serviceLocation?.address, item.serviceLocation?.city]
                            .filter(Boolean)
                            .join(', ')}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        {formatCurrency(item.part?.price)}
                      </td>
                      <td>
                        <strong>{item.currentStock}</strong>
                      </td>
                      <td>
                        <StatusBadge status={item.stockStatus} />
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-ghost"
                            title={t('parts.addToCart')}
                            disabled={
                              item.currentStock <= 0 ||
                              item.stockStatus === 'DISCONTINUED'
                            }
                            onClick={() => {
                              setCartTarget(item);
                              setCartQty('1');
                            }}
                          >
                            <ShoppingCart size={15} />
                          </button>
                          {isEmployee && (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost"
                                title={t('inventory.editStock')}
                                onClick={() => openEditModal(item)}
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost danger"
                                title={t('inventory.deleteTitle')}
                                onClick={() => setDeleteTarget(item)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pageData.number}
              totalPages={pageData.totalPages}
              totalElements={pageData.totalElements}
              size={pageData.size}
              onPageChange={(nextPage) =>
                setAppliedFilters((prev) => ({ ...prev, page: nextPage }))
              }
            />
          </>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editingItem ? t('inventory.editStock') : t('inventory.addStock')}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              form="stock-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? t('common.saving')
                : editingItem
                  ? t('common.saveChanges')
                  : t('inventory.createEntry')}
            </button>
          </>
        }
      >
        <form
          id="stock-form"
          onSubmit={handleSaveStock}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="form-group">
            <label className="form-label" htmlFor="stock-part">
              {t('common.part')} *
            </label>
            <select
              id="stock-part"
              className="select"
              required
              value={stockForm.partId}
              onChange={(e) => setStockForm({ ...stockForm, partId: e.target.value })}
            >
              <option value="">{t('inventory.selectPart')}</option>
              {allParts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name} ({formatCurrency(p.price)})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="stock-location">
              {t('inventory.serviceLocation')} *
            </label>
            <select
              id="stock-location"
              className="select"
              required
              value={stockForm.serviceLocationId}
              onChange={(e) =>
                setStockForm({ ...stockForm, serviceLocationId: e.target.value })
              }
            >
              <option value="">{t('inventory.selectLocation')}</option>
              {allLocations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.locationName} ({loc.city})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="stock-qty">
              {t('inventory.currentStock')}
            </label>
            <input
              id="stock-qty"
              className="input"
              type="number"
              min="0"
              required
              value={stockForm.currentStock}
              onChange={(e) =>
                setStockForm({ ...stockForm, currentStock: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title={t('inventory.deleteTitle')}
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDeleteTarget(null)}
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={submitting}
              onClick={() => void handleConfirmDelete()}
            >
              {submitting ? t('common.deleting') : t('common.delete')}
            </button>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.5 }}>
          {t('inventory.deleteConfirm', {
            part: deleteTarget?.part?.name ?? '',
            location: deleteTarget?.serviceLocation?.locationName ?? '',
          })}
        </p>
      </Modal>

      <Modal
        open={Boolean(cartTarget)}
        title={t('parts.addToCart')}
        onClose={() => setCartTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCartTarget(null)}
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              form="add-cart-form"
              className="btn btn-buy"
              disabled={submitting}
            >
              {submitting ? t('parts.adding') : t('parts.addToCart')}
            </button>
          </>
        }
      >
        <form
          id="add-cart-form"
          onSubmit={handleAddToCartSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div>
            <div style={{ fontWeight: 600 }}>{cartTarget?.part?.name}</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              {cartTarget?.serviceLocation?.locationName} · {t('inventory.available')}:{' '}
              <strong>{cartTarget?.currentStock}</strong> · {t('inventory.unitPrice')}:{' '}
              <strong>{formatCurrency(cartTarget?.part?.price)}</strong>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cart-qty">
              {t('common.quantity')}
            </label>
            <input
              id="cart-qty"
              className="input"
              type="number"
              min="1"
              max={cartTarget?.currentStock ?? 999}
              required
              value={cartQty}
              onChange={(e) => setCartQty(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
