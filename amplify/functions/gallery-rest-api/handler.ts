import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const defaultS3Client = new S3Client({});

interface CognitoClaims {
  sub?: string;
  email?: string;
  name?: string;
  'cognito:username'?: string;
  'cognito:groups'?: string | string[];
  iss?: string;
}

interface AnalyzePayload {
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  category?: string;
  title?: string;
}

function corsHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  };
}

function jsonResponse(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: corsHeaders(),
    body: JSON.stringify(body),
  };
}

export function extractCognitoClaims(event: APIGatewayProxyEvent): CognitoClaims | null {
  const authorizer = event.requestContext?.authorizer as { claims?: CognitoClaims } | undefined;
  const claims = authorizer?.claims;
  if (!claims || (!claims.sub && !claims['cognito:username'] && !claims.email)) {
    return null;
  }
  return claims;
}

export function parseCognitoGroups(rawGroups: string | string[] | undefined): string[] {
  if (!rawGroups) {
    return [];
  }
  if (Array.isArray(rawGroups)) {
    return rawGroups.filter(Boolean);
  }
  return rawGroups
    .replace(/^\[|\]$/g, '')
    .split(/[,\s]+/)
    .map((group) => group.trim())
    .filter(Boolean);
}

function sanitizeFileName(fileName: string): string {
  const base = fileName.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-');
  return base.replace(/^-+|-+$/g, '').slice(0, 80) || 'image.jpg';
}

function suggestTags(title: string, category: string, mimeType: string): string[] {
  const words = `${title} ${category}`
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
  const formatTag = mimeType.split('/')[1] || 'image';
  return Array.from(new Set([...words, formatTag, 'cloudvault'])).slice(0, 6);
}

function emitRestMetric(metricName: string, route: string, value = 1): void {
  const emf = {
    _aws: {
      Timestamp: Date.now(),
      CloudWatchMetrics: [
        {
          Namespace: 'CloudVault/RestApi',
          Dimensions: [['Route']],
          Metrics: [{ Name: metricName, Unit: 'Count' }],
        },
      ],
    },
    Route: route,
    [metricName]: value,
  };
  console.info(JSON.stringify(emf));
}

export async function handleGalleryRestRequest(
  event: APIGatewayProxyEvent,
  s3Client: Pick<S3Client, 'send'> = defaultS3Client
): Promise<APIGatewayProxyResult> {
  const method = (event.httpMethod || 'GET').toUpperCase();
  const path = (event.path || '/').replace(/\/+$/, '') || '/';
  const requestId = event.requestContext?.requestId || 'local-req';

  console.info(
    JSON.stringify({
      level: 'INFO',
      event: 'REST_API_REQUEST',
      requestId,
      method,
      path,
    })
  );

  if (method === 'OPTIONS') {
    return jsonResponse(200, { ok: true });
  }

  // Public health check endpoint
  if (method === 'GET' && path.endsWith('/health')) {
    return jsonResponse(200, {
      status: 'healthy',
      service: process.env.APP_NAME || 'CloudVault',
      apiType: 'Amazon API Gateway REST + AWS Lambda',
      region: process.env.AWS_REGION || 'us-east-1',
      timestamp: new Date().toISOString(),
    });
  }

  // All remaining routes require a verified Cognito User Pool identity
  const claims = extractCognitoClaims(event);
  if (!claims) {
    emitRestMetric('UnauthorizedRequest', path);
    return jsonResponse(401, {
      error: 'Unauthorized',
      message: 'Valid Amazon Cognito ID token is required for this operation.',
    });
  }

  const groups = parseCognitoGroups(claims['cognito:groups']);
  const isAdmin = groups.includes('Admins');
  const userIdentity = {
    sub: claims.sub ?? 'unknown',
    username: claims['cognito:username'] ?? claims.email ?? 'unknown',
    email: claims.email ?? 'unknown',
    name: claims.name ?? claims.email?.split('@')[0] ?? 'CloudVault User',
    groups,
    role: isAdmin ? 'Admin' : 'User',
  };

  if (method === 'GET' && path.endsWith('/profile')) {
    emitRestMetric('ProfileViewed', '/profile');
    return jsonResponse(200, {
      authenticated: true,
      authProvider: 'Amazon Cognito User Pool',
      user: userIdentity,
      issuer: claims.iss ?? null,
      timestamp: new Date().toISOString(),
    });
  }

  if (method === 'GET' && path.endsWith('/stats')) {
    emitRestMetric('StatsQueried', '/stats');
    const bucketName = process.env.STORAGE_BUCKET_NAME;
    let totalObjects = 0;
    let totalBytes = 0;

    if (bucketName) {
      const response = await s3Client.send(
        new ListObjectsV2Command({
          Bucket: bucketName,
          Prefix: 'photos/',
          MaxKeys: 500,
        })
      );
      const contents = response.Contents ?? [];
      totalObjects = contents.length;
      totalBytes = contents.reduce((sum, item) => sum + (item.Size ?? 0), 0);
    }

    return jsonResponse(200, {
      bucketConfigured: Boolean(bucketName),
      totalPhotosInS3: totalObjects,
      totalStorageBytes: totalBytes,
      totalStorageMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
      freeTierLimitGB: 5,
      queriedBy: userIdentity.email,
      userGroups: groups,
      timestamp: new Date().toISOString(),
    });
  }

  if (method === 'POST' && path.endsWith('/photos/analyze')) {
    let payload: AnalyzePayload;
    try {
      payload = event.body ? (JSON.parse(event.body) as AnalyzePayload) : {};
    } catch {
      return jsonResponse(400, {
        error: 'BadRequest',
        message: 'Request body must be valid JSON.',
      });
    }

    const maxBytes = Number(process.env.MAX_UPLOAD_BYTES || DEFAULT_MAX_BYTES);
    const fileName = payload.fileName?.trim();
    const mimeType = payload.mimeType?.trim().toLowerCase();
    const fileSize = Number(payload.fileSize ?? 0);
    const category = payload.category?.trim() || 'General';
    const title = payload.title?.trim() || fileName || 'Untitled Photo';

    if (!fileName || !mimeType || !Number.isFinite(fileSize) || fileSize <= 0) {
      return jsonResponse(400, {
        error: 'ValidationError',
        message: 'fileName, mimeType, and positive fileSize are required.',
      });
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return jsonResponse(415, {
        error: 'UnsupportedMediaType',
        message: `Unsupported image type "${mimeType}". Allowed: JPEG, PNG, WebP, GIF.`,
      });
    }

    if (fileSize > maxBytes) {
      return jsonResponse(413, {
        error: 'PayloadTooLarge',
        message: `File size ${fileSize} bytes exceeds limit of ${maxBytes} bytes.`,
      });
    }

    const safeFileName = sanitizeFileName(fileName);
    const suggestedKey = `photos/${userIdentity.sub}/${Date.now()}-${safeFileName}`;
    const suggestedTags = suggestTags(title, category, mimeType);

    emitRestMetric('PhotoUploadAnalyzed', '/photos/analyze');

    return jsonResponse(200, {
      approved: true,
      suggestedKey,
      suggestedTags,
      validatedBy: 'CloudVault REST API Lambda',
      uploader: userIdentity.email,
      maxAllowedBytes: maxBytes,
      timestamp: new Date().toISOString(),
    });
  }

  if (method === 'GET' && path.endsWith('/admin/audit')) {
    if (!isAdmin) {
      emitRestMetric('ForbiddenAdminAttempt', '/admin/audit');
      return jsonResponse(403, {
        error: 'Forbidden',
        message: 'Admin privileges required. User must belong to the Cognito "Admins" group.',
        currentGroups: groups,
      });
    }

    emitRestMetric('AdminAuditAccessed', '/admin/audit');
    return jsonResponse(200, {
      authorizedAs: 'Admins',
      adminUser: userIdentity.email,
      securityControls: {
        cognitoUserPoolAuthorizer: 'enabled',
        googleOAuthFederation: 'configured',
        defaultGroupTriggers: ['PostConfirmation', 'PostAuthentication'],
        s3Encryption: 'SSE-S3 (AES-256)',
        cloudWatchMonitoring: 'Dashboard + 3 Alarms active',
      },
      timestamp: new Date().toISOString(),
    });
  }

  return jsonResponse(404, {
    error: 'NotFound',
    message: `No route matched ${method} ${path}`,
  });
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return handleGalleryRestRequest(event);
};
