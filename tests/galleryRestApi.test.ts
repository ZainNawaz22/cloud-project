import { describe, expect, it, vi } from 'vitest';
import type { APIGatewayProxyEvent } from 'aws-lambda';
import { handleGalleryRestRequest } from '../amplify/functions/gallery-rest-api/handler';

function makeApiEvent(options: {
  method?: string;
  path: string;
  body?: unknown;
  claims?: Record<string, unknown> | null;
}): APIGatewayProxyEvent {
  return {
    httpMethod: options.method ?? 'GET',
    path: options.path,
    body: options.body ? JSON.stringify(options.body) : null,
    headers: {},
    multiValueHeaders: {},
    isBase64Encoded: false,
    pathParameters: null,
    queryStringParameters: null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    resource: options.path,
    requestContext: {
      accountId: '123456789012',
      apiId: 'test-api',
      authorizer: options.claims ? { claims: options.claims } : undefined,
      protocol: 'HTTP/1.1',
      httpMethod: options.method ?? 'GET',
      identity: {
        accessKey: null,
        accountId: null,
        apiKey: null,
        apiKeyId: null,
        caller: null,
        clientCert: null,
        cognitoAuthenticationProvider: null,
        cognitoAuthenticationType: null,
        cognitoIdentityId: null,
        cognitoIdentityPoolId: null,
        principalOrgId: null,
        sourceIp: '127.0.0.1',
        user: null,
        userAgent: 'vitest',
        userArn: null,
      },
      path: options.path,
      stage: 'prod',
      requestId: 'req-test-1',
      requestTimeEpoch: Date.now(),
      resourceId: 'res-1',
      resourcePath: options.path,
    },
  };
}

describe('Gallery REST API Lambda Handler', () => {
  it('serves GET /health publicly without Cognito claims', async () => {
    const res = await handleGalleryRestRequest(makeApiEvent({ path: '/health', claims: null }));
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.status).toBe('healthy');
  });

  it('rejects protected routes with 401 when Cognito claims are absent', async () => {
    const res = await handleGalleryRestRequest(makeApiEvent({ path: '/profile', claims: null }));
    expect(res.statusCode).toBe(401);
  });

  it('returns decoded Cognito user profile and groups on GET /profile', async () => {
    const res = await handleGalleryRestRequest(
      makeApiEvent({
        path: '/profile',
        claims: {
          sub: 'sub-100',
          email: 'i221085@nu.edu.pk',
          name: 'Zain',
          'cognito:groups': 'Users',
        },
      })
    );
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.authenticated).toBe(true);
    expect(body.user.groups).toEqual(['Users']);
    expect(body.user.role).toBe('User');
  });

  it('queries S3 object totals on GET /stats for authenticated users', async () => {
    process.env.STORAGE_BUCKET_NAME = 'cloudvault-test-bucket';
    const send = vi.fn().mockResolvedValue({
      Contents: [{ Size: 1024 * 512 }, { Size: 1024 * 1024 }],
    });

    const res = await handleGalleryRestRequest(
      makeApiEvent({
        path: '/stats',
        claims: { sub: 'sub-100', email: 'i221085@nu.edu.pk', 'cognito:groups': ['Users'] },
      }),
      { send }
    );

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.totalPhotosInS3).toBe(2);
    expect(body.totalStorageMB).toBe(1.5);
    delete process.env.STORAGE_BUCKET_NAME;
  });

  it('validates upload metadata and suggests S3 key + tags on POST /photos/analyze', async () => {
    const res = await handleGalleryRestRequest(
      makeApiEvent({
        method: 'POST',
        path: '/photos/analyze',
        claims: { sub: 'sub-100', email: 'i221085@nu.edu.pk', 'cognito:groups': ['Users'] },
        body: {
          fileName: 'My Vacation Photo!.jpg',
          mimeType: 'image/jpeg',
          fileSize: 250000,
          category: 'Landscape',
          title: 'Hunza Sunset',
        },
      })
    );

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.approved).toBe(true);
    expect(body.suggestedKey).toMatch(/^photos\/sub-100\/\d+-My-Vacation-Photo-.jpg$/);
    expect(body.suggestedTags).toContain('landscape');
  });

  it('rejects unsupported MIME types with 415 on POST /photos/analyze', async () => {
    const res = await handleGalleryRestRequest(
      makeApiEvent({
        method: 'POST',
        path: '/photos/analyze',
        claims: { sub: 'sub-100', email: 'i221085@nu.edu.pk' },
        body: {
          fileName: 'malware.exe',
          mimeType: 'application/octet-stream',
          fileSize: 1024,
        },
      })
    );
    expect(res.statusCode).toBe(415);
  });

  it('enforces Admins Cognito group RBAC on GET /admin/audit (403 for Users, 200 for Admins)', async () => {
    const userRes = await handleGalleryRestRequest(
      makeApiEvent({
        path: '/admin/audit',
        claims: { sub: 'sub-1', email: 'user@nu.edu.pk', 'cognito:groups': ['Users'] },
      })
    );
    expect(userRes.statusCode).toBe(403);

    const adminRes = await handleGalleryRestRequest(
      makeApiEvent({
        path: '/admin/audit',
        claims: { sub: 'sub-2', email: 'admin@nu.edu.pk', 'cognito:groups': ['Admins', 'Users'] },
      })
    );
    expect(adminRes.statusCode).toBe(200);
    const body = JSON.parse(adminRes.body);
    expect(body.authorizedAs).toBe('Admins');
  });
});
