import {
  AdminAddUserToGroupCommand,
  AdminListGroupsForUserCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';

export interface GroupAssignmentInput {
  userPoolId: string;
  username: string;
  defaultGroup: string;
  triggerSource: string;
  skipIfAlreadyInGroup?: boolean;
}

export interface GroupAssignmentResult {
  action: 'assigned' | 'skipped_existing_group' | 'skipped_trigger';
  groupName?: string;
  existingGroups?: string[];
}

const defaultCognitoClient = new CognitoIdentityProviderClient({});

function emitCloudWatchMetric(metricName: string, triggerSource: string, groupName: string): void {
  // CloudWatch Embedded Metric Format (EMF) automatically publishes custom metrics from Lambda logs.
  const emfPayload = {
    _aws: {
      Timestamp: Date.now(),
      CloudWatchMetrics: [
        {
          Namespace: 'CloudVault/Auth',
          Dimensions: [['TriggerSource', 'GroupName']],
          Metrics: [{ Name: metricName, Unit: 'Count' }],
        },
      ],
    },
    TriggerSource: triggerSource,
    GroupName: groupName,
    [metricName]: 1,
  };
  console.info(JSON.stringify(emfPayload));
}

export async function assignUserToDefaultGroup(
  input: GroupAssignmentInput,
  client: Pick<CognitoIdentityProviderClient, 'send'> = defaultCognitoClient
): Promise<GroupAssignmentResult> {
  const { userPoolId, username, defaultGroup, triggerSource, skipIfAlreadyInGroup = false } = input;

  if (skipIfAlreadyInGroup) {
    const existing = await client.send(
      new AdminListGroupsForUserCommand({
        UserPoolId: userPoolId,
        Username: username,
      })
    );
    const existingGroupNames = (existing.Groups ?? [])
      .map((g) => g.GroupName)
      .filter((name): name is string => Boolean(name));

    if (existingGroupNames.length > 0) {
      console.info(
        JSON.stringify({
          level: 'INFO',
          event: 'GROUP_ASSIGNMENT_SKIPPED',
          triggerSource,
          username,
          existingGroups: existingGroupNames,
        })
      );
      return {
        action: 'skipped_existing_group',
        existingGroups: existingGroupNames,
      };
    }
  }

  await client.send(
    new AdminAddUserToGroupCommand({
      UserPoolId: userPoolId,
      Username: username,
      GroupName: defaultGroup,
    })
  );

  emitCloudWatchMetric('AuthGroupAssigned', triggerSource, defaultGroup);

  console.info(
    JSON.stringify({
      level: 'INFO',
      event: 'USER_ADDED_TO_DEFAULT_GROUP',
      triggerSource,
      username,
      groupName: defaultGroup,
    })
  );

  return {
    action: 'assigned',
    groupName: defaultGroup,
  };
}
