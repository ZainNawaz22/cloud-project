import { defineBackend } from '@aws-amplify/backend';
import { Duration, Stack } from 'aws-cdk-lib';
import {
  AuthorizationType,
  CognitoUserPoolsAuthorizer,
  Cors,
  LambdaIntegration,
  RestApi,
} from 'aws-cdk-lib/aws-apigateway';
import {
  Alarm,
  ComparisonOperator,
  Dashboard,
  GraphWidget,
  Metric,
  TreatMissingData,
} from 'aws-cdk-lib/aws-cloudwatch';
import { Function as LambdaFunction } from 'aws-cdk-lib/aws-lambda';
import { auth } from './auth/resource';
import { postConfirmation } from './auth/post-confirmation/resource';
import { postAuthentication } from './auth/post-authentication/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { galleryRestApi } from './functions/gallery-rest-api/resource';

const backend = defineBackend({
  auth,
  postConfirmation,
  postAuthentication,
  data,
  storage,
  galleryRestApi,
});

// ---------------------------------------------------------------------------
// 1. Grant REST API Lambda least-privilege read access to the S3 photo bucket
// ---------------------------------------------------------------------------
const s3Bucket = backend.storage.resources.bucket;
const restLambda = backend.galleryRestApi.resources.lambda as LambdaFunction;
s3Bucket.grantRead(restLambda);
restLambda.addEnvironment('STORAGE_BUCKET_NAME', s3Bucket.bucketName);

// ---------------------------------------------------------------------------
// 2. Amazon API Gateway REST API with Cognito User Pool Authorizer
// ---------------------------------------------------------------------------
const apiStack = backend.createStack('rest-api-stack');

const restApi = new RestApi(apiStack, 'CloudVaultRestApi', {
  restApiName: 'galleryRestApi',
  description:
    'Cognito-protected REST API for CloudVault profile, stats, analysis, and admin audit',
  deploy: true,
  deployOptions: {
    stageName: 'prod',
    metricsEnabled: true,
    throttlingBurstLimit: 50,
    throttlingRateLimit: 25,
  },
  defaultCorsPreflightOptions: {
    allowOrigins: Cors.ALL_ORIGINS,
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Amz-Date', 'X-Api-Key'],
  },
});

const cognitoAuthorizer = new CognitoUserPoolsAuthorizer(apiStack, 'CognitoAuthorizer', {
  cognitoUserPools: [backend.auth.resources.userPool],
  authorizerName: 'CloudVaultCognitoAuthorizer',
});

const lambdaIntegration = new LambdaIntegration(restLambda);

const cognitoMethodOptions = {
  authorizationType: AuthorizationType.COGNITO,
  authorizer: cognitoAuthorizer,
};

// Public health check
const healthResource = restApi.root.addResource('health');
healthResource.addMethod('GET', lambdaIntegration);

// Cognito-protected endpoints
const profileResource = restApi.root.addResource('profile');
profileResource.addMethod('GET', lambdaIntegration, cognitoMethodOptions);

const statsResource = restApi.root.addResource('stats');
statsResource.addMethod('GET', lambdaIntegration, cognitoMethodOptions);

const photosResource = restApi.root.addResource('photos');
const analyzeResource = photosResource.addResource('analyze');
analyzeResource.addMethod('POST', lambdaIntegration, cognitoMethodOptions);

const adminResource = restApi.root.addResource('admin');
const auditResource = adminResource.addResource('audit');
auditResource.addMethod('GET', lambdaIntegration, cognitoMethodOptions);

// ---------------------------------------------------------------------------
// 3. Amazon CloudWatch Monitoring (Dashboard + 3 Free-Tier Alarms)
// ---------------------------------------------------------------------------
const monitoringStack = backend.createStack('monitoring-stack');
const postConfirmationLambda = backend.postConfirmation.resources.lambda;
const postAuthenticationLambda = backend.postAuthentication.resources.lambda;

const restLambdaErrorsAlarm = new Alarm(monitoringStack, 'RestApiLambdaErrorsAlarm', {
  alarmName: 'CloudVault-RestApi-LambdaErrors',
  alarmDescription: 'Triggers when gallery-rest-api Lambda records 1 or more errors in 5 minutes',
  metric: restLambda.metricErrors({ period: Duration.minutes(5) }),
  threshold: 1,
  evaluationPeriods: 1,
  comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
  treatMissingData: TreatMissingData.NOT_BREACHING,
});

const restApi5xxAlarm = new Alarm(monitoringStack, 'RestApi5xxErrorsAlarm', {
  alarmName: 'CloudVault-RestApi-5XXErrors',
  alarmDescription: 'Triggers when API Gateway returns 5XX server errors',
  metric: restApi.metricServerError({ period: Duration.minutes(5) }),
  threshold: 1,
  evaluationPeriods: 1,
  comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
  treatMissingData: TreatMissingData.NOT_BREACHING,
});

const authTriggerErrorsAlarm = new Alarm(monitoringStack, 'AuthTriggerErrorsAlarm', {
  alarmName: 'CloudVault-AuthTrigger-Errors',
  alarmDescription: 'Triggers when the Cognito Post Confirmation Lambda trigger fails',
  metric: postConfirmationLambda.metricErrors({ period: Duration.minutes(5) }),
  threshold: 1,
  evaluationPeriods: 1,
  comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
  treatMissingData: TreatMissingData.NOT_BREACHING,
});

const dashboard = new Dashboard(monitoringStack, 'CloudVaultOperationsDashboard', {
  dashboardName: 'CloudVault-Operations-Dashboard',
});

dashboard.addWidgets(
  new GraphWidget({
    title: 'Lambda Invocations (REST & Cognito Triggers)',
    width: 12,
    left: [
      restLambda.metricInvocations({ label: 'REST API Lambda' }),
      postConfirmationLambda.metricInvocations({ label: 'Post Confirmation Trigger' }),
      postAuthenticationLambda.metricInvocations({ label: 'Post Authentication Trigger' }),
    ],
  }),
  new GraphWidget({
    title: 'Lambda Errors & Duration (ms)',
    width: 12,
    left: [
      restLambda.metricErrors({ label: 'REST API Errors' }),
      postConfirmationLambda.metricErrors({ label: 'Post Confirmation Errors' }),
    ],
    right: [restLambda.metricDuration({ statistic: 'p95', label: 'REST API p95 Duration' })],
  }),
  new GraphWidget({
    title: 'API Gateway Traffic & Errors',
    width: 12,
    left: [
      restApi.metricCount({ label: 'Total Requests' }),
      restApi.metricClientError({ label: '4XX Client Errors' }),
      restApi.metricServerError({ label: '5XX Server Errors' }),
    ],
    right: [restApi.metricLatency({ statistic: 'p95', label: 'p95 Latency (ms)' })],
  }),
  new GraphWidget({
    title: 'Custom Application Metrics (EMF)',
    width: 12,
    left: [
      new Metric({
        namespace: 'CloudVault/RestApi',
        metricName: 'PhotoUploadAnalyzed',
        dimensionsMap: { Route: '/photos/analyze' },
        statistic: 'Sum',
        label: 'Photos Analyzed',
      }),
      new Metric({
        namespace: 'CloudVault/Auth',
        metricName: 'AuthGroupAssigned',
        dimensionsMap: { TriggerSource: 'PostConfirmation_ConfirmSignUp', GroupName: 'Users' },
        statistic: 'Sum',
        label: 'Auto-Assigned Users',
      }),
    ],
  })
);

// ---------------------------------------------------------------------------
// 4. Export REST API & Monitoring outputs for frontend amplify_outputs.json
// ---------------------------------------------------------------------------
backend.addOutput({
  custom: {
    API: {
      galleryRestApi: {
        endpoint: restApi.url,
        region: Stack.of(restApi).region,
        apiName: restApi.restApiName,
      },
    },
    Monitoring: {
      dashboardName: dashboard.dashboardName,
      alarms: [
        restLambdaErrorsAlarm.alarmName,
        restApi5xxAlarm.alarmName,
        authTriggerErrorsAlarm.alarmName,
      ],
    },
  },
});
