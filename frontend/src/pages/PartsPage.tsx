import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import { useCart } from '../context/CartContext';
import {
  PART_CATEGORIES,
  formatCategory,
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
  const { showToast } = useToast();
  const { addToCart } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const [parts, setParts] = useState<PartDTO[]>([]);
  const [inventoryRows, setInventoryRows] = useState<InventoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & view state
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

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<PartDTO | null>(null);
  const [form, setForm] = useState<PartFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<PartDTO | null>(null);

  // Product detail / buy modal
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
        formatCategory(part.category).toLowerCase().includes(q)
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
      showToast(`Added ${qty} × ${selectedProduct.part.name} to cart.`);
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
        showToast('Part updated successfully.');
      } else {
        await partsApi.create(payload);
        showToast('Part created successfully.');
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
      showToast(`Part "${deleteTarget.name}" deactivated.`);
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
          <h1 className="page-title">Auto Parts Shop</h1>
          <p className="page-subtitle">
            Browse photos, compare live branch stock, and add auto parts directly to your
            cart.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void loadCatalog()}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            Add Part
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="shop-layout">
        {/* Left Filter Sidebar (eMAG / Amazon style) */}
        <aside className="shop-sidebar">
          <div>
            <h3 className="sidebar-section-title">Search</h3>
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
                placeholder="Name, code, brand..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div>
            <h3 className="sidebar-section-title">Availability</h3>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              In stock only
            </label>
          </div>

          <div>
            <h3 className="sidebar-section-title">Categories</h3>
            <div className="category-list">
              <button
                type="button"
                className={`category-pill-btn${categoryFilter === '' ? ' active' : ''}`}
                onClick={() => setCategoryFilter('')}
              >
                <span>All Categories</span>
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
                    <span>{formatCategory(cat)}</span>
                    <span>{categoryCounts.get(cat) ?? 0}</span>
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <h3 className="sidebar-section-title">Manufacturer</h3>
            <select
              className="select"
              value={manufacturerFilter}
              onChange={(e) => setManufacturerFilter(e.target.value)}
            >
              <option value="">All Brands</option>
              {manufacturers.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <h3 className="sidebar-section-title">Price Range (RON)</h3>
            <div className="form-row-2">
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Max"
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
            Reset All Filters
          </button>
        </aside>

        {/* Right Product Showcase */}
        <div>
          <div className="shop-toolbar">
            <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Showing <strong>{filteredParts.length}</strong> of{' '}
              <strong>{parts.length}</strong> auto parts
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <select
                className="select"
                style={{ width: 185, height: 35 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>

              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    viewMode === 'grid' ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setViewMode('grid')}
                  title="Grid view"
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    viewMode === 'table' ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => setViewMode('table')}
                  title="Table view"
                >
                  <List size={14} />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="card empty-state">
              <p>Loading auto parts catalog...</p>
            </div>
          ) : filteredParts.length === 0 ? (
            <div className="card empty-state">
              <Wrench size={28} />
              <h3>No parts match your filters</h3>
              <p>Try clearing some filters or add a new part to the catalog.</p>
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

                      <div
                        className="product-card-actions-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="icon-chip"
                          title="Edit part"
                          onClick={() => openEditModal(part)}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-chip danger"
                          title="Deactivate part"
                          onClick={() => setDeleteTarget(part)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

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
                            {totalStock} pcs in {inStockBranches}{' '}
                            {inStockBranches === 1 ? 'location' : 'locations'}
                          </span>
                        ) : (
                          <span>Currently out of stock</span>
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
                          {totalStock > 0 ? 'Add to Cart' : 'Out of Stock'}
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
                      <th>Part</th>
                      <th>Code</th>
                      <th>Manufacturer</th>
                      <th>Category</th>
                      <th>Stock</th>
                      <th>Price</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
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
                              {formatCategory(part.category)}
                            </span>
                          </td>
                          <td>
                            <strong>{totalStock}</strong> pcs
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
                                Buy
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={() => openEditModal(part)}
                                title="Edit part"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost danger"
                                onClick={() => setDeleteTarget(part)}
                                title="Deactivate part"
                              >
                                <Trash2 size={15} />
                              </button>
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

      {/* Product Detail & Branch Buy Modal */}
      <Modal
        open={Boolean(selectedProduct)}
        title={selectedProduct?.part.name ?? 'Part Details'}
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
                  {formatCategory(selectedProduct.part.category)}
                </span>
                <StatusBadge status={selectedProduct.status} />
                <span className="mono" style={{ color: 'var(--text-muted)' }}>
                  SKU: {selectedProduct.part.code}
                </span>
              </div>

              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                Manufacturer: <strong>{selectedProduct.part.manufacturer || 'OEM'}</strong>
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
                  Select Service Location ({selectedProduct.stockRows.length} available)
                </div>

                {selectedProduct.stockRows.length === 0 ? (
                  <div className="alert alert-warning" style={{ marginBottom: 0 }}>
                    No inventory entries exist for this part yet. Add stock in the
                    Inventory tab first.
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
                              {row.currentStock} pcs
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
                    Quantity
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
                  {submitting ? 'Adding...' : 'Add to Cart'}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Create / Edit Part Modal */}
      <Modal
        open={modalOpen}
        title={editingPart ? 'Edit Part' : 'Add New Part'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="part-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : editingPart ? 'Save Changes' : 'Create Part'}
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
                Part Code *
              </label>
              <input
                id="part-code"
                className="input"
                required
                placeholder="e.g. BRK-2045"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="part-price">
                Price (RON) *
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
              Part Name *
            </label>
            <input
              id="part-name"
              className="input"
              required
              placeholder="e.g. Ceramic Front Brake Pads"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="part-manufacturer">
                Manufacturer *
              </label>
              <input
                id="part-manufacturer"
                className="input"
                required
                placeholder="e.g. Bosch, Brembo"
                value={form.manufacturer}
                onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="part-category">
                Category *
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
                    {formatCategory(cat)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Deactivate Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        title="Deactivate Part"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={submitting}
              onClick={() => void handleConfirmDelete()}
            >
              {submitting ? 'Deactivating...' : 'Deactivate'}
            </button>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.5 }}>
          Are you sure you want to deactivate <strong>{deleteTarget?.name}</strong> (
          <span className="mono">{deleteTarget?.code}</span>)? Associated inventory will
          be marked as Discontinued.
        </p>
      </Modal>
    </div>
  );
}
