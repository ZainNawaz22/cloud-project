import { configureAmplifyRuntime } from '../config/amplifyConfig';
import type { CloudVaultBackend } from '../types';
import { awsBackend } from './awsBackend';
import { localMockBackend } from './localMockBackend';

export function getBackendClient(): CloudVaultBackend {
  const runtime = configureAmplifyRuntime();
  return runtime.mode === 'aws' ? awsBackend : localMockBackend;
}
