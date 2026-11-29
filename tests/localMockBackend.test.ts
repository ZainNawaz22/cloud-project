import { describe, expect, it } from 'vitest';
import { LocalMockBackend } from '../src/services/localMockBackend';

describe('LocalMockBackend End-to-End Serverless Flow', () => {
  it('simulates Google OAuth login, group assignment, REST RBAC, and photo gallery CRUD', async () => {
    const backend = new LocalMockBackend();

    // Unauthenticated call to protected REST route returns 401
    const unauth = await backend.callRestApi('GET', '/profile');
    expect(unauth.status).toBe(401);

    // Sign in with Google -> PostAuthentication assigns default Users group
    const session = await backend.signInWithGoogle();
    expect(session.provider).toBe('Google');
    expect(session.groups).toEqual(['Users']);

    // Users group cannot access /admin/audit
    const denied = await backend.callRestApi('GET', '/admin/audit');
    expect(denied.status).toBe(403);

    // Switch to Admins group -> /admin/audit succeeds
    const adminSession = await backend.switchDemoGroup('Admins');
    expect(adminSession?.isAdmin).toBe(true);
    const allowed = await backend.callRestApi('GET', '/admin/audit');
    expect(allowed.status).toBe(200);

    // Upload a new photo and verify gallery + comments + CloudWatch logs
    const fakeFile = new File(['binary-image-content'], 'lahore-fort.png', {
      type: 'image/png',
    });
    const uploaded = await backend.uploadPhoto({
      file: fakeFile,
      title: 'Lahore Fort Gate',
      description: 'Evening view of Alamgiri Gate',
      category: 'Architecture',
    });
    expect(uploaded.s3Key).toMatch(/^photos\//);

    const comment = await backend.addComment(uploaded.id, 'Looks sharp!');
    expect(comment.body).toBe('Looks sharp!');

    const comments = await backend.listComments(uploaded.id);
    expect(comments).toHaveLength(1);

    const logs = backend.getCloudWatchLogs();
    expect(logs.some((l) => l.event === 'USER_ADDED_TO_DEFAULT_GROUP')).toBe(true);
    expect(logs.some((l) => l.event === 'S3_OBJECT_PUT')).toBe(true);
  });
});
