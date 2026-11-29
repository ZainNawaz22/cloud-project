import { defineStorage } from '@aws-amplify/backend';

/**
 * Amazon S3 bucket for CloudVault photo uploads.
 * Signed-in users can upload and view shared gallery images, manage their own
 * private uploads, and Admins can moderate or remove any object.
 */
export const storage = defineStorage({
  name: 'cloudVaultPhotos',
  access: (allow) => ({
    'photos/*': [
      allow.authenticated.to(['read', 'write']),
      allow.groups(['Admins']).to(['read', 'write', 'delete']),
    ],
    'private/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete']),
      allow.groups(['Admins']).to(['read', 'delete']),
    ],
  }),
});
