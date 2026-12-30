import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wrench,
  Boxes,
  ShoppingCart,
  AlertTriangle,
  ArrowRight,
  Store,
  MapPin,
} from 'lucide-react';
import { inventoryApi, locationsApi, partsApi } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import type { TranslationKey } from '../i18n/translations';
import {
  type InventoryDTO,
  type PartCategory,
  type PartDTO,
} from '../types/api';
import { getPartImageUrl, splitPrice } from '../utils/partMedia';

interface DashboardData {
  parts: PartDTO[];
  inventoryRows: InventoryDTO[];
  totalLocations: number;
}

interface CategoryTile {
  labelKey: TranslationKey;
  category: PartCategory;
  matchCategories: PartCategory[];
  image: string;
}

const CATEGORY_TILES: CategoryTile[] = [
  {
    labelKey: 'home.catBrakes',
    category: 'BRAKES',
    matchCategories: ['BRAKES', 'WHEELS_TIRES'],
    image: '/parts/brakes.jpg',
  },
  {
    labelKey: 'home.catFilters',
    category: 'FILTERS',
    matchCategories: ['FILTERS', 'ENGINE_OILS_FLUIDS', 'FUEL_SYSTEM', 'WIPERS_WASHERS'],
    image: '/parts/filters.jpg',
  },
  {
    labelKey: 'home.catElectrical',
    category: 'BATTERIES',
    matchCategories: [
      'BATTERIES',
      'ELECTRICITY',
      'IGNITION',
      'LIGHTING',
      'HEATING_AIR_CONDITIONING',
    ],
    image: '/parts/electrical.jpg',
  },
  {
    labelKey: 'home.catEngine',
    category: 'ENGINE',
    matchCategories: [
      'ENGINE',
      'ENGINE_COOLING',
      'EXHAUST',
      'TRANSMISSION',
      'DRIVETRAIN',
      'SUSPENSION',
      'STEERING',
      'BODY',
      'INTERIOR',
      'ACCESSORIES',
      'UNIVERSAL',
    ],
    image: '/parts/engine.jpg',
  },
];

export function DashboardPage() {
  const { isEmployee } = useAuth();
  const { t } = useI18n();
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

  const totalUnitsInStock = useMemo(() => {
    if (!data) return 0;
    return data.inventoryRows.reduce((sum, r) => sum + (r.currentStock ?? 0), 0);
  }, [data]);

  const popularBrands = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    for (const part of data.parts) {
      const mfg = part.manufacturer?.trim();
      if (mfg) counts.set(mfg, (counts.get(mfg) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10);
  }, [data]);

  const getStockForPart = (partId?: number) => {
    if (!partId || !data) return 0;
    return data.inventoryRows
      .filter((r) => r.part?.id === partId)
      .reduce((sum, r) => sum + (r.currentStock ?? 0), 0);
  };

  const getCountForTile = (tile: CategoryTile) => {
    if (!data) return 0;
    return data.parts.filter(
      (p) => p.category && tile.matchCategories.includes(p.category)
    ).length;
  };

  return (
    <div>
      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>{t('common.backendError')}</strong> {error}
          </div>
        </div>
      )}

      <section className="hero-banner hero-split">
        <div>
          <h1 className="hero-title" style={{ marginBottom: 20 }}>
            {t('home.heroTitle')}
          </h1>
          <div className="hero-cta-row">
            <Link to="/parts" className="btn btn-buy">
              <Store size={16} />
              {t('home.browseShop')}
            </Link>
            {isEmployee ? (
              <Link to="/inventory" className="btn btn-outline-primary">
                <Boxes size={16} />
                {t('home.manageInventory')}
              </Link>
            ) : (
              <Link to="/locations" className="btn btn-outline-primary">
                <MapPin size={16} />
                {t('nav.locations')}
              </Link>
            )}
          </div>
        </div>

        <div className="hero-stats-grid">
          <Link to="/parts" className="hero-stat-box">
            <span className="hero-stat-value">
              {loading ? '—' : (data?.parts.length ?? 0)}
            </span>
            <span className="hero-stat-label">{t('home.statParts')}</span>
          </Link>
          <Link to="/locations" className="hero-stat-box">
            <span className="hero-stat-value">
              {loading ? '—' : (data?.totalLocations ?? 0)}
            </span>
            <span className="hero-stat-label">{t('home.statLocations')}</span>
          </Link>
          <Link to={isEmployee ? '/inventory' : '/parts'} className="hero-stat-box">
            <span className="hero-stat-value">
              {loading ? '—' : totalUnitsInStock}
            </span>
            <span className="hero-stat-label">{t('home.statUnits')}</span>
          </Link>
        </div>
      </section>

      <section style={{ marginBottom: 34 }}>
        <div className="section-header">
          <h2 className="section-title">{t('home.shopByCategory')}</h2>
          <Link to="/parts" className="btn btn-ghost btn-sm">
            {t('home.allCategories')}
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="category-cards-grid">
          {CATEGORY_TILES.map((tile) => {
            const count = getCountForTile(tile);
            return (
              <Link
                key={tile.category}
                to={`/parts?category=${encodeURIComponent(tile.category)}`}
                className="category-tile"
              >
                <div className="category-tile-media">
                  <img src={tile.image} alt={t(tile.labelKey)} loading="lazy" />
                </div>
                <div className="category-tile-info">
                  <div className="category-tile-title">{t(tile.labelKey)}</div>
                  <div className="category-tile-count">
                    {loading
                      ? '...'
                      : `${count} ${count === 1 ? t('home.partSingular') : t('home.partPlural')}`}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section style={{ marginBottom: 34 }}>
        <div className="section-header">
          <h2 className="section-title">{t('home.featuredParts')}</h2>
          <Link to="/parts" className="btn btn-outline-primary btn-sm">
            {t('home.viewAllParts', { count: data?.parts.length ?? '' })}
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="card empty-state">
            <p>{t('home.loadingFeatured')}</p>
          </div>
        ) : featuredParts.length === 0 ? (
          <div className="card empty-state">
            <Wrench size={26} />
            <h3>{t('home.noParts')}</h3>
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
                  <Link
                    to={`/parts?q=${encodeURIComponent(part.code)}`}
                    className="product-media"
                  >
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
                      {totalStock > 0
                        ? t('home.pcsInStock', { count: totalStock })
                        : t('home.outOfStock')}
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
                        {t('home.viewAndBuy')}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {popularBrands.length > 0 && (
        <section>
          <div className="section-header">
            <h2 className="section-title">{t('home.popularBrands')}</h2>
          </div>
          <div className="brand-chips-row">
            {popularBrands.map(([brand, count]) => (
              <Link
                key={brand}
                to={`/parts?q=${encodeURIComponent(brand)}`}
                className="brand-chip"
              >
                <span className="brand-chip-name">{brand}</span>
                <span className="brand-chip-count">{count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
