import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Users, RefreshCw, ShieldAlert } from 'lucide-react';
import { adminUsersApi } from '../api/client';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import {
  USER_ROLES,
  type AdminUserRequest,
  type Role,
  type UserDTO,
} from '../types/api';

const EMPTY_FORM: AdminUserRequest = {
  firstName: '',
  lastName: '',
  phoneNumber: '',
  email: '',
  password: '',
  role: 'CLIENT',
};

export function AdminUsersPage() {
  const { isAdmin, user: currentUser } = useAuth();
  const { t, tRole } = useI18n();
  const { showToast } = useToast();

  const [users, setUsers] = useState<UserDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDTO | null>(null);
  const [form, setForm] = useState<AdminUserRequest>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<UserDTO | null>(null);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const data = await adminUsersApi.getAll();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  if (!isAdmin) {
    return (
      <div className="card empty-state">
        <ShieldAlert size={30} />
        <h3>{t('users.adminRequired')}</h3>
        <p>{t('users.adminRequiredHint')}</p>
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (u: UserDTO) => {
    setEditingUser(u);
    setForm({
      firstName: u.firstName ?? '',
      lastName: u.lastName ?? '',
      phoneNumber: u.phoneNumber ?? '',
      email: u.email ?? '',
      password: '',
      role: u.role ?? 'CLIENT',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: AdminUserRequest = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        email: form.email.trim(),
        role: form.role,
        ...(form.password?.trim() ? { password: form.password } : {}),
      };

      if (editingUser) {
        await adminUsersApi.update(editingUser.id, payload);
        showToast(t('common.saveChanges'));
      } else {
        await adminUsersApi.create(payload);
        showToast(t('users.createUser'));
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save user.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await adminUsersApi.delete(deleteTarget.id);
      showToast(t('common.delete'));
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete user.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('users.title')}</h1>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void loadUsers()}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {t('common.refresh')}
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            {t('users.addUser')}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card">
        {loading ? (
          <div className="empty-state">
            <p>{t('users.loading')}</p>
          </div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <Users size={28} />
            <h3>{t('users.empty')}</h3>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>{t('users.name')}</th>
                  <th>{t('auth.email')}</th>
                  <th>{t('users.phone')}</th>
                  <th>{t('users.role')}</th>
                  <th style={{ textAlign: 'right' }}>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="mono">#{u.id}</td>
                    <td style={{ fontWeight: 600 }}>
                      {u.firstName} {u.lastName}
                    </td>
                    <td>{u.email}</td>
                    <td>{u.phoneNumber || '—'}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.role === 'ADMIN'
                            ? 'badge-danger'
                            : u.role === 'CLIENT'
                              ? 'badge-neutral'
                              : 'badge-blue'
                        }`}
                      >
                        {tRole(u.role)}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title={t('users.editUser')}
                          onClick={() => openEditModal(u)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost danger"
                          title={t('users.deleteTitle')}
                          disabled={u.email === currentUser?.email}
                          onClick={() => setDeleteTarget(u)}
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
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editingUser ? t('users.editUser') : t('users.createUser')}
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
              form="admin-user-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? t('common.saving')
                : editingUser
                  ? t('common.saveChanges')
                  : t('users.createUser')}
            </button>
          </>
        }
      >
        <form
          id="admin-user-form"
          onSubmit={handleSave}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="u-first">
                {t('auth.firstName')}
              </label>
              <input
                id="u-first"
                className="input"
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u-last">
                {t('auth.lastName')}
              </label>
              <input
                id="u-last"
                className="input"
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="u-email">
                {t('auth.emailReq')}
              </label>
              <input
                id="u-email"
                className="input"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u-phone">
                {t('users.phone')}
              </label>
              <input
                id="u-phone"
                className="input"
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="u-role">
                {t('users.role')} *
              </label>
              <select
                id="u-role"
                className="select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {tRole(r)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u-pass">
                {editingUser ? t('users.newPasswordOpt') : t('users.passwordReq')}
              </label>
              <input
                id="u-pass"
                className="input"
                type="password"
                required={!editingUser}
                minLength={editingUser ? undefined : 6}
                placeholder={editingUser ? t('users.leaveBlank') : '••••••••'}
                value={form.password ?? ''}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title={t('users.deleteTitle')}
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
              onClick={() => void handleDelete()}
            >
              {submitting ? t('common.deleting') : t('common.delete')}
            </button>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.5 }}>
          {t('users.deleteConfirm', { email: deleteTarget?.email ?? '' })}
        </p>
      </Modal>
    </div>
  );
}
