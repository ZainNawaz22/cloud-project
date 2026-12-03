import { useState } from 'react';
import { Globe, ShieldCheck, Users } from 'lucide-react';
import type { RestApiCallResult, UserSession } from '../types';

interface ApiExplorerPanelProps {
  session: UserSession;
  onCallRest: (
    method: 'GET' | 'POST',
    path: string,
    body?: Record<string, unknown>
  ) => Promise<RestApiCallResult>;
}

type Access = 'public' | 'user' | 'admin';

interface EndpointDef {
  method: 'GET' | 'POST';
  path: string;
  access: Access;
  body?: Record<string, unknown>;
}

const ENDPOINTS: EndpointDef[] = [
  { method: 'GET', path: '/health', access: 'public' },
  { method: 'GET', path: '/profile', access: 'user' },
  { method: 'GET', path: '/stats', access: 'user' },
  {
    method: 'POST',
    path: '/photos/analyze',
    access: 'user',
    body: {
      fileName: 'karakoram-sunset.jpg',
      mimeType: 'image/jpeg',
      fileSize: 842100,
      category: 'Landscape',
      title: 'Karakoram Sunset',
    },
  },
  { method: 'GET', path: '/admin/audit', access: 'admin' },
];

const ACCESS: Record<Access, { label: string; Icon: typeof Globe }> = {
  public: { label: 'Public', Icon: Globe },
  user: { label: 'Signed in', Icon: ShieldCheck },
  admin: { label: 'Admins', Icon: Users },
};

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  413: 'Payload Too Large',
  415: 'Unsupported Media Type',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
};

const GRAPHQL_OPS = [
  'Photo.list',
  'Photo.create',
  'Photo.update',
  'Photo.delete',
  'Comment.list',
  'Comment.create',
];

function statusTone(status: number): string {
  if (status >= 500) return 'tag-danger';
  if (status >= 400) return 'tag-warn';
  return 'tag-ok';
}

export function ApiExplorerPanel({ session, onCallRest }: ApiExplorerPanelProps) {
  const [result, setResult] = useState<RestApiCallResult | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function runCall(endpoint: EndpointDef) {
    setBusy(true);
    setActiveKey(`${endpoint.method} ${endpoint.path}`);
    try {
      const res = await onCallRest(endpoint.method, endpoint.path, endpoint.body);
      setResult(res);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="console">
      <div className="stack">
        <section className="panel" aria-labelledby="endpoints-title">
          <div className="panel-head">
            <h2 id="endpoints-title">REST endpoints</h2>
          </div>
          <ul className="endpoint-list">
            {ENDPOINTS.map((endpoint) => {
              const key = `${endpoint.method} ${endpoint.path}`;
              const { label, Icon } = ACCESS[endpoint.access];
              return (
                <li key={key}>
                  <button
                    type="button"
                    className="endpoint"
                    aria-pressed={activeKey === key}
                    disabled={busy}
                    onClick={() => void runCall(endpoint)}
                  >
                    <span className="method" data-method={endpoint.method}>
                      {endpoint.method}
                    </span>
                    <span className="endpoint-path">{endpoint.path}</span>
                    <span className="access" data-access={endpoint.access}>
                      <Icon size={13} aria-hidden="true" />
                      {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel" aria-labelledby="claims-title">
          <div className="panel-head">
            <h2 id="claims-title">Token claims</h2>
          </div>
          <pre className="code">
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
        </section>
      </div>

      <div className="stack">
        <section className="panel" aria-labelledby="response-title" aria-live="polite">
          <div className="panel-head">
            <h2 id="response-title">Response</h2>
            {busy ? (
              <span className="response-meta">Sending request…</span>
            ) : (
              result && (
                <span className="response-meta">
                  <span className={`tag ${statusTone(result.status)}`}>
                    {result.status} {STATUS_TEXT[result.status] ?? ''}
                  </span>
                  {result.durationMs} ms
                </span>
              )
            )}
          </div>

          {result ? (
            <>
              <div className="request-line">
                {result.method} {result.endpoint}
              </div>
              <pre className="code">{JSON.stringify(result.data, null, 2)}</pre>
            </>
          ) : (
            <div className="panel-empty">Select an endpoint to send a request</div>
          )}
        </section>

        <section className="panel" aria-labelledby="graphql-title">
          <div className="panel-head">
            <h2 id="graphql-title">GraphQL operations</h2>
          </div>
          <ul className="ops">
            {GRAPHQL_OPS.map((op) => (
              <li key={op}>
                <code>{op}</code>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
