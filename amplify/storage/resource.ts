import { defineStorage } from '@aws-amplify/backend';

/**
 * Amazon S3 bucket for CloudVault photo uploads.
 * Signed-in users can upload and view shared gallery images, manage their own
 * private uploads, and Admins can moderate or remove any object.
 *
 * The identity pool maps each Cognito group member to that group's IAM role
 * rather than the default authenticated role. The auth triggers put every new
 * user in `Users`, so `allow.authenticated` alone never reaches them and the
 * `Users` group needs its own rule.
 */
export const storage = defineStorage({
  name: 'cloudVaultPhotos',
  access: (allow) => ({
    'photos/*': [
      allow.authenticated.to(['read', 'write']),
      allow.groups(['Users']).to(['read', 'write']),
      allow.groups(['Admins']).to(['read', 'write', 'delete']),
    ],
    'private/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete']),
      allow.groups(['Admins']).to(['read', 'delete']),
    ],
  }),
});
