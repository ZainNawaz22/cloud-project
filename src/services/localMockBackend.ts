import type {
  CloudVaultBackend,
  CloudWatchLogEntry,
  CommentItem,
  PhotoItem,
  PhotoUploadPayload,
  RestApiCallResult,
  UserSession,
} from '../types';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Placeholder artwork for demo photos. Each composition varies the sun and
// ridge line so the seeded gallery does not read as one repeated image.
const ART_COMPOSITIONS = [
  { sun: { cx: 840, cy: 330, r: 64 }, mirror: false, ridge: 400 },
  { sun: { cx: 330, cy: 250, r: 46 }, mirror: true, ridge: 470 },
  { sun: { cx: 600, cy: 440, r: 96 }, mirror: false, ridge: 520 },
  { sun: { cx: 960, cy: 210, r: 38 }, mirror: true, ridge: 360 },
];

function makeArtSvgDataUrl(
  title: string,
  sky: string,
  horizon: string,
  sun: string,
  variant = title.length
): string {
  const art = ART_COMPOSITIONS[variant % ART_COMPOSITIONS.length];
  const flip = art.mirror ? ' transform="translate(1200 0) scale(-1 1)"' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">
    <title>${escapeXml(title)}</title>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${sky}" />
        <stop offset="1" stop-color="${horizon}" />
      </linearGradient>
    </defs>
    <rect width="1200" height="900" fill="url(#sky)" />
    <circle cx="${art.sun.cx}" cy="${art.sun.cy}" r="${art.sun.r}" fill="${sun}" opacity="0.92" />
    <g${flip}>
      <path d="M0 640 L170 500 L320 590 L520 ${art.ridge} L720 560 L880 470 L1040 540 L1200 480 L1200 900 L0 900 Z" fill="#0b0d12" opacity="0.32" />
      <path d="M0 730 L230 610 L450 700 L690 580 L930 690 L1200 610 L1200 900 L0 900 Z" fill="#0b0d12" opacity="0.58" />
      <path d="M0 820 L280 760 L560 810 L860 750 L1200 800 L1200 900 L0 900 Z" fill="#0b0d12" opacity="0.8" />
    </g>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const SEED_PHOTOS: PhotoItem[] = [
  {
    id: 'photo-karakoram-01',
    title: 'Hunza Valley Dusk',
    description: 'Golden hour over snow-capped Karakoram peaks captured during autumn twilight.',
    s3Key: 'photos/seed/hunza-valley-dusk.svg',
    imageUrl: makeArtSvgDataUrl('Hunza Valley Dusk', '#1d3557', '#457b9d', '#f4a261', 0),
    category: 'Landscape',
    tags: ['hunza', 'mountains', 'landscape', 'cloudvault'],
    fileSize: 412800,
    mimeType: 'image/jpeg',
    likesCount: 14,
    uploaderName: 'Zain (Demo)',
    uploaderEmail: 'i221085@nu.edu.pk',
    createdAt: '2026-11-20T14:22:00.000Z',
  },
  {
    id: 'photo-lahore-02',
    title: 'Badshahi Courtyard Geometry',
    description: 'Warm sandstone arches and crisp architectural symmetry in Old Lahore.',
    s3Key: 'photos/seed/badshahi-courtyard.svg',
    imageUrl: makeArtSvgDataUrl('Badshahi Geometry', '#5f0f40', '#9a031e', '#fb8b24', 2),
    category: 'Architecture',
    tags: ['lahore', 'architecture', 'sandstone', 'cloudvault'],
    fileSize: 528400,
    mimeType: 'image/png',
    likesCount: 21,
    uploaderName: 'Ayesha K.',
    uploaderEmail: 'ayesha@example.edu',
    createdAt: '2026-11-22T09:10:00.000Z',
  },
  {
    id: 'photo-nebula-03',
    title: 'Serverless Horizon',
    description: 'Minimalist night-sky study inspired by distributed cloud clusters.',
    s3Key: 'photos/seed/serverless-horizon.svg',
    imageUrl: makeArtSvgDataUrl('Serverless Horizon', '#0f172a', '#1e293b', '#38bdf8', 3),
    category: 'Minimal',
    tags: ['night', 'minimal', 'cloud', 'cloudvault'],
    fileSize: 289100,
    mimeType: 'image/webp',
    likesCount: 9,
    uploaderName: 'Zain (Demo)',
    uploaderEmail: 'i221085@nu.edu.pk',
    createdAt: '2026-11-25T19:45:00.000Z',
  },
  {
    id: 'photo-forest-04',
    title: 'Margalla Morning Mist',
    description: 'Early trail fog lifting across the foothills after winter rainfall.',
    s3Key: 'photos/seed/margalla-mist.svg',
    imageUrl: makeArtSvgDataUrl('Margalla Morning Mist', '#134e4a', '#0f766e', '#a7f3d0', 1),
    category: 'Nature',
    tags: ['nature', 'forest', 'mist', 'cloudvault'],
    fileSize: 365900,
    mimeType: 'image/jpeg',
    likesCount: 17,
    uploaderName: 'Bilal M.',
    uploaderEmail: 'bilal@example.edu',
    createdAt: '2026-11-27T06:35:00.000Z',
  },
];

const SEED_COMMENTS: CommentItem[] = [
  {
    id: 'cmt-1',
    photoId: 'photo-karakoram-01',
    body: 'Sharp color contrast — stored cleanly via S3 presigned URL.',
    authorName: 'Ayesha K.',
    authorEmail: 'ayesha@example.edu',
    createdAt: '2026-11-21T08:15:00.000Z',
  },
  {
    id: 'cmt-2',
    photoId: 'photo-lahore-02',
    body: 'Great symmetry. Loaded through AppSync GraphQL userPool auth.',
    authorName: 'Zain (Demo)',
    authorEmail: 'i221085@nu.edu.pk',
    createdAt: '2026-11-23T12:40:00.000Z',
  },
];

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  if (typeof FileReader === 'undefined') {
    return Promise.resolve(makeArtSvgDataUrl(file.name, '#1e3a8a', '#4c5fa8', '#f2c46d'));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export class LocalMockBackend implements CloudVaultBackend {
  mode = 'local' as const;
  private session: UserSession | null = null;
  private photos: PhotoItem[] = [...SEED_PHOTOS];
  private comments: CommentItem[] = [...SEED_COMMENTS];
  private pendingUsers = new Map<string, { email: string; name: string }>();
  private logs: CloudWatchLogEntry[] = [
    {
      id: 'cw-boot-1',
      timestamp: new Date().toISOString(),
      logGroup: '/aws/cloudwatch/CloudVault-Operations-Dashboard',
      level: 'INFO',
      event: 'LOCAL_SIMULATOR_READY',
      details: {
        mode: 'local-demo',
        alarms: [
          'CloudVault-RestApi-LambdaErrors: OK',
          'CloudVault-RestApi-5XXErrors: OK',
          'CloudVault-AuthTrigger-Errors: OK',
        ],
      },
    },
  ];

  private logCounter = 1;

  private pushLog(
    logGroup: string,
    level: 'INFO' | 'WARN' | 'ERROR',
    event: string,
    details: Record<string, unknown>
  ): void {
    this.logCounter += 1;
    this.logs.unshift({
      id: `cw-${Date.now()}-${this.logCounter}`,
      timestamp: new Date().toISOString(),
      logGroup,
      level,
      event,
      details,
    });
    if (this.logs.length > 60) {
      this.logs.pop();
    }
  }

  async getCurrentSession(): Promise<UserSession | null> {
    return this.session;
  }

  async signInWithGoogle(): Promise<UserSession> {
    const session: UserSession = {
      sub: 'google-oauth2-1085928374',
      username: 'Google_1085928374',
      email: 'i221085@nu.edu.pk',
      name: 'Zain (Google OAuth)',
      groups: ['Users'],
      isAdmin: false,
      provider: 'Google',
      idTokenPreview: 'demo-cognito-id-token (local-google-session)',
    };
    this.session = session;
    this.pushLog('/aws/lambda/post-authentication', 'INFO', 'USER_ADDED_TO_DEFAULT_GROUP', {
      triggerSource: 'PostAuthentication_Authentication',
      provider: 'Google',
      username: session.username,
      groupName: 'Users',
    });
    return session;
  }

  async signInWithEmail(email: string, _password: string): Promise<UserSession> {
    const normalized = email.trim().toLowerCase();
    const isAdminEmail = normalized.includes('admin');
    const groups = isAdminEmail ? ['Admins', 'Users'] : ['Users'];
    const pending = this.pendingUsers.get(normalized);
    const session: UserSession = {
      sub: `cognito-${normalized.replace(/[^a-z0-9]/g, '').slice(0, 12)}`,
      username: normalized,
      email: normalized,
      name: pending?.name ?? normalized.split('@')[0] ?? 'CloudVault User',
      groups,
      isAdmin: isAdminEmail,
      provider: 'Cognito',
      idTokenPreview: 'demo-cognito-id-token (local-email-session)',
    };
    this.session = session;
    this.pushLog('/aws/lambda/post-authentication', 'INFO', 'COGNITO_EMAIL_LOGIN', {
      email: normalized,
      groups,
    });
    return session;
  }

  async signUpWithEmail(
    email: string,
    _password: string,
    name: string
  ): Promise<{ nextStep: 'CONFIRM_SIGN_UP' | 'DONE' }> {
    const normalized = email.trim().toLowerCase();
    this.pendingUsers.set(normalized, { email: normalized, name: name.trim() || 'New User' });
    this.pushLog('/aws/cognito/user-pool', 'INFO', 'SIGN_UP_PENDING_CONFIRMATION', {
      email: normalized,
    });
    return { nextStep: 'CONFIRM_SIGN_UP' };
  }

  async confirmEmailSignUp(email: string, code: string): Promise<void> {
    if (!code.trim()) {
      throw new Error('Enter any 6-digit demo confirmation code (e.g., 123456).');
    }
    const normalized = email.trim().toLowerCase();
    this.pushLog('/aws/lambda/post-confirmation', 'INFO', 'USER_ADDED_TO_DEFAULT_GROUP', {
      triggerSource: 'PostConfirmation_ConfirmSignUp',
      username: normalized,
      groupName: 'Users',
      emfMetric: 'CloudVault/Auth:AuthGroupAssigned=1',
    });
  }

  async signOutUser(): Promise<void> {
    if (this.session) {
      this.pushLog('/aws/cognito/user-pool', 'INFO', 'USER_SIGNED_OUT', {
        email: this.session.email,
      });
    }
    this.session = null;
  }

  async switchDemoGroup(group: 'Users' | 'Admins'): Promise<UserSession | null> {
    if (!this.session) {
      return null;
    }
    const groups = group === 'Admins' ? ['Admins', 'Users'] : ['Users'];
    this.session = {
      ...this.session,
      groups,
      isAdmin: group === 'Admins',
    };
    this.pushLog('/aws/cognito/groups', 'INFO', 'DEMO_GROUP_SWITCHED', {
      email: this.session.email,
      groups,
    });
    return this.session;
  }

  async listPhotos(): Promise<PhotoItem[]> {
    return [...this.photos].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async uploadPhoto(
    payload: PhotoUploadPayload,
    onProgress?: (percent: number) => void
  ): Promise<PhotoItem> {
    if (!this.session) {
      throw new Error('Sign in to upload photos.');
    }

    const analysisRes = await this.callRestApi('POST', '/photos/analyze', {
      fileName: payload.file.name,
      mimeType: payload.file.type,
      fileSize: payload.file.size,
      category: payload.category,
      title: payload.title,
    });

    if (analysisRes.status >= 400) {
      const err = analysisRes.data as { message?: string };
      throw new Error(err.message ?? 'Photo validation failed.');
    }

    onProgress?.(40);
    const dataUrl = await readFileAsDataUrl(payload.file);
    onProgress?.(100);

    const analysis = analysisRes.data as { suggestedKey: string; suggestedTags: string[] };

    const newPhoto: PhotoItem = {
      id: `photo-${Date.now()}`,
      title: payload.title.trim(),
      description: payload.description.trim(),
      s3Key: analysis.suggestedKey,
      imageUrl: dataUrl,
      category: payload.category,
      tags: analysis.suggestedTags,
      fileSize: payload.file.size,
      mimeType: payload.file.type,
      likesCount: 0,
      uploaderName: this.session.name,
      uploaderEmail: this.session.email,
      createdAt: new Date().toISOString(),
    };

    this.photos.unshift(newPhoto);

    this.pushLog('/aws/s3/cloudVaultPhotos', 'INFO', 'S3_OBJECT_PUT', {
      key: newPhoto.s3Key,
      bytes: newPhoto.fileSize,
      contentType: newPhoto.mimeType,
    });
    this.pushLog('/aws/appsync/cloudvault-graphql', 'INFO', 'MUTATION_CREATE_PHOTO', {
      photoId: newPhoto.id,
      owner: this.session.email,
    });

    return newPhoto;
  }

  async likePhoto(photo: PhotoItem): Promise<PhotoItem> {
    const idx = this.photos.findIndex((p) => p.id === photo.id);
    if (idx === -1) {
      throw new Error('Photo not found.');
    }
    const updated = { ...this.photos[idx], likesCount: this.photos[idx].likesCount + 1 };
    this.photos[idx] = updated;
    this.pushLog('/aws/appsync/cloudvault-graphql', 'INFO', 'MUTATION_UPDATE_PHOTO_LIKES', {
      photoId: photo.id,
      likesCount: updated.likesCount,
    });
    return updated;
  }

  async deletePhoto(photo: PhotoItem): Promise<void> {
    if (!this.session) {
      throw new Error('Sign in required.');
    }
    const isOwner = photo.uploaderEmail === this.session.email;
    if (!isOwner && !this.session.isAdmin) {
      throw new Error('Only the photo owner or members of the Admins group can delete this photo.');
    }
    this.photos = this.photos.filter((p) => p.id !== photo.id);
    this.comments = this.comments.filter((c) => c.photoId !== photo.id);
    this.pushLog('/aws/s3/cloudVaultPhotos', 'INFO', 'S3_OBJECT_DELETED', {
      key: photo.s3Key,
      deletedBy: this.session.email,
      viaAdminRole: this.session.isAdmin && !isOwner,
    });
  }

  async listComments(photoId: string): Promise<CommentItem[]> {
    return this.comments
      .filter((c) => c.photoId === photoId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async addComment(photoId: string, body: string): Promise<CommentItem> {
    if (!this.session) {
      throw new Error('Sign in to comment.');
    }
    const comment: CommentItem = {
      id: `cmt-${Date.now()}`,
      photoId,
      body: body.trim(),
      authorName: this.session.name,
      authorEmail: this.session.email,
      createdAt: new Date().toISOString(),
    };
    this.comments.push(comment);
    this.pushLog('/aws/appsync/cloudvault-graphql', 'INFO', 'MUTATION_CREATE_COMMENT', {
      photoId,
      author: this.session.email,
    });
    return comment;
  }

  async callRestApi(
    method: 'GET' | 'POST',
    path: string,
    body?: Record<string, unknown>
  ): Promise<RestApiCallResult> {
    const start = performance.now();
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;

    const finish = (status: number, data: unknown): RestApiCallResult => {
      const durationMs = Math.max(4, Math.round(performance.now() - start) + 12);
      this.pushLog(
        '/aws/lambda/gallery-rest-api',
        status >= 400 ? 'WARN' : 'INFO',
        `REST_${method}_${normalizedPath.replace(/\W+/g, '_').toUpperCase()}`,
        { status, durationMs, route: normalizedPath }
      );
      return { endpoint: normalizedPath, method, status, durationMs, data };
    };

    if (method === 'GET' && normalizedPath === '/health') {
      return finish(200, {
        status: 'healthy',
        service: 'CloudVault',
        apiType: 'Amazon API Gateway REST + AWS Lambda (Local Simulator)',
        region: 'us-east-1',
        timestamp: new Date().toISOString(),
      });
    }

    if (!this.session) {
      return finish(401, {
        error: 'Unauthorized',
        message: 'Valid Amazon Cognito ID token is required for this operation.',
      });
    }

    if (method === 'GET' && normalizedPath === '/profile') {
      return finish(200, {
        authenticated: true,
        authProvider:
          this.session.provider === 'Google'
            ? 'Amazon Cognito User Pool (Google OAuth Federation)'
            : 'Amazon Cognito User Pool',
        user: {
          sub: this.session.sub,
          username: this.session.username,
          email: this.session.email,
          name: this.session.name,
          groups: this.session.groups,
          role: this.session.isAdmin ? 'Admin' : 'User',
        },
        timestamp: new Date().toISOString(),
      });
    }

    if (method === 'GET' && normalizedPath === '/stats') {
      const totalBytes = this.photos.reduce((sum, p) => sum + p.fileSize, 0);
      return finish(200, {
        bucketConfigured: true,
        totalPhotosInS3: this.photos.length,
        totalStorageBytes: totalBytes,
        totalStorageMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
        freeTierLimitGB: 5,
        queriedBy: this.session.email,
        userGroups: this.session.groups,
        timestamp: new Date().toISOString(),
      });
    }

    if (method === 'POST' && normalizedPath === '/photos/analyze') {
      const fileName = String(body?.fileName ?? '').trim();
      const mimeType = String(body?.mimeType ?? '')
        .trim()
        .toLowerCase();
      const fileSize = Number(body?.fileSize ?? 0);
      const category = String(body?.category ?? 'General').trim();
      const title = String(body?.title ?? fileName).trim();

      if (!fileName || !mimeType || fileSize <= 0) {
        return finish(400, {
          error: 'ValidationError',
          message: 'fileName, mimeType, and positive fileSize are required.',
        });
      }
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return finish(415, {
          error: 'UnsupportedMediaType',
          message: `Unsupported image type "${mimeType}". Allowed: JPEG, PNG, WebP, GIF.`,
        });
      }
      if (fileSize > MAX_UPLOAD_BYTES) {
        return finish(413, {
          error: 'PayloadTooLarge',
          message: `File size ${fileSize} bytes exceeds limit of ${MAX_UPLOAD_BYTES} bytes.`,
        });
      }

      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80);
      const words = `${title} ${category}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3);
      const formatTag = mimeType.split('/')[1] || 'image';
      const suggestedTags = Array.from(new Set([...words, formatTag, 'cloudvault'])).slice(0, 6);

      return finish(200, {
        approved: true,
        suggestedKey: `photos/${this.session.sub}/${Date.now()}-${safeName}`,
        suggestedTags,
        validatedBy: 'CloudVault REST API Lambda',
        uploader: this.session.email,
        maxAllowedBytes: MAX_UPLOAD_BYTES,
        timestamp: new Date().toISOString(),
      });
    }

    if (method === 'GET' && normalizedPath === '/admin/audit') {
      if (!this.session.isAdmin) {
        return finish(403, {
          error: 'Forbidden',
          message: 'Admin privileges required. User must belong to the Cognito "Admins" group.',
          currentGroups: this.session.groups,
        });
      }
      return finish(200, {
        authorizedAs: 'Admins',
        adminUser: this.session.email,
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

    return finish(404, {
      error: 'NotFound',
      message: `No route matched ${method} ${normalizedPath}`,
    });
  }

  getCloudWatchLogs(): CloudWatchLogEntry[] {
    return [...this.logs];
  }
}

export const localMockBackend = new LocalMockBackend();
