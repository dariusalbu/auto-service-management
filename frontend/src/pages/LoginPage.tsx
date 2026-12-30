import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../components/Toast';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useI18n();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const loggedIn = await login({ email: email.trim(), password });
      showToast(`${loggedIn.firstName} ${loggedIn.lastName}`);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 440, margin: '24px auto' }}>
      <div className="card">
        <div className="card-header">
          <h1 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LogIn size={18} />
            {t('auth.signIn')}
          </h1>
        </div>
        <div className="card-body">
          {error && <div className="alert alert-danger">{error}</div>}

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                {t('auth.email')}
              </label>
              <input
                id="login-email"
                className="input"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <label className="form-label" htmlFor="login-password">
                  {t('auth.password')}
                </label>
                <Link
                  to="/forgot-password"
                  style={{ fontSize: 12.5, color: 'var(--primary)', fontWeight: 500 }}
                >
                  {t('auth.forgotPassword')}
                </Link>
              </div>
              <input
                id="login-password"
                className="input"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
              style={{ marginTop: 4 }}
            >
              {submitting ? t('auth.signingIn') : t('auth.signIn')}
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
            {t('auth.noAccount')}{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              {t('auth.createAccount')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
