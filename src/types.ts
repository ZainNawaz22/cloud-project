export type BackendMode = 'aws' | 'local';

export type AppView = 'gallery' | 'apis' | 'monitoring';

export interface UserSession {
  sub: string;
  username: string;
  email: string;
  name: string;
  groups: string[];
  isAdmin: boolean;
  provider: 'Google' | 'Cognito';
  idTokenPreview: string;
}

export interface PhotoItem {
  id: string;
  title: string;
  description: string;
  s3Key: string;
  imageUrl: string;
  category: string;
  tags: string[];
  fileSize: number;
  mimeType: string;
  likesCount: number;
  uploaderName: string;
  uploaderEmail: string;
  owner?: string;
  createdAt: string;
}

export interface CommentItem {
  id: string;
  photoId: string;
  body: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
}

export interface RestApiCallResult {
  endpoint: string;
  method: 'GET' | 'POST';
  status: number;
  durationMs: number;
  data: unknown;
}

export interface CloudWatchLogEntry {
  id: string;
  timestamp: string;
  logGroup: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  event: string;
  details: Record<string, unknown>;
}

export interface PhotoUploadPayload {
  file: File;
  title: string;
  description: string;
  category: string;
}

export interface AnalyzeRestResponse {
  approved: boolean;
  suggestedKey: string;
  suggestedTags: string[];
  validatedBy: string;
  uploader: string;
  maxAllowedBytes: number;
  timestamp: string;
}

export interface CloudVaultBackend {
  mode: BackendMode;
  getCurrentSession: () => Promise<UserSession | null>;
  signInWithGoogle: () => Promise<UserSession | null>;
  signInWithEmail: (email: string, password: string) => Promise<UserSession>;
  signUpWithEmail: (
    email: string,
    password: string,
    name: string
  ) => Promise<{ nextStep: 'CONFIRM_SIGN_UP' | 'DONE' }>;
  confirmEmailSignUp: (email: string, code: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  switchDemoGroup?: (group: 'Users' | 'Admins') => Promise<UserSession | null>;
  listPhotos: () => Promise<PhotoItem[]>;
  uploadPhoto: (
    payload: PhotoUploadPayload,
    onProgress?: (percent: number) => void
  ) => Promise<PhotoItem>;
  likePhoto: (photo: PhotoItem) => Promise<PhotoItem>;
  deletePhoto: (photo: PhotoItem) => Promise<void>;
  listComments: (photoId: string) => Promise<CommentItem[]>;
  addComment: (photoId: string, body: string) => Promise<CommentItem>;
  callRestApi: (
    method: 'GET' | 'POST',
    path: string,
    body?: Record<string, unknown>
  ) => Promise<RestApiCallResult>;
  getCloudWatchLogs: () => CloudWatchLogEntry[];
}
