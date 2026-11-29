import { describe, expect, it, vi } from 'vitest';
import type { PostAuthenticationTriggerEvent } from 'aws-lambda';
import {
  AdminAddUserToGroupCommand,
  AdminListGroupsForUserCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { handlePostAuthentication } from '../amplify/auth/post-authentication/handler';

function buildPostAuthEvent(userName: string): PostAuthenticationTriggerEvent {
  return {
    version: '1',
    region: 'us-east-1',
    userPoolId: 'us-east-1_TestPool123',
    userName,
    callerContext: { awsSdkVersion: '1', clientId: 'test-client' },
    triggerSource: 'PostAuthentication_Authentication',
    request: {
      userAttributes: {
        sub: 'google-sub-999',
        email: 'i221085@nu.edu.pk',
      },
      newDeviceUsed: false,
    },
    response: {},
  };
}

describe('Post Authentication Cognito Trigger (Google OAuth Federated Users)', () => {
  it('assigns a first-time Google federated user with no groups into Users', async () => {
    const send = vi.fn().mockResolvedValueOnce({ Groups: [] }).mockResolvedValueOnce({});
    const event = buildPostAuthEvent('Google_1085928374');

    const result = await handlePostAuthentication(event, { send });

    expect(result).toBe(event);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][0]).toBeInstanceOf(AdminListGroupsForUserCommand);
    expect(send.mock.calls[1][0]).toBeInstanceOf(AdminAddUserToGroupCommand);
    expect(send.mock.calls[1][0].input.GroupName).toBe('Users');
  });

  it('does not overwrite or duplicate groups for existing Admins', async () => {
    const send = vi.fn().mockResolvedValueOnce({
      Groups: [{ GroupName: 'Admins' }],
    });
    const event = buildPostAuthEvent('Google_admin_01');

    const result = await handlePostAuthentication(event, { send });

    expect(result).toBe(event);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toBeInstanceOf(AdminListGroupsForUserCommand);
  });
});
