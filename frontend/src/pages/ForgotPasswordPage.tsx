import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { authApi } from '../api/client';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../components/Toast';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authApi.forgotPassword({
        email: email.trim(),
        newPassword,
      });
      showToast(res.message || 'OK');
      navigate('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 440, margin: '24px auto' }}>
      <div className="card">
        <div className="card-header">
          <h1 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={18} />
            {t('auth.resetPassword')}
          </h1>
        </div>
        <div className="card-body">
          {error && <div className="alert alert-danger">{error}</div>}

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="fp-email">
                {t('auth.accountEmail')}
              </label>
              <input
                id="fp-email"
                className="input"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fp-new">
                {t('auth.newPassword')}
              </label>
              <input
                id="fp-new"
                className="input"
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fp-confirm">
                {t('auth.confirmPassword')}
              </label>
              <input
                id="fp-confirm"
                className="input"
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
              style={{ marginTop: 4 }}
            >
              {submitting ? t('auth.updating') : t('auth.resetPassword')}
            </button>
          </form>

          <div
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: '1px solid var(--border)',
              fontSize: 13.5,
              textAlign: 'center',
              color: 'var(--text-secondary)',
            }}
          >
            {t('auth.rememberedPassword')}{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              {t('auth.backToSignIn')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
