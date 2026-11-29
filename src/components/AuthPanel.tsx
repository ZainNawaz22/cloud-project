import { useState, type FormEvent } from 'react';
import { Lock, LogIn, MailCheck, UserPlus } from 'lucide-react';
import type { BackendMode } from '../types';

interface AuthPanelProps {
  mode: BackendMode;
  loading: boolean;
  error: string | null;
  info: string | null;
  onGoogleSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (email: string, password: string, name: string) => Promise<boolean>;
  onConfirmSignUp: (email: string, code: string) => Promise<void>;
}

export function AuthPanel({
  mode,
  loading,
  error,
  info,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onConfirmSignUp,
}: AuthPanelProps) {
  const [view, setView] = useState<'signin' | 'signup' | 'confirm'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirmCode, setConfirmCode] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (view === 'signin') {
      await onEmailSignIn(email, password);
    } else if (view === 'signup') {
      const needsConfirm = await onEmailSignUp(email, password, name);
      if (needsConfirm) {
        setView('confirm');
      }
    } else {
      await onConfirmSignUp(email, confirmCode);
      setView('signin');
    }
  }

  return (
    <section className="auth-grid">
      <div className="hero-card">
        <h2>Serverless cloud gallery with Cognito, dual APIs, S3 &amp; CloudWatch</h2>
        <p>
          Sign in with Google through Amazon Cognito to upload images to S3, query metadata over AWS
          AppSync GraphQL, invoke Cognito-protected API Gateway REST endpoints, and inspect
          CloudWatch observability telemetry.
        </p>

        <ul className="feature-list">
          <li className="feature-item">
            <strong>Google OAuth + Cognito Groups</strong>
            <span>
              Post Confirmation &amp; Post Authentication Lambdas auto-assign every new user to
              <code>Users</code> while preserving <code>Admins</code>.
            </span>
          </li>
          <li className="feature-item">
            <strong>GraphQL (AppSync) + REST (API GW)</strong>
            <span>
              AppSync handles Photo &amp; Comment CRUD; API Gateway + Lambda validates uploads,
              computes S3 stats, and enforces Admin RBAC.
            </span>
          </li>
          <li className="feature-item">
            <strong>Amazon S3 Image Storage</strong>
            <span>
              Authenticated users upload and view gallery photos using fine-grained Cognito IAM
              paths with owner and Admin deletion.
            </span>
          </li>
          <li className="feature-item">
            <strong>CloudWatch &amp; CI Security</strong>
            <span>
              IaC CloudWatch dashboard, 3 alarms, EMF metrics, ESLint, Prettier, Gitleaks, CodeQL,
              and vulnerability scanning in GitHub Actions.
            </span>
          </li>
        </ul>
      </div>

      <div className="auth-card">
        <h3 style={{ marginBottom: 6 }}>
          {view === 'signin' && 'Sign in to CloudVault'}
          {view === 'signup' && 'Create a Cognito account'}
          {view === 'confirm' && 'Confirm your account'}
        </h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 18 }}>
          {mode === 'local'
            ? 'Running in Local Demo Mode. Google sign-in and email flows simulate Cognito triggers locally.'
            : 'Connected to your live AWS Cognito User Pool.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-info">{info}</div>}

        <button
          type="button"
          className="btn btn-google"
          disabled={loading}
          onClick={() => void onGoogleSignIn()}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A11.99 11.99 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.29v-3.1H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z"
            />
            <path
              fill="#EA4335"
              d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
            />
          </svg>
          Continue with Google (Amazon Cognito)
        </button>

        <div className="divider">or continue with Cognito Email</div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          {view === 'signup' && (
            <div className="field">
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                type="text"
                required
                placeholder="Zain Ahmad"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              required
              placeholder="student@nu.edu.pk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {view !== 'confirm' && (
            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                placeholder="Min 8 chars, upper/lower/number/symbol"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          {view === 'confirm' && (
            <div className="field">
              <label htmlFor="auth-code">Verification code</label>
              <input
                id="auth-code"
                type="text"
                required
                placeholder="6-digit code (triggers PostConfirmation Lambda)"
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {view === 'signin' && (
              <>
                <LogIn size={16} /> Sign in
              </>
            )}
            {view === 'signup' && (
              <>
                <UserPlus size={16} /> Sign up &amp; trigger Post Confirmation
              </>
            )}
            {view === 'confirm' && (
              <>
                <MailCheck size={16} /> Confirm code &amp; assign Users group
              </>
            )}
          </button>
        </form>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 16,
            fontSize: '0.82rem',
          }}
        >
          {view !== 'signup' ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setView('signup')}
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
            >
              Need an account? Sign up
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setView('signin')}
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
            >
              Back to sign in
            </button>
          )}

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              color: 'var(--text-muted)',
            }}
          >
            <Lock size={13} /> Protected by Cognito
          </span>
        </div>
      </div>
    </section>
  );
}
