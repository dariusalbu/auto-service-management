import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wrench,
  MapPin,
  Boxes,
  ShoppingCart,
  AlertTriangle,
  ArrowRight,
  Store,
  Sparkles,
} from 'lucide-react';
import { inventoryApi, locationsApi, partsApi } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import {
  type InventoryDTO,
  type PartDTO,
} from '../types/api';
import { getPartImageUrl, splitPrice } from '../utils/partMedia';

interface DashboardData {
  parts: PartDTO[];
  totalLocations: number;
  inventoryRows: InventoryDTO[];
  totalInventoryRows: number;
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      partsApi.getAll(),
      locationsApi.search({ page: 0, size: 1 }),
      inventoryApi.search({ page: 0, size: 200 }),
    ])
      .then(([parts, locationsPage, inventoryPage]) => {
        if (!active) return;
        setData({
          parts,
          totalLocations: locationsPage.totalElements,
          inventoryRows: inventoryPage.content,
          totalInventoryRows: inventoryPage.totalElements,
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Could not reach the Spring Boot backend on http://localhost:8080.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const featuredParts = data?.parts.slice(0, 8) ?? [];

  const getStockForPart = (partId?: number) => {
    if (!partId || !data) return 0;
    return data.inventoryRows
      .filter((r) => r.part?.id === partId)
      .reduce((sum, r) => sum + (r.currentStock ?? 0), 0);
  };

  return (
    <div>
      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Backend connection error:</strong> {error}. Make sure the Spring Boot
            backend is running on <code>http://localhost:8080</code> with PostgreSQL active.
          </div>
        </div>
      )}

      {/* Compact Modern Hero Banner */}
      <section className="hero-banner">
        <div>
          <span className="hero-eyebrow">
            <Sparkles size={13} />
            Live Auto Parts Marketplace &amp; Stock Console
          </span>
          <h1 className="hero-title">
            Quality Auto Parts,
            <br />
            Ready at Every Branch
          </h1>
          <p className="hero-subtitle">
            Browse OEM and aftermarket parts with live multi-branch stock availability,
            instant price filtering, and fast workshop ordering.
          </p>
          <div className="hero-cta-row">
            <Link to="/parts" className="btn btn-buy">
              <Store size={16} />
              Browse Parts Shop
            </Link>
            <Link to="/inventory" className="btn btn-outline-primary">
              <Boxes size={16} />
              Manage Inventory
            </Link>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src="/hero-illustration.jpg"
            alt="Auto Service Management"
            className="hero-image"
          />
        </div>
      </section>

      {/* Quick Workspace Strip */}
      <section className="topics-grid">
        <Link to="/parts" className="topic-card">
          <div className="topic-icon amber">
            <Store size={21} />
          </div>
          <div>
            <h3 className="topic-title">Buy Auto Parts</h3>
            <p className="topic-desc">Shop by photo, category, and brand.</p>
            <div className="topic-stat">
              {loading ? 'Loading...' : `${data?.parts.length ?? 0} parts available`}
              <ArrowRight size={13} />
            </div>
          </div>
        </Link>

        <Link to="/inventory" className="topic-card">
          <div className="topic-icon">
            <Boxes size={21} />
          </div>
          <div>
            <h3 className="topic-title">Live Inventory</h3>
            <p className="topic-desc">Track stock across all warehouses.</p>
            <div className="topic-stat">
              {loading
                ? 'Loading...'
                : `${data?.totalInventoryRows ?? 0} stock records`}
              <ArrowRight size={13} />
            </div>
          </div>
        </Link>

        <Link to="/locations" className="topic-card">
          <div className="topic-icon">
            <MapPin size={21} />
          </div>
          <div>
            <h3 className="topic-title">Service Branches</h3>
            <p className="topic-desc">Cluj, București, Iași, Timișoara &amp; more.</p>
            <div className="topic-stat">
              {loading ? 'Loading...' : `${data?.totalLocations ?? 0} locations`}
              <ArrowRight size={13} />
            </div>
          </div>
        </Link>

        <Link to="/orders" className="topic-card">
          <div className="topic-icon amber">
            <ShoppingCart size={21} />
          </div>
          <div>
            <h3 className="topic-title">Cart &amp; Orders</h3>
            <p className="topic-desc">Checkout items and view orders.</p>
            <div className="topic-stat">
              View cart &amp; history
              <ArrowRight size={13} />
            </div>
          </div>
        </Link>
      </section>

      {/* Featured Auto Parts Showcase (eMAG / Amazon Style) */}
      <section>
        <div className="section-header">
          <h2 className="section-title">Featured Auto Parts</h2>
          <Link to="/parts" className="btn btn-outline-primary btn-sm">
            View all {data?.parts.length ?? ''} parts
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="card empty-state">
            <p>Loading featured parts...</p>
          </div>
        ) : featuredParts.length === 0 ? (
          <div className="card empty-state">
            <Wrench size={26} />
            <h3>No parts in catalog yet</h3>
          </div>
        ) : (
          <div className="product-grid-4">
            {featuredParts.map((part) => {
              const totalStock = getStockForPart(part.id);
              const { whole, decimals } = splitPrice(part.price);
              const status =
                part.active === false
                  ? 'DISCONTINUED'
                  : totalStock > 5
                    ? 'IN_STOCK'
                    : totalStock > 0
                      ? 'LOW_STOCK'
                      : 'OUT_OF_STOCK';

              return (
                <article key={part.id} className="product-card">
                  <Link to={`/parts?q=${encodeURIComponent(part.code)}`} className="product-media">
                    <div className="product-badges">
                      <StatusBadge status={status} />
                    </div>
                    <img
                      src={getPartImageUrl(part)}
                      alt={part.name}
                      loading="lazy"
                    />
                  </Link>

                  <div className="product-body">
                    <div className="product-meta-row">
                      <span className="product-brand">
                        {part.manufacturer || 'OEM'}
                      </span>
                      <span className="mono">{part.code}</span>
                    </div>

                    <Link
                      to={`/parts?q=${encodeURIComponent(part.code)}`}
                      className="product-title"
                    >
                      {part.name}
                    </Link>

                    <div className="product-availability">
                      {totalStock > 0 ? `${totalStock} pcs in stock` : 'Out of stock'}
                    </div>

                    <div className="product-price-block">
                      <span className="price-whole">{whole}</span>
                      {decimals && <span className="price-decimals">.{decimals}</span>}
                      <span className="price-currency">RON</span>
                    </div>

                    <div className="product-buy-row">
                      <Link
                        to={`/parts?q=${encodeURIComponent(part.code)}`}
                        className="btn btn-buy btn-block btn-sm"
                      >
                        <ShoppingCart size={14} />
                        View &amp; Buy
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
