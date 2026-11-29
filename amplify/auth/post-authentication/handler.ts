import type { PostAuthenticationTriggerEvent } from 'aws-lambda';
import type { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { assignUserToDefaultGroup } from '../group-assignment';

/**
 * Amazon Cognito does not invoke PostConfirmation for federated OAuth providers
 * such as Google Sign-In. This PostAuthentication trigger ensures federated users
 * are automatically placed in the default `Users` group on their first sign-in,
 * while preserving existing memberships (for example, users promoted to `Admins`).
 */
export async function handlePostAuthentication(
  event: PostAuthenticationTriggerEvent,
  client?: Pick<CognitoIdentityProviderClient, 'send'>
): Promise<PostAuthenticationTriggerEvent> {
  const defaultGroup = process.env.DEFAULT_GROUP || 'Users';

  await assignUserToDefaultGroup(
    {
      userPoolId: event.userPoolId,
      username: event.userName,
      defaultGroup,
      triggerSource: event.triggerSource,
      skipIfAlreadyInGroup: true,
    },
    client
  );

  return event;
}

export const handler = async (
  event: PostAuthenticationTriggerEvent
): Promise<PostAuthenticationTriggerEvent> => {
  return handlePostAuthentication(event);
};
