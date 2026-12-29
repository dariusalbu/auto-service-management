import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Search, RotateCcw, MapPin } from 'lucide-react';
import { locationsApi } from '../api/client';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import { useToast } from '../components/Toast';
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
        showToast('Service location updated.');
      } else {
        await locationsApi.create(payload);
        showToast('Service location created.');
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
      showToast(`Deleted "${deleteTarget.locationName}".`);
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
          <h1 className="page-title">Service Locations</h1>
          <p className="page-subtitle">
            Manage workshops and branches where auto parts are stocked and installed.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          Add Location
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form className="card filters-card" onSubmit={handleFilterSubmit}>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="loc-name">
              Location Name
            </label>
            <input
              id="loc-name"
              className="input"
              placeholder="e.g. AutoService Nord"
              value={filters.locationName ?? ''}
              onChange={(e) => setFilters({ ...filters, locationName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="loc-city">
              City
            </label>
            <input
              id="loc-city"
              className="input"
              placeholder="e.g. Cluj-Napoca"
              value={filters.city ?? ''}
              onChange={(e) => setFilters({ ...filters, city: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="loc-address">
              Address
            </label>
            <input
              id="loc-address"
              className="input"
              placeholder="Street / Number"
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
              Reset
            </button>
            <button type="submit" className="btn btn-primary">
              <Search size={14} />
              Search Locations
            </button>
          </div>
        </div>
      </form>

      <div className="card">
        {loading ? (
          <div className="empty-state">
            <p>Loading service locations...</p>
          </div>
        ) : !pageData || pageData.content.length === 0 ? (
          <div className="empty-state">
            <MapPin size={28} />
            <h3>No service locations found</h3>
            <p>Create your first workshop location or adjust your search filters.</p>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Location Name</th>
                    <th>City</th>
                    <th>Address</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.content.map((loc) => (
                    <tr key={loc.id}>
                      <td className="mono">#{loc.id}</td>
                      <td style={{ fontWeight: 600 }}>{loc.locationName}</td>
                      <td>{loc.city}</td>
                      <td>{loc.address}</td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-ghost"
                            title="Edit location"
                            onClick={() => openEditModal(loc)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost danger"
                            title="Delete location"
                            onClick={() => setDeleteTarget(loc)}
                          >
                            <Trash2 size={15} />
                          </button>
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
        title={editingLocation ? 'Edit Service Location' : 'Add Service Location'}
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
              form="location-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : editingLocation ? 'Save Changes' : 'Create'}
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
              Location Name *
            </label>
            <input
              id="form-loc-name"
              className="input"
              required
              placeholder="e.g. AutoService Central"
              value={form.locationName}
              onChange={(e) => setForm({ ...form, locationName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="form-loc-city">
              City *
            </label>
            <input
              id="form-loc-city"
              className="input"
              required
              placeholder="e.g. Cluj-Napoca"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="form-loc-address">
              Address *
            </label>
            <input
              id="form-loc-address"
              className="input"
              required
              placeholder="e.g. Str. Observatorului 42"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Delete Service Location"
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
              {submitting ? 'Deleting...' : 'Delete'}
            </button>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.5 }}>
          Are you sure you want to permanently delete{' '}
          <strong>{deleteTarget?.locationName}</strong> ({deleteTarget?.city})?
        </p>
      </Modal>
    </div>
  );
}
