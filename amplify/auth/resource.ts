import { defineAuth, secret } from '@aws-amplify/backend';
import { postConfirmation } from './post-confirmation/resource';
import { postAuthentication } from './post-authentication/resource';

const callbackUrls = ['http://localhost:5173/'];
const logoutUrls = ['http://localhost:5173/'];

if (process.env.AMPLIFY_APP_URL) {
  const normalizedUrl = process.env.AMPLIFY_APP_URL.endsWith('/')
    ? process.env.AMPLIFY_APP_URL
    : `${process.env.AMPLIFY_APP_URL}/`;
  callbackUrls.push(normalizedUrl);
  logoutUrls.push(normalizedUrl);
}

/**
 * Amazon Cognito Authentication configuration:
 * - Sign in with Google (OAuth 2.0 external IdP via Cognito Hosted UI)
 * - Email + password sign-in fallback
 * - Two Cognito Groups: Admins and Users
 * - Post Confirmation Lambda trigger adds new email users to default `Users` group
 * - Post Authentication Lambda trigger adds first-time Google federated users to `Users`
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      google: {
        clientId: secret('GOOGLE_CLIENT_ID'),
        clientSecret: secret('GOOGLE_CLIENT_SECRET'),
        scopes: ['email', 'profile', 'openid'],
        attributeMapping: {
          email: 'email',
          fullname: 'name',
          profilePicture: 'picture',
        },
      },
      callbackUrls,
      logoutUrls,
    },
  },
  groups: ['Admins', 'Users'],
  triggers: {
    postConfirmation,
    postAuthentication,
  },
  access: (allow) => [
    allow.resource(postConfirmation).to(['addUserToGroup']),
    allow.resource(postAuthentication).to(['listGroupsForUser', 'addUserToGroup']),
  ],
});
