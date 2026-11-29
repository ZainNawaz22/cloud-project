import { useState } from 'react';
import { Activity, KeyRound, Play, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RestApiCallResult, UserSession } from '../types';

interface ApiExplorerPanelProps {
  session: UserSession;
  onCallRest: (
    method: 'GET' | 'POST',
    path: string,
    body?: Record<string, unknown>
  ) => Promise<RestApiCallResult>;
}

export function ApiExplorerPanel({ session, onCallRest }: ApiExplorerPanelProps) {
  const [result, setResult] = useState<RestApiCallResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function runCall(method: 'GET' | 'POST', path: string, body?: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await onCallRest(method, path, body);
      setResult(res);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="two-col">
      <div className="panel-card">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Activity size={19} /> REST API Console (API Gateway + Lambda)
        </h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 18 }}>
          Invoke live endpoints backed by Amazon API Gateway with a Cognito User Pool Authorizer.
          Protected routes verify your JWT ID token and enforce Cognito group permissions.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ justifyContent: 'space-between' }}
            disabled={busy}
            onClick={() => void runCall('GET', '/health')}
          >
            <span>
              <code>GET /health</code> · Public service status
            </span>
            <Play size={14} />
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ justifyContent: 'space-between' }}
            disabled={busy}
            onClick={() => void runCall('GET', '/profile')}
          >
            <span>
              <code>GET /profile</code> · Cognito JWT Claims &amp; Groups
            </span>
            <ShieldCheck size={15} color="#5eead4" />
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ justifyContent: 'space-between' }}
            disabled={busy}
            onClick={() => void runCall('GET', '/stats')}
          >
            <span>
              <code>GET /stats</code> · S3 Bucket Storage Telemetry
            </span>
            <ShieldCheck size={15} color="#5eead4" />
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ justifyContent: 'space-between' }}
            disabled={busy}
            onClick={() =>
              void runCall('POST', '/photos/analyze', {
                fileName: 'karakoram-sunset.jpg',
                mimeType: 'image/jpeg',
                fileSize: 842100,
                category: 'Landscape',
                title: 'Karakoram Sunset',
              })
            }
          >
            <span>
              <code>POST /photos/analyze</code> · Validate Upload &amp; Emit EMF
            </span>
            <ShieldCheck size={15} color="#5eead4" />
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ justifyContent: 'space-between' }}
            disabled={busy}
            onClick={() => void runCall('GET', '/admin/audit')}
          >
            <span>
              <code>GET /admin/audit</code> · Admins-Only RBAC Check
            </span>
            <ShieldAlert size={15} color="#d8b4fe" />
          </button>
        </div>

        <div style={{ marginTop: 20 }}>
          <h4 style={{ fontSize: '0.84rem', marginBottom: 8, display: 'flex', gap: 6 }}>
            <KeyRound size={15} /> Current Cognito Identity Claims
          </h4>
          <pre className="code-block">
            {JSON.stringify(
              {
                sub: session.sub,
                email: session.email,
                provider: session.provider,
                'cognito:groups': session.groups,
                idToken: session.idTokenPreview,
              },
              null,
              2
            )}
          </pre>
        </div>
      </div>

      <div className="panel-card">
        <h3 style={{ marginBottom: 8 }}>Response Inspector</h3>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 14 }}>
          {result
            ? `${result.method} ${result.endpoint} · HTTP ${result.status} · ${result.durationMs} ms`
            : 'Click any endpoint on the left to inspect its JSON response and HTTP status code.'}
        </p>

        <pre className="code-block">
          {result
            ? JSON.stringify(result.data, null, 2)
            : '// Waiting for REST API invocation...\n// Try GET /admin/audit as Users (403) vs Admins (200).'}
        </pre>

        <div style={{ marginTop: 18 }}>
          <h4 style={{ fontSize: '0.84rem', marginBottom: 6 }}>AppSync GraphQL Operations</h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            The Gallery tab runs Cognito-authenticated GraphQL queries and mutations via AWS AppSync
            (<code>Photo.list</code>, <code>Photo.create</code>, <code>Photo.update</code>,{' '}
            <code>Photo.delete</code>, <code>Comment.list</code>, <code>Comment.create</code>)
            backed by Amazon DynamoDB.
          </p>
        </div>
      </div>
    </div>
  );
}
