import { defineFunction } from '@aws-amplify/backend';

export const galleryRestApi = defineFunction({
  name: 'gallery-rest-api',
  entry: './handler.ts',
  timeoutSeconds: 15,
  memoryMB: 256,
  environment: {
    APP_NAME: 'CloudVault',
    MAX_UPLOAD_BYTES: '10485760',
  },
});
