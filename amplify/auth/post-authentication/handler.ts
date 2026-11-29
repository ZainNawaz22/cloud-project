import type { PostAuthenticationTriggerEvent } from 'aws-lambda';
import type { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { assignUserToDefaultGroup } from '../group-assignment';

/**
 * Cognito invokes PostConfirmation when a Google user first signs in and
 * PostAuthentication on subsequent sign-ins. This trigger assigns `Users` to
 * accounts without group memberships and preserves existing memberships.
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
