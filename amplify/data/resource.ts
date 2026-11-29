import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

/**
 * AWS AppSync GraphQL API schema backed by Amazon DynamoDB.
 * Every operation is protected by Amazon Cognito User Pool authentication,
 * with owner-level write permissions and Admins group moderation privileges.
 */
const schema = a.schema({
  Photo: a
    .model({
      title: a.string().required(),
      description: a.string(),
      s3Key: a.string().required(),
      category: a.string().required(),
      tags: a.string().array(),
      fileSize: a.integer().required(),
      mimeType: a.string().required(),
      likesCount: a.integer().default(0),
      uploaderName: a.string().required(),
      uploaderEmail: a.string().required(),
      comments: a.hasMany('Comment', 'photoId'),
    })
    .authorization((allow) => [
      allow.authenticated().to(['read', 'create']),
      allow.owner().to(['read', 'update', 'delete']),
      allow.groups(['Admins']).to(['read', 'create', 'update', 'delete']),
    ]),

  Comment: a
    .model({
      photoId: a.id().required(),
      photo: a.belongsTo('Photo', 'photoId'),
      body: a.string().required(),
      authorName: a.string().required(),
      authorEmail: a.string().required(),
    })
    .authorization((allow) => [
      allow.authenticated().to(['read', 'create']),
      allow.owner().to(['read', 'update', 'delete']),
      allow.groups(['Admins']).to(['read', 'create', 'update', 'delete']),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
