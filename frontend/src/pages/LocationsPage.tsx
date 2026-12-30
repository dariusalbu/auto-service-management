import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Search, RotateCcw, MapPin } from 'lucide-react';
import { locationsApi } from '../api/client';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import type {
  LocationSearchParams,
  PageResponse,
  ServiceLocationDTO,
} from '../types/api';

const INITIAL_FILTERS: LocationSearchParams = {
  locationName: '',
  address: '',
  city: '',
  page: 0,
  size: 10,
};

const EMPTY_FORM: ServiceLocationDTO = {
  locationName: '',
  address: '',
  city: '',
};

export function LocationsPage() {
  const { isAdmin } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();

  const [filters, setFilters] = useState<LocationSearchParams>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<LocationSearchParams>(INITIAL_FILTERS);

  const [pageData, setPageData] = useState<PageResponse<ServiceLocationDTO> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<ServiceLocationDTO | null>(null);
  const [form, setForm] = useState<ServiceLocationDTO>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ServiceLocationDTO | null>(null);

  const loadLocations = useCallback(async (params: LocationSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await locationsApi.search(params);
      setPageData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load service locations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLocations(appliedFilters);
  }, [appliedFilters, loadLocations]);

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAppliedFilters({ ...filters, page: 0 });
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
  };

  const openCreateModal = () => {
    setEditingLocation(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (loc: ServiceLocationDTO) => {
    setEditingLocation(loc);
    setForm({
      locationName: loc.locationName ?? '',
      address: loc.address ?? '',
      city: loc.city ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const payload: ServiceLocationDTO = {
      locationName: form.locationName.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
    };

    setSubmitting(true);
    try {
      if (editingLocation?.id != null) {
        await locationsApi.update(editingLocation.id, payload);
        showToast(t('common.saveChanges'));
      } else {
        await locationsApi.create(payload);
        showToast(t('common.create'));
      }
      setModalOpen(false);
      await loadLocations(appliedFilters);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save service location.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setSubmitting(true);
    try {
      await locationsApi.delete(deleteTarget.id);
      showToast(t('common.delete'));
      setDeleteTarget(null);
      await loadLocations(appliedFilters);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete service location.',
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
          <h1 className="page-title">{t('locations.title')}</h1>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            {t('locations.addLocation')}
          </button>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form className="card filters-card" onSubmit={handleFilterSubmit}>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="loc-name">
              {t('locations.locationName')}
            </label>
            <input
              id="loc-name"
              className="input"
              value={filters.locationName ?? ''}
              onChange={(e) => setFilters({ ...filters, locationName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="loc-city">
              {t('locations.city')}
            </label>
            <input
              id="loc-city"
              className="input"
              value={filters.city ?? ''}
              onChange={(e) => setFilters({ ...filters, city: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="loc-address">
              {t('locations.address')}
            </label>
            <input
              id="loc-address"
              className="input"
              value={filters.address ?? ''}
              onChange={(e) => setFilters({ ...filters, address: e.target.value })}
            />
          </div>
        </div>

        <div className="filters-actions">
          <div />
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              <RotateCcw size={14} />
              {t('common.reset')}
            </button>
            <button type="submit" className="btn btn-primary">
              <Search size={14} />
              {t('locations.searchBtn')}
            </button>
          </div>
        </div>
      </form>

      <div className="card">
        {loading ? (
          <div className="empty-state">
            <p>{t('locations.loading')}</p>
          </div>
        ) : !pageData || pageData.content.length === 0 ? (
          <div className="empty-state">
            <MapPin size={28} />
            <h3>{t('locations.empty')}</h3>
            <p>{t('locations.emptyHint')}</p>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>{t('locations.locationName')}</th>
                    <th>{t('locations.city')}</th>
                    <th>{t('locations.address')}</th>
                    {isAdmin && <th style={{ textAlign: 'right' }}>{t('common.actions')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {pageData.content.map((loc) => (
                    <tr key={loc.id}>
                      <td className="mono">#{loc.id}</td>
                      <td style={{ fontWeight: 600 }}>{loc.locationName}</td>
                      <td>{loc.city}</td>
                      <td>{loc.address}</td>
                      {isAdmin && (
                        <td>
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-ghost"
                              title={t('locations.editTitle')}
                              onClick={() => openEditModal(loc)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost danger"
                              title={t('locations.deleteTitle')}
                              onClick={() => setDeleteTarget(loc)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      )}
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
        title={editingLocation ? t('locations.editTitle') : t('locations.addTitle')}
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
              form="location-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? t('common.saving')
                : editingLocation
                  ? t('common.saveChanges')
                  : t('common.create')}
            </button>
          </>
        }
      >
        <form
          id="location-form"
          onSubmit={handleSave}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="form-group">
            <label className="form-label" htmlFor="form-loc-name">
              {t('locations.locationName')} *
            </label>
            <input
              id="form-loc-name"
              className="input"
              required
              value={form.locationName}
              onChange={(e) => setForm({ ...form, locationName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="form-loc-city">
              {t('locations.city')} *
            </label>
            <input
              id="form-loc-city"
              className="input"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="form-loc-address">
              {t('locations.address')} *
            </label>
            <input
              id="form-loc-address"
              className="input"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title={t('locations.deleteTitle')}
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
          {t('locations.deleteConfirm', {
            name: deleteTarget?.locationName ?? '',
            city: deleteTarget?.city ?? '',
          })}
        </p>
      </Modal>
    </div>
  );
}
