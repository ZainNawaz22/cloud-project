import type { PostConfirmationTriggerEvent } from 'aws-lambda';
import type { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { assignUserToDefaultGroup } from '../group-assignment';

export async function handlePostConfirmation(
  event: PostConfirmationTriggerEvent,
  client?: Pick<CognitoIdentityProviderClient, 'send'>
): Promise<PostConfirmationTriggerEvent> {
  // Only assign default group on initial sign-up confirmation, not password resets.
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') {
    console.info(
      JSON.stringify({
        level: 'INFO',
        event: 'POST_CONFIRMATION_IGNORED',
        triggerSource: event.triggerSource,
        username: event.userName,
      })
    );
    return event;
  }

  const defaultGroup = process.env.DEFAULT_GROUP || 'Users';

  await assignUserToDefaultGroup(
    {
      userPoolId: event.userPoolId,
      username: event.userName,
      defaultGroup,
      triggerSource: event.triggerSource,
    },
    client
  );

  return event;
}

export const handler = async (
  event: PostConfirmationTriggerEvent
): Promise<PostConfirmationTriggerEvent> => {
  return handlePostConfirmation(event);
};
