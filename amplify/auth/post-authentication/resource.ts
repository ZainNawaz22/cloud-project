import { defineFunction } from '@aws-amplify/backend';

export const postAuthentication = defineFunction({
  name: 'post-authentication',
  environment: {
    DEFAULT_GROUP: 'Users',
  },
  resourceGroupName: 'auth',
});
