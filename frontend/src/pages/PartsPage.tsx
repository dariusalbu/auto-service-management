import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Wrench,
  RefreshCw,
  ShoppingCart,
  LayoutGrid,
  List,
  MapPin,
  RotateCcw,
  Check,
} from 'lucide-react';
import { inventoryApi, partsApi } from '../api/client';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import {
  PART_CATEGORIES,
  formatCurrency,
  type InventoryDTO,
  type PartCategory,
  type PartDTO,
  type StockStatus,
} from '../types/api';
import { getPartImageUrl, splitPrice } from '../utils/partMedia';

interface PartFormState {
  code: string;
  name: string;
  manufacturer: string;
  category: PartCategory;
  price: string;
}

const EMPTY_FORM: PartFormState = {
  code: '',
  name: '',
  manufacturer: '',
  category: 'ENGINE',
  price: '',
};

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'name_asc';

interface EnrichedPart {
  part: PartDTO;
  stockRows: InventoryDTO[];
  totalStock: number;
  status: StockStatus;
}

export function PartsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();
  const { t, tCategory } = useI18n();
  const { showToast } = useToast();
  const { addToCart } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const [parts, setParts] = useState<PartDTO[]>([]);
  const [inventoryRows, setInventoryRows] = useState<InventoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [categoryFilter, setCategoryFilter] = useState<PartCategory | ''>(
    (searchParams.get('category') as PartCategory | '') ?? ''
  );
  const [manufacturerFilter, setManufacturerFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<PartDTO | null>(null);
  const [form, setForm] = useState<PartFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PartDTO | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<EnrichedPart | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);
  const [buyQty, setBuyQty] = useState('1');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQuery(q);
    const cat = searchParams.get('category');
    if (cat !== null) setCategoryFilter(cat as PartCategory | '');
  }, [searchParams]);

  const loadCatalog = async () => {
    setLoading(true);
    setError(null);
    try {
      const [partsData, invPage] = await Promise.all([
        partsApi.getAll(),
        inventoryApi.search({ page: 0, size: 200 }),
      ]);
      setParts(partsData);
      setInventoryRows(invPage.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load parts catalog.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCatalog();
  }, []);

  const enrichedParts = useMemo<EnrichedPart[]>(() => {
    const stockByPartId = new Map<number, InventoryDTO[]>();
    for (const row of inventoryRows) {
      const pid = row.part?.id;
      if (pid != null) {
        const list = stockByPartId.get(pid) ?? [];
        list.push(row);
        stockByPartId.set(pid, list);
      }
    }

    return parts.map((part) => {
      const rows = part.id != null ? (stockByPartId.get(part.id) ?? []) : [];
      const totalStock = rows.reduce((sum, r) => sum + (r.currentStock ?? 0), 0);

      let status: StockStatus = 'OUT_OF_STOCK';
      if (part.active === false) {
        status = 'DISCONTINUED';
      } else if (totalStock > 5) {
        status = 'IN_STOCK';
      } else if (totalStock > 0) {
        status = 'LOW_STOCK';
      }

      return { part, stockRows: rows, totalStock, status };
    });
  }, [parts, inventoryRows]);

  const manufacturers = useMemo(() => {
    const set = new Set<string>();
    for (const p of parts) {
      if (p.manufacturer?.trim()) set.add(p.manufacturer.trim());
    }
    return Array.from(set).sort();
  }, [parts]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<PartCategory, number>();
    for (const p of parts) {
      if (p.category) {
        counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
      }
    }
    return counts;
  }, [parts]);

  const filteredParts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minPrice !== '' ? Number(minPrice) : null;
    const max = maxPrice !== '' ? Number(maxPrice) : null;

    const filtered = enrichedParts.filter(({ part, totalStock, status }) => {
      if (categoryFilter && part.category !== categoryFilter) return false;
      if (manufacturerFilter && part.manufacturer !== manufacturerFilter) return false;
      if (inStockOnly && (totalStock <= 0 || status === 'DISCONTINUED')) return false;
      if (min != null && !Number.isNaN(min) && (part.price ?? 0) < min) return false;
      if (max != null && !Number.isNaN(max) && (part.price ?? 0) > max) return false;
      if (!q) return true;
      return (
        part.code?.toLowerCase().includes(q) ||
        part.name?.toLowerCase().includes(q) ||
        part.manufacturer?.toLowerCase().includes(q) ||
        tCategory(part.category).toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => (a.part.price ?? 0) - (b.part.price ?? 0));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => (b.part.price ?? 0) - (a.part.price ?? 0));
    } else if (sortBy === 'name_asc') {
      sorted.sort((a, b) => (a.part.name ?? '').localeCompare(b.part.name ?? ''));
    }
    return sorted;
  }, [
    enrichedParts,
    query,
    categoryFilter,
    manufacturerFilter,
    minPrice,
    maxPrice,
    inStockOnly,
    sortBy,
    tCategory,
  ]);

  const handleResetFilters = () => {
    setQuery('');
    setCategoryFilter('');
    setManufacturerFilter('');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSortBy('featured');
    setSearchParams({});
  };

  const openProductModal = (item: EnrichedPart) => {
    setSelectedProduct(item);
    const inStockBranch =
      item.stockRows.find((r) => r.currentStock > 0) ?? item.stockRows[0];
    setSelectedLocationId(inStockBranch?.serviceLocation?.id ?? null);
    setBuyQty('1');
  };

  const handleBuySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast(t('orders.signInPrompt'), 'error');
      setSelectedProduct(null);
      navigate('/login');
      return;
    }
    if (!selectedProduct?.part.id || !selectedLocationId) {
      showToast('Please select a service location with available stock.', 'error');
      return;
    }
    const qty = Number(buyQty);
    if (!Number.isInteger(qty) || qty <= 0) {
      showToast('Enter a valid quantity.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await addToCart(selectedProduct.part.id, selectedLocationId, qty);
      showToast(`+ ${qty} × ${selectedProduct.part.name}`);
      setSelectedProduct(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not add item to cart.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openCreateModal = () => {
    setEditingPart(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (part: PartDTO) => {
    setEditingPart(part);
    setForm({
      code: part.code ?? '',
      name: part.name ?? '',
      manufacturer: part.manufacturer ?? '',
      category: part.category ?? 'ENGINE',
      price: part.price != null ? String(part.price) : '',
    });
    setModalOpen(true);
  };

  const handleSubmitPart = async (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(form.price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      showToast('Please enter a valid price.', 'error');
      return;
    }

    const payload: PartDTO = {
      code: form.code.trim(),
      name: form.name.trim(),
      manufacturer: form.manufacturer.trim(),
      category: form.category,
      price: numericPrice,
    };

    setSubmitting(true);
    try {
      if (editingPart?.id != null) {
        await partsApi.update(editingPart.id, payload);
        showToast(t('common.saveChanges'));
      } else {
        await partsApi.create(payload);
        showToast(t('parts.createPart'));
      }
      setModalOpen(false);
      await loadCatalog();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save part.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setSubmitting(true);
    try {
      await partsApi.delete(deleteTarget.id);
      showToast(`${deleteTarget.name} — OK`);
      setDeleteTarget(null);
      await loadCatalog();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete part.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedBranchRow = selectedProduct?.stockRows.find(
    (r) => r.serviceLocation?.id === selectedLocationId
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('parts.title')}</h1>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void loadCatalog()}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {t('common.refresh')}
          </button>
          {isAdmin && (
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} />
              {t('parts.addPart')}
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="shop-layout">
        <aside className="shop-sidebar">
          <div>
            <h3 className="sidebar-section-title">{t('parts.search')}</h3>
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                className="input"
                style={{ paddingLeft: 32 }}
                placeholder={t('parts.searchPlaceholder')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div>
            <h3 className="sidebar-section-title">{t('parts.availability')}</h3>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              {t('parts.inStockOnly')}
            </label>
          </div>

          <div>
            <h3 className="sidebar-section-title">{t('parts.categories')}</h3>
            <div className="category-list">
              <button
                type="button"
                className={`category-pill-btn${categoryFilter === '' ? ' active' : ''}`}
                onClick={() => setCategoryFilter('')}
              >
                <span>{t('parts.allCategories')}</span>
                <span>{parts.length}</span>
              </button>
              {PART_CATEGORIES.filter((cat) => (categoryCounts.get(cat) ?? 0) > 0).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`category-pill-btn${
                      categoryFilter === cat ? ' active' : ''
                    }`}
                    onClick={() => setCategoryFilter(cat)}
                  >
                    <span>{tCategory(cat)}</span>
                    <span>{categoryCounts.get(cat) ?? 0}</span>
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <h3 className="sidebar-section-title">{t('common.manufacturer')}</h3>
            <select
              className="select"
              value={manufacturerFilter}
              onChange={(e) => setManufacturerFilter(e.target.value)}
            >
              <option value="">{t('parts.allBrands')}</option>
              {manufacturers.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <h3 className="sidebar-section-title">{t('parts.priceRange')}</h3>
            <div className="form-row-2">
              <input
                className="input"
                type="number"
                min="0"
                placeholder={t('parts.min')}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
              <input
                className="input"
                type="number"
                min="0"
                placeholder={t('parts.max')}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={handleResetFilters}
          >
            <RotateCcw size={14} />
            {t('parts.resetFilters')}
          </button>
        </aside>

        <div>
          <div className="shop-toolbar">
            <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
              {t('parts.showingCount', {
                shown: filteredParts.length,
                total: parts.length,
              })}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <select
                className="select"
                style={{ width: 195, height: 35 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
              >
                <option value="featured">{t('parts.sortFeatured')}</option>
                <option value="price_asc">{t('parts.sortPriceAsc')}</option>
                <option value="price_desc">{t('parts.sortPriceDesc')}</option>
                <option value="name_asc">{t('parts.sortNameAsc')}</option>
              </select>

              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    viewMode === 'grid' ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setViewMode('grid')}
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    viewMode === 'table' ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setViewMode('table')}
                >
                  <List size={14} />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="card empty-state">
              <p>{t('parts.loading')}</p>
            </div>
          ) : filteredParts.length === 0 ? (
            <div className="card empty-state">
              <Wrench size={28} />
              <h3>{t('parts.noMatch')}</h3>
              <p>{t('parts.noMatchHint')}</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="product-grid">
              {filteredParts.map((item) => {
                const { part, stockRows, totalStock, status } = item;
                const { whole, decimals } = splitPrice(part.price);
                const inStockBranches = stockRows.filter((r) => r.currentStock > 0).length;

                return (
                  <article key={part.id} className="product-card">
                    <div
                      className="product-media"
                      onClick={() => openProductModal(item)}
                    >
                      <div className="product-badges">
                        <StatusBadge status={status} />
                      </div>

                      {isAdmin && (
                        <div
                          className="product-card-actions-top"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="icon-chip"
                            title={t('parts.editPart')}
                            onClick={() => openEditModal(part)}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-chip danger"
                            title={t('parts.deactivateTitle')}
                            onClick={() => setDeleteTarget(part)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}

                      <img
                        src={getPartImageUrl(part)}
                        alt={part.name}
                        loading="lazy"
                      />
                    </div>

                    <div className="product-body">
                      <div className="product-meta-row">
                        <span className="product-brand">
                          {part.manufacturer || 'OEM'}
                        </span>
                        <span className="mono">{part.code}</span>
                      </div>

                      <h3
                        className="product-title"
                        onClick={() => openProductModal(item)}
                      >
                        {part.name}
                      </h3>

                      <div className="product-availability">
                        <MapPin size={12} />
                        {inStockBranches > 0 ? (
                          <span>
                            {t('parts.inLocations', {
                              stock: totalStock,
                              count: inStockBranches,
                              unit:
                                inStockBranches === 1
                                  ? t('parts.locationSingular')
                                  : t('parts.locationPlural'),
                            })}
                          </span>
                        ) : (
                          <span>{t('parts.currentlyOut')}</span>
                        )}
                      </div>

                      <div className="product-price-block">
                        <span className="price-whole">{whole}</span>
                        {decimals && <span className="price-decimals">.{decimals}</span>}
                        <span className="price-currency">RON</span>
                      </div>

                      <div className="product-buy-row">
                        <button
                          type="button"
                          className="btn btn-buy btn-block"
                          disabled={totalStock <= 0 || status === 'DISCONTINUED'}
                          onClick={() => openProductModal(item)}
                        >
                          <ShoppingCart size={15} />
                          {totalStock > 0
                            ? t('parts.addToCart')
                            : t('status.outOfStock')}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="card">
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t('common.part')}</th>
                      <th>{t('common.code')}</th>
                      <th>{t('common.manufacturer')}</th>
                      <th>{t('common.category')}</th>
                      <th>{t('common.stock')}</th>
                      <th>{t('common.price')}</th>
                      <th style={{ textAlign: 'right' }}>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredParts.map((item) => {
                      const { part, totalStock, status } = item;
                      return (
                        <tr key={part.id}>
                          <td>
                            <div className="part-cell">
                              <img
                                className="part-thumb"
                                src={getPartImageUrl(part)}
                                alt={part.name}
                              />
                              <div>
                                <div style={{ fontWeight: 600 }}>{part.name}</div>
                                <StatusBadge status={status} />
                              </div>
                            </div>
                          </td>
                          <td className="mono">{part.code}</td>
                          <td>{part.manufacturer || '—'}</td>
                          <td>
                            <span className="badge badge-blue">
                              {tCategory(part.category)}
                            </span>
                          </td>
                          <td>
                            <strong>{totalStock}</strong> {t('common.pcs')}
                          </td>
                          <td style={{ fontWeight: 700 }}>
                            {formatCurrency(part.price)}
                          </td>
                          <td>
                            <div className="actions-cell">
                              <button
                                type="button"
                                className="btn btn-buy btn-sm"
                                disabled={totalStock <= 0 || status === 'DISCONTINUED'}
                                onClick={() => openProductModal(item)}
                              >
                                <ShoppingCart size={13} />
                                {t('parts.buy')}
                              </button>
                              {isAdmin && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => openEditModal(part)}
                                    title={t('parts.editPart')}
                                  >
                                    <Pencil size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost danger"
                                    onClick={() => setDeleteTarget(part)}
                                    title={t('parts.deactivateTitle')}
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(selectedProduct)}
        title={selectedProduct?.part.name ?? ''}
        onClose={() => setSelectedProduct(null)}
        wide
      >
        {selectedProduct && (
          <form onSubmit={handleBuySubmit} className="detail-modal-grid">
            <div className="detail-photo-box">
              <img
                src={getPartImageUrl(selectedProduct.part)}
                alt={selectedProduct.part.name}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-blue">
                  {tCategory(selectedProduct.part.category)}
                </span>
                <StatusBadge status={selectedProduct.status} />
                <span className="mono" style={{ color: 'var(--text-muted)' }}>
                  SKU: {selectedProduct.part.code}
                </span>
              </div>

              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                {t('common.manufacturer')}:{' '}
                <strong>{selectedProduct.part.manufacturer || 'OEM'}</strong>
              </div>

              <div className="product-price-block" style={{ paddingTop: 2, marginTop: 0 }}>
                <span className="price-whole" style={{ fontSize: 28 }}>
                  {splitPrice(selectedProduct.part.price).whole}
                </span>
                <span className="price-decimals">
                  .{splitPrice(selectedProduct.part.price).decimals}
                </span>
                <span className="price-currency">RON</span>
              </div>

              <div>
                <div className="form-label" style={{ marginBottom: 8 }}>
                  {t('parts.selectLocation', { count: selectedProduct.stockRows.length })}
                </div>

                {selectedProduct.stockRows.length === 0 ? (
                  <div className="alert alert-warning" style={{ marginBottom: 0 }}>
                    {t('parts.noInventoryForPart')}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {selectedProduct.stockRows.map((row) => {
                      const locId = row.serviceLocation?.id ?? null;
                      const isSelected = locId === selectedLocationId;
                      return (
                        <button
                          key={row.id}
                          type="button"
                          className={`branch-option${isSelected ? ' selected' : ''}`}
                          disabled={row.currentStock <= 0}
                          onClick={() => setSelectedLocationId(locId)}
                        >
                          <div style={{ textAlign: 'left' }}>
                            <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                              {row.serviceLocation?.locationName}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {row.serviceLocation?.city} · {row.serviceLocation?.address}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              className={`badge ${
                                row.currentStock > 5
                                  ? 'badge-success'
                                  : row.currentStock > 0
                                    ? 'badge-warning'
                                    : 'badge-danger'
                              }`}
                            >
                              {row.currentStock} {t('common.pcs')}
                            </span>
                            {isSelected && <Check size={16} color="var(--primary)" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="form-row-2" style={{ alignItems: 'end', marginTop: 6 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="detail-qty">
                    {t('common.quantity')}
                  </label>
                  <input
                    id="detail-qty"
                    className="input"
                    type="number"
                    min="1"
                    max={selectedBranchRow?.currentStock ?? 1}
                    value={buyQty}
                    onChange={(e) => setBuyQty(e.target.value)}
                    disabled={!selectedBranchRow || selectedBranchRow.currentStock <= 0}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-buy"
                  style={{ height: 39 }}
                  disabled={
                    submitting ||
                    !selectedBranchRow ||
                    selectedBranchRow.currentStock <= 0
                  }
                >
                  <ShoppingCart size={16} />
                  {submitting ? t('parts.adding') : t('parts.addToCart')}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        title={editingPart ? t('parts.editPart') : t('parts.addNewPart')}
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
              form="part-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? t('common.saving')
                : editingPart
                  ? t('common.saveChanges')
                  : t('parts.createPart')}
            </button>
          </>
        }
      >
        <form
          id="part-form"
          onSubmit={handleSubmitPart}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="part-code">
                {t('parts.partCode')}
              </label>
              <input
                id="part-code"
                className="input"
                required
                placeholder="BRK-2045"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="part-price">
                {t('parts.priceRon')}
              </label>
              <input
                id="part-price"
                className="input"
                type="number"
                step="0.01"
                min="0"
                required
                placeholder="0.00"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="part-name">
              {t('parts.partName')}
            </label>
            <input
              id="part-name"
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="part-manufacturer">
                {t('parts.manufacturerReq')}
              </label>
              <input
                id="part-manufacturer"
                className="input"
                required
                value={form.manufacturer}
                onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="part-category">
                {t('parts.categoryReq')}
              </label>
              <select
                id="part-category"
                className="select"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as PartCategory })
                }
              >
                {PART_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {tCategory(cat)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title={t('parts.deactivateTitle')}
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
              {submitting ? t('parts.deactivating') : t('parts.deactivateBtn')}
            </button>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.5 }}>
          {t('parts.deactivateConfirm', {
            name: deleteTarget?.name ?? '',
            code: deleteTarget?.code ?? '',
          })}
        </p>
      </Modal>
    </div>
  );
}
