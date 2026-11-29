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
  description: string;
  access: Access;
  body?: Record<string, unknown>;
}

const ENDPOINTS: EndpointDef[] = [
  { method: 'GET', path: '/health', description: 'Service status', access: 'public' },
  {
    method: 'GET',
    path: '/profile',
    description: 'Your token claims and Cognito groups',
    access: 'user',
  },
  {
    method: 'GET',
    path: '/stats',
    description: 'Storage usage for the photos bucket',
    access: 'user',
  },
  {
    method: 'POST',
    path: '/photos/analyze',
    description: 'Validate an upload and emit EMF metrics',
    access: 'user',
    body: {
      fileName: 'karakoram-sunset.jpg',
      mimeType: 'image/jpeg',
      fileSize: 842100,
      category: 'Landscape',
      title: 'Karakoram Sunset',
    },
  },
  {
    method: 'GET',
    path: '/admin/audit',
    description: 'Audit summary, restricted to the Admins group',
    access: 'admin',
  },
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
  { op: 'Photo.list', detail: 'Load the gallery' },
  { op: 'Photo.create', detail: 'Save metadata after an upload' },
  { op: 'Photo.update', detail: 'Update like counts' },
  { op: 'Photo.delete', detail: 'Remove a photo record' },
  { op: 'Comment.list', detail: 'Load comments for a photo' },
  { op: 'Comment.create', detail: 'Post a comment' },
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
            <span className="panel-note">API Gateway and Lambda</span>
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
                    <span className="endpoint-desc">{endpoint.description}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel" aria-labelledby="claims-title">
          <div className="panel-head">
            <h2 id="claims-title">Your token claims</h2>
            <span className="panel-note">Sent as the Authorization header</span>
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
            <div className="panel-empty">
              <strong>Choose an endpoint to send a request</strong>
              <p>
                <code>GET /admin/audit</code> returns 403 for the Users group and 200 for Admins,
                which shows the role check in the Lambda.
              </p>
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="graphql-title">
          <div className="panel-head">
            <h2 id="graphql-title">GraphQL operations</h2>
            <span className="panel-note">AWS AppSync and DynamoDB</span>
          </div>
          <ul className="ops">
            {GRAPHQL_OPS.map((item) => (
              <li key={item.op}>
                <code>{item.op}</code>
                <span>{item.detail}</span>
              </li>
            ))}
          </ul>
          <p className="panel-foot">
            The gallery runs these with your Cognito user pool token. Like a photo or post a
            comment, then check the event log under Monitoring.
          </p>
        </section>
      </div>
    </div>
  );
}
