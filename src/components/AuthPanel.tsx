import { useState, type FormEvent } from 'react';
import { CircleAlert, Info } from 'lucide-react';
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

type AuthView = 'signin' | 'signup' | 'confirm';

const TITLES: Record<AuthView, string> = {
  signin: 'Sign in',
  signup: 'Create an account',
  confirm: 'Confirm your email',
};

const SUBMIT_LABELS: Record<AuthView, string> = {
  signin: 'Sign in',
  signup: 'Create account',
  confirm: 'Confirm email',
};

const STACK = [
  {
    service: 'Amazon Cognito',
    detail:
      'Signs you in with Google or email. Lambda triggers add every new account to the Users group.',
  },
  {
    service: 'API Gateway and Lambda',
    detail: 'Checks the file type and size, and enforces group permissions on protected routes.',
  },
  {
    service: 'Amazon S3',
    detail: 'Stores the image under the photos/ prefix with per-user access paths.',
  },
  {
    service: 'AppSync and DynamoDB',
    detail: 'Save the title, tags, likes and comments through GraphQL.',
  },
  {
    service: 'Amazon CloudWatch',
    detail: 'Collects logs and metrics from each step, with alarms on errors.',
  },
];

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
  const [view, setView] = useState<AuthView>('signin');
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
    <main className="auth">
      <section className="auth-intro" aria-labelledby="auth-intro-title">
        <h1 id="auth-intro-title">A shared photo library built on AWS serverless services</h1>
        <p className="auth-lede">
          Upload photos, browse the gallery and comment on each other&rsquo;s work. Every request is
          authenticated by Amazon Cognito and traced in CloudWatch.
        </p>

        <h2 className="flow-title">How a photo moves through the stack</h2>
        <ol className="flow">
          {STACK.map((step) => (
            <li key={step.service}>
              <strong>{step.service}</strong>
              <span>{step.detail}</span>
            </li>
          ))}
        </ol>

        <p className="auth-footnote">
          Every push is checked by ESLint, Prettier, Gitleaks and CodeQL in GitHub Actions.
        </p>
      </section>

      <section className="auth-card" aria-labelledby="auth-card-title">
        <h2 id="auth-card-title">{TITLES[view]}</h2>
        <p className="lede">
          {mode === 'local'
            ? 'Local demo. Sign-in and the Cognito Lambda triggers are simulated in your browser.'
            : 'Uses the CloudVault Amazon Cognito user pool.'}
        </p>

        {error && (
          <div className="notice notice-error" role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {info && (
          <div className="notice notice-info" role="status">
            <Info size={16} aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        {view !== 'confirm' && (
          <>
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
              Continue with Google
            </button>

            <div className="or">or use your email</div>
          </>
        )}

        <form onSubmit={(e) => void handleSubmit(e)}>
          {view === 'signup' && (
            <div className="field">
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                type="text"
                className="input"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              className="input"
              required
              autoComplete="email"
              placeholder="you@example.com"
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
                className="input"
                required
                minLength={8}
                autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
                aria-describedby={view === 'signup' ? 'auth-password-hint' : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {view === 'signup' && (
                <span id="auth-password-hint" className="field-hint">
                  At least 8 characters, with upper and lower case letters, a number and a symbol.
                </span>
              )}
            </div>
          )}

          {view === 'confirm' && (
            <div className="field">
              <label htmlFor="auth-code">Verification code</label>
              <input
                id="auth-code"
                type="text"
                className="input"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                aria-describedby="auth-code-hint"
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
              />
              <span id="auth-code-hint" className="field-hint">
                {mode === 'local'
                  ? 'Any 6 digits work in the local demo.'
                  : 'Check your inbox for the code from Amazon Cognito.'}
              </span>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {SUBMIT_LABELS[view]}
          </button>
        </form>

        <p className="auth-switch">
          {view === 'signin' && (
            <>
              New to CloudVault?{' '}
              <button type="button" className="link" onClick={() => setView('signup')}>
                Create an account
              </button>
            </>
          )}
          {view === 'signup' && (
            <>
              Already have an account?{' '}
              <button type="button" className="link" onClick={() => setView('signin')}>
                Sign in
              </button>
            </>
          )}
          {view === 'confirm' && (
            <button type="button" className="link" onClick={() => setView('signin')}>
              Back to sign in
            </button>
          )}
        </p>
      </section>
    </main>
  );
}
