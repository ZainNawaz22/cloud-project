import {
  confirmSignUp,
  fetchAuthSession,
  getCurrentUser,
  signIn,
  signInWithRedirect,
  signOut,
  signUp,
} from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import { getUrl, remove, uploadData } from 'aws-amplify/storage';
import type { Schema } from '../../amplify/data/resource';
import { configureAmplifyRuntime } from '../config/amplifyConfig';
import type {
  AnalyzeRestResponse,
  CloudVaultBackend,
  CloudWatchLogEntry,
  CommentItem,
  PhotoItem,
  PhotoUploadPayload,
  RestApiCallResult,
  UserSession,
} from '../types';

let dataClient: ReturnType<typeof generateClient<Schema>> | null = null;
const clientLogs: CloudWatchLogEntry[] = [];
let clientLogCounter = 0;

function recordClientEvent(
  logGroup: string,
  level: 'INFO' | 'WARN' | 'ERROR',
  event: string,
  details: Record<string, unknown>
): void {
  clientLogCounter += 1;
  clientLogs.unshift({
    id: `cw-aws-${Date.now()}-${clientLogCounter}`,
    timestamp: new Date().toISOString(),
    logGroup,
    level,
    event,
    details,
  });
  if (clientLogs.length > 50) {
    clientLogs.pop();
  }
}

function getDataClient() {
  if (!dataClient) {
    dataClient = generateClient<Schema>({ authMode: 'userPool' });
  }
  return dataClient;
}

function extractGroups(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map(String);
  }
  if (typeof raw === 'string') {
    return raw.split(/[,\s]+/).filter(Boolean);
  }
  return [];
}

async function resolveSession(): Promise<UserSession | null> {
  try {
    const user = await getCurrentUser();
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken;
    const payload = idToken?.payload ?? {};
    const groups = extractGroups(payload['cognito:groups']);
    const email = String(payload.email ?? user.signInDetails?.loginId ?? user.username);
    const name = String(payload.name ?? email.split('@')[0] ?? 'CloudVault User');
    const identities = payload.identities;
    const isGoogle =
      Array.isArray(identities) &&
      identities.some(
        (id) =>
          typeof id === 'object' &&
          id !== null &&
          (id as { providerName?: string }).providerName === 'Google'
      );
    const tokenString = idToken?.toString() ?? '';

    return {
      sub: String(payload.sub ?? user.userId),
      username: user.username,
      email,
      name,
      groups,
      isAdmin: groups.includes('Admins'),
      provider: isGoogle ? 'Google' : 'Cognito',
      idTokenPreview: tokenString ? `${tokenString.slice(0, 28)}...${tokenString.slice(-12)}` : '',
    };
  } catch {
    return null;
  }
}

async function invokeRestApi(
  method: 'GET' | 'POST',
  path: string,
  body?: Record<string, unknown>
): Promise<RestApiCallResult> {
  const runtime = configureAmplifyRuntime();
  if (!runtime.restApiEndpoint) {
    throw new Error('REST API endpoint is missing from amplify_outputs.json.');
  }

  const base = runtime.restApiEndpoint.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${base}${normalizedPath}`;

  const session = await fetchAuthSession();
  const idToken = session.tokens?.idToken?.toString();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (idToken && normalizedPath !== '/health') {
    headers.Authorization = idToken;
  }

  const start = performance.now();
  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const durationMs = Math.round(performance.now() - start);

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = { rawStatus: response.statusText };
  }

  recordClientEvent(
    '/aws/lambda/gallery-rest-api',
    response.ok ? 'INFO' : 'WARN',
    `${method} ${normalizedPath}`,
    { status: response.status, durationMs }
  );

  return {
    endpoint: normalizedPath,
    method,
    status: response.status,
    durationMs,
    data,
  };
}

export const awsBackend: CloudVaultBackend = {
  mode: 'aws',

  getCurrentSession: resolveSession,

  async signInWithGoogle() {
    await signInWithRedirect({ provider: 'Google' });
    return null;
  },

  async signInWithEmail(email: string, password: string) {
    await signIn({ username: email, password });
    const session = await resolveSession();
    if (!session) {
      throw new Error('Sign-in succeeded, but user session could not be loaded.');
    }
    recordClientEvent('/aws/lambda/post-authentication', 'INFO', 'COGNITO_SIGN_IN', {
      email: session.email,
      groups: session.groups,
    });
    return session;
  },

  async signUpWithEmail(email: string, password: string, name: string) {
    const result = await signUp({
      username: email,
      password,
      options: {
        userAttributes: {
          email,
          name,
        },
      },
    });
    return {
      nextStep: result.isSignUpComplete ? 'DONE' : 'CONFIRM_SIGN_UP',
    };
  },

  async confirmEmailSignUp(email: string, code: string) {
    await confirmSignUp({
      username: email,
      confirmationCode: code,
    });
    recordClientEvent('/aws/lambda/post-confirmation', 'INFO', 'POST_CONFIRMATION_TRIGGERED', {
      email,
      defaultGroup: 'Users',
    });
  },

  async signOutUser() {
    await signOut();
  },

  async listPhotos(): Promise<PhotoItem[]> {
    const client = getDataClient();
    const { data, errors } = await client.models.Photo.list();
    if (errors?.length) {
      throw new Error(errors.map((e) => e.message).join('; '));
    }

    const hydrated = await Promise.all(
      (data ?? []).map(async (item) => {
        let imageUrl = '';
        try {
          const urlRes = await getUrl({ path: item.s3Key });
          imageUrl = urlRes.url.toString();
        } catch {
          imageUrl = '';
        }

        return {
          id: item.id,
          title: item.title,
          description: item.description ?? '',
          s3Key: item.s3Key,
          imageUrl,
          category: item.category,
          tags: (item.tags ?? []).filter((t): t is string => Boolean(t)),
          fileSize: item.fileSize,
          mimeType: item.mimeType,
          likesCount: item.likesCount ?? 0,
          uploaderName: item.uploaderName,
          uploaderEmail: item.uploaderEmail,
          createdAt: item.createdAt,
        } satisfies PhotoItem;
      })
    );

    return hydrated.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async uploadPhoto(
    payload: PhotoUploadPayload,
    onProgress?: (percent: number) => void
  ): Promise<PhotoItem> {
    const session = await resolveSession();
    if (!session) {
      throw new Error('You must sign in before uploading photos.');
    }

    // 1. Validate & analyze photo metadata via the Cognito-protected REST API
    const analyzeRes = await invokeRestApi('POST', '/photos/analyze', {
      fileName: payload.file.name,
      mimeType: payload.file.type,
      fileSize: payload.file.size,
      category: payload.category,
      title: payload.title,
    });

    if (analyzeRes.status >= 400) {
      const errBody = analyzeRes.data as { message?: string };
      throw new Error(errBody.message ?? 'REST API rejected the photo upload metadata.');
    }

    const analysis = analyzeRes.data as AnalyzeRestResponse;
    const s3Key = analysis.suggestedKey;

    // 2. Upload image binary directly to Amazon S3 via Amplify Storage
    const task = uploadData({
      path: s3Key,
      data: payload.file,
      options: {
        contentType: payload.file.type,
        onProgress: ({ transferredBytes, totalBytes }) => {
          if (totalBytes && onProgress) {
            onProgress(Math.round((transferredBytes / totalBytes) * 100));
          }
        },
      },
    });
    await task.result;

    // 3. Persist photo metadata via AWS AppSync GraphQL API
    const client = getDataClient();
    const { data, errors } = await client.models.Photo.create({
      title: payload.title,
      description: payload.description,
      s3Key,
      category: payload.category,
      tags: analysis.suggestedTags,
      fileSize: payload.file.size,
      mimeType: payload.file.type,
      likesCount: 0,
      uploaderName: session.name,
      uploaderEmail: session.email,
    });

    if (errors?.length || !data) {
      throw new Error(errors?.map((e) => e.message).join('; ') ?? 'Failed to save photo metadata.');
    }

    const urlResult = await getUrl({ path: s3Key });
    recordClientEvent('/aws/appsync/cloudvault-graphql', 'INFO', 'PHOTO_CREATED', {
      photoId: data.id,
      s3Key,
    });

    return {
      id: data.id,
      title: data.title,
      description: data.description ?? '',
      s3Key: data.s3Key,
      imageUrl: urlResult.url.toString(),
      category: data.category,
      tags: (data.tags ?? []).filter((t): t is string => Boolean(t)),
      fileSize: data.fileSize,
      mimeType: data.mimeType,
      likesCount: data.likesCount ?? 0,
      uploaderName: data.uploaderName,
      uploaderEmail: data.uploaderEmail,
      createdAt: data.createdAt,
    };
  },

  async likePhoto(photo: PhotoItem): Promise<PhotoItem> {
    const client = getDataClient();
    const nextLikes = photo.likesCount + 1;
    const { errors } = await client.models.Photo.update({
      id: photo.id,
      likesCount: nextLikes,
    });
    if (errors?.length) {
      throw new Error(errors.map((e) => e.message).join('; '));
    }
    return { ...photo, likesCount: nextLikes };
  },

  async deletePhoto(photo: PhotoItem): Promise<void> {
    const client = getDataClient();
    await remove({ path: photo.s3Key });
    const { errors } = await client.models.Photo.delete({ id: photo.id });
    if (errors?.length) {
      throw new Error(errors.map((e) => e.message).join('; '));
    }
    recordClientEvent('/aws/appsync/cloudvault-graphql', 'INFO', 'PHOTO_DELETED', {
      photoId: photo.id,
      s3Key: photo.s3Key,
    });
  },

  async listComments(photoId: string): Promise<CommentItem[]> {
    const client = getDataClient();
    const { data, errors } = await client.models.Comment.list({
      filter: { photoId: { eq: photoId } },
    });
    if (errors?.length) {
      throw new Error(errors.map((e) => e.message).join('; '));
    }
    return (data ?? [])
      .map((item) => ({
        id: item.id,
        photoId: item.photoId,
        body: item.body,
        authorName: item.authorName,
        authorEmail: item.authorEmail,
        createdAt: item.createdAt,
      }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async addComment(photoId: string, body: string): Promise<CommentItem> {
    const session = await resolveSession();
    if (!session) {
      throw new Error('Sign in to post comments.');
    }
    const client = getDataClient();
    const { data, errors } = await client.models.Comment.create({
      photoId,
      body,
      authorName: session.name,
      authorEmail: session.email,
    });
    if (errors?.length || !data) {
      throw new Error(errors?.map((e) => e.message).join('; ') ?? 'Failed to add comment.');
    }
    return {
      id: data.id,
      photoId: data.photoId,
      body: data.body,
      authorName: data.authorName,
      authorEmail: data.authorEmail,
      createdAt: data.createdAt,
    };
  },

  callRestApi: invokeRestApi,

  getCloudWatchLogs(): CloudWatchLogEntry[] {
    return [...clientLogs];
  },
};
