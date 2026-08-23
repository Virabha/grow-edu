import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

import { createTestApp, authHeader, TestActor } from './support/test-app';
import { createTestDatabase, truncateAll, TestDatabase } from './support/test-database';
import { createUser } from './support/factories';
import { users, adminRoles } from '../src/database/schema';

async function createAdminRole(
  database: TestDatabase,
  permissions: string[],
  name?: string,
): Promise<string> {
  const roleId = randomUUID();
  await database.db.insert(adminRoles).values({
    roleId,
    name: name ?? `role-${roleId.slice(0, 8)}`,
    permissions,
  });
  return roleId;
}

async function assignRoleToAdmin(
  database: TestDatabase,
  userId: string,
  roleId: string | null,
): Promise<void> {
  await database.db
    .update(users)
    .set({ adminRoleId: roleId })
    .where(eq(users.userId, userId));
}

describe('admin permissions (RBAC)', () => {
  let database: TestDatabase;
  let app: INestApplication;

  let superAdmin: TestActor;
  let restrictedAdmin: TestActor;
  let learner: TestActor;
  let instructor: TestActor;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = await createTestApp(database);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (database) await database.destroy();
  });

  beforeEach(async () => {
    await truncateAll(database);
    superAdmin = await createUser(database, 'PLATFORM_ADMIN');
    restrictedAdmin = await createUser(database, 'PLATFORM_ADMIN');
    learner = await createUser(database, 'LEARNER');
    instructor = await createUser(database, 'INSTRUCTOR');
  });

  describe('fail-open: admin with NO role reaches every admin route', () => {
    it('can list admins', async () => {
      await request(app.getHttpServer())
        .get('/admins')
        .set(...authHeader(app, superAdmin))
        .expect(200);
    });

    it('can list admin roles', async () => {
      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, superAdmin))
        .expect(200);
    });

    it('can create an admin role', async () => {
      await request(app.getHttpServer())
        .post('/admin-roles')
        .set(...authHeader(app, superAdmin))
        .send({ name: `fail-open-role-${randomUUID().slice(0, 6)}`, permissions: ['roles:read'] })
        .expect(201);
    });

    it('can list admin orders', async () => {
      await request(app.getHttpServer())
        .get('/admin/orders')
        .set(...authHeader(app, superAdmin))
        .expect(200);
    });

    it('can list admin invoices', async () => {
      await request(app.getHttpServer())
        .get('/admin/invoices')
        .set(...authHeader(app, superAdmin))
        .expect(200);
    });

    it('can list batches', async () => {
      await request(app.getHttpServer())
        .get('/batches')
        .set(...authHeader(app, superAdmin))
        .expect(200);
    });
  });

  describe('role assignment persists and is returned', () => {
    it('roleId is null when no role assigned (create)', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/admins')
        .set(...authHeader(app, superAdmin))
        .send({ name: 'Test Admin', email: `ta-${randomUUID().slice(0, 6)}@test.example` })
        .expect(201);

      expect(createRes.body.roleId).toBeNull();
      expect(createRes.body.roleName).toBeNull();
    });

    it('roleId is returned after creation with a role', async () => {
      const roleId = await createAdminRole(database, ['admins:read'], 'CreateRole');

      const createRes = await request(app.getHttpServer())
        .post('/admins')
        .set(...authHeader(app, superAdmin))
        .send({
          name: 'Role Admin',
          email: `ra-${randomUUID().slice(0, 6)}@test.example`,
          roleId,
        })
        .expect(201);

      expect(createRes.body.roleId).toBe(roleId);
      expect(createRes.body.roleName).toBe('CreateRole');
    });

    it('list endpoint returns persisted role', async () => {
      const roleId = await createAdminRole(database, ['admins:read'], 'ListRole');
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      const listRes = await request(app.getHttpServer())
        .get('/admins')
        .set(...authHeader(app, superAdmin))
        .expect(200);

      const entry = listRes.body.data.find(
        (a: { id: string }) => a.id === restrictedAdmin.userId,
      );
      expect(entry).toBeDefined();
      expect(entry.roleId).toBe(roleId);
      expect(entry.roleName).toBe('ListRole');
    });

    it('single-admin read endpoint returns persisted role', async () => {
      const roleId = await createAdminRole(database, ['admins:read'], 'SingleRole');
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      const res = await request(app.getHttpServer())
        .get(`/admins/${restrictedAdmin.userId}`)
        .set(...authHeader(app, superAdmin))
        .expect(200);

      expect(res.body.roleId).toBe(roleId);
      expect(res.body.roleName).toBe('SingleRole');
    });

    it('PATCH /admins/:id persists role update', async () => {
      const roleId = await createAdminRole(database, ['admins:read'], 'PatchRole');

      const res = await request(app.getHttpServer())
        .patch(`/admins/${restrictedAdmin.userId}`)
        .set(...authHeader(app, superAdmin))
        .send({ roleId })
        .expect(200);

      expect(res.body.roleId).toBe(roleId);
      expect(res.body.roleName).toBe('PatchRole');
    });
  });

  describe('restricted admin: permission enforcement', () => {
    it('admin with only admins:read cannot list admin-roles', async () => {
      const roleId = await createAdminRole(database, ['admins:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, restrictedAdmin))
        .expect(403);
    });

    it('admin with roles:read can list admin-roles', async () => {
      const roleId = await createAdminRole(database, ['roles:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, restrictedAdmin))
        .expect(200);
    });

    it('admin without batches:write gets 403 on batch create', async () => {
      const roleId = await createAdminRole(database, ['courses:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .post('/batches')
        .set(...authHeader(app, restrictedAdmin))
        .send({ title: 'blocked', price: '0' })
        .expect(403);
    });

    it('admin with orders:read can list admin orders', async () => {
      const roleId = await createAdminRole(database, ['orders:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .get('/admin/orders')
        .set(...authHeader(app, restrictedAdmin))
        .expect(200);
    });

    it('admin without orders:read gets 403 on admin orders list', async () => {
      const roleId = await createAdminRole(database, ['admins:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .get('/admin/orders')
        .set(...authHeader(app, restrictedAdmin))
        .expect(403);
    });
  });

  describe('privilege escalation: admin without roles:write cannot modify roles', () => {
    it('cannot create a new role', async () => {
      const roleId = await createAdminRole(database, ['admins:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .post('/admin-roles')
        .set(...authHeader(app, restrictedAdmin))
        .send({ name: `escalated-${randomUUID().slice(0, 6)}`, permissions: ['roles:write'] })
        .expect(403);
    });

    it('cannot update an existing role to add permissions', async () => {
      const roleId = await createAdminRole(database, ['admins:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .patch(`/admin-roles/${roleId}`)
        .set(...authHeader(app, restrictedAdmin))
        .send({ permissions: ['admins:read', 'roles:write', 'roles:delete'] })
        .expect(403);
    });

    it('cannot delete a role', async () => {
      const roleId = await createAdminRole(database, ['admins:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      const targetRoleId = await createAdminRole(database, ['admins:read'], 'ToDelete');

      await request(app.getHttpServer())
        .delete(`/admin-roles/${targetRoleId}`)
        .set(...authHeader(app, restrictedAdmin))
        .expect(403);
    });

    it('cannot assign themselves a more privileged role', async () => {
      const restrictedRoleId = await createAdminRole(database, ['admins:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, restrictedRoleId);

      const fullRoleId = await createAdminRole(database, ['admins:read', 'roles:write', 'roles:delete'], 'SuperRole');

      await request(app.getHttpServer())
        .patch(`/admins/${restrictedAdmin.userId}`)
        .set(...authHeader(app, restrictedAdmin))
        .send({ roleId: fullRoleId })
        .expect(403);
    });
  });

  describe('non-admin users gain nothing', () => {
    it('LEARNER is still blocked from admins list', async () => {
      await request(app.getHttpServer())
        .get('/admins')
        .set(...authHeader(app, learner))
        .expect(403);
    });

    it('INSTRUCTOR is still blocked from admins list', async () => {
      await request(app.getHttpServer())
        .get('/admins')
        .set(...authHeader(app, instructor))
        .expect(403);
    });

    it('LEARNER is still blocked from admin-roles list', async () => {
      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, learner))
        .expect(403);
    });

    it('INSTRUCTOR is still blocked from admin orders', async () => {
      await request(app.getHttpServer())
        .get('/admin/orders')
        .set(...authHeader(app, instructor))
        .expect(403);
    });
  });

  describe('clearing a role restores full access', () => {
    it('DB-level role removal restores unrestricted access for admin', async () => {
      const roleId = await createAdminRole(database, ['admins:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, restrictedAdmin))
        .expect(403);

      await assignRoleToAdmin(database, restrictedAdmin.userId, null);

      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, restrictedAdmin))
        .expect(200);
    });

    it('PATCH /admins/:id with roleId null clears role and restores access', async () => {
      const roleId = await createAdminRole(database, ['admins:read'], 'ToClear');
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, restrictedAdmin))
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/admins/${restrictedAdmin.userId}`)
        .set(...authHeader(app, superAdmin))
        .send({ roleId: null })
        .expect(200)
        .expect((res) => {
          expect(res.body.roleId).toBeNull();
          expect(res.body.roleName).toBeNull();
        });

      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, restrictedAdmin))
        .expect(200);
    });
  });
});
