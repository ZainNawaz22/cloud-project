import { describe, expect, it, vi } from 'vitest';
import type { PostConfirmationTriggerEvent } from 'aws-lambda';
import { AdminAddUserToGroupCommand } from '@aws-sdk/client-cognito-identity-provider';
import { handlePostConfirmation } from '../amplify/auth/post-confirmation/handler';

function buildEvent(
  triggerSource: PostConfirmationTriggerEvent['triggerSource']
): PostConfirmationTriggerEvent {
  return {
    version: '1',
    region: 'us-east-1',
    userPoolId: 'us-east-1_TestPool123',
    userName: 'student@nu.edu.pk',
    callerContext: { awsSdkVersion: '1', clientId: 'test-client' },
    triggerSource,
    request: {
      userAttributes: {
        sub: 'user-sub-123',
        email: 'student@nu.edu.pk',
      },
    },
    response: {},
  };
}

describe('Post Confirmation Cognito Lambda Trigger', () => {
  it('assigns every newly confirmed user to the default Users group', async () => {
    const send = vi.fn().mockResolvedValue({});
    const event = buildEvent('PostConfirmation_ConfirmSignUp');

    const returned = await handlePostConfirmation(event, { send });

    expect(returned).toBe(event);
    expect(send).toHaveBeenCalledTimes(1);
    const command = send.mock.calls[0][0];
    expect(command).toBeInstanceOf(AdminAddUserToGroupCommand);
    expect(command.input).toEqual({
      UserPoolId: 'us-east-1_TestPool123',
      Username: 'student@nu.edu.pk',
      GroupName: 'Users',
    });
  });

  it('ignores password reset confirmations without mutating group membership', async () => {
    const send = vi.fn().mockResolvedValue({});
    const event = buildEvent('PostConfirmation_ConfirmForgotPassword');

    const returned = await handlePostConfirmation(event, { send });

    expect(returned).toBe(event);
    expect(send).not.toHaveBeenCalled();
  });
});
