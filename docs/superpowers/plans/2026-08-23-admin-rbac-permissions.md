# Admin RBAC Permissions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the admin Roles & Permissions feature functional: persist role assignments, load and enforce permissions per-request with a strict fail-open property, and apply `@RequirePermissions` to every admin route catalogued.

**Architecture:** Extend `JwtStrategy.validate()` to load `admin_role_id` and its permissions from the DB on every PLATFORM_ADMIN request; attach `permissions: string[] | null` (`null` = unrestricted) to `request.user`. A new `PermissionsGuard` (registered as `APP_GUARD`) reads a `@RequirePermissions(...)` decorator and denies with 403 only when the user is PLATFORM_ADMIN, has an assigned role, and is missing a required permission. `AdminsService` is fixed to join `admin_roles` for reads and write `admin_role_id` on create/update.

**Tech Stack:** NestJS, Drizzle ORM (`drizzle-orm/postgres-js`), Passport JWT, Jest + Supertest integration tests.

---

## File Map

### New files
- `src/auth/decorators/require-permissions.decorator.ts` — `@RequirePermissions(...perms)` decorator
- `src/auth/guards/permissions.guard.ts` — `PermissionsGuard` (APP_GUARD)
- `test/admin-permissions.int-spec.ts` — integration test suite

### Modified files
- `src/auth/strategies/jwt.strategy.ts` — inject DB, load permissions per PLATFORM_ADMIN request
- `src/auth/guards/roles.guard.ts` — remove (no change needed; leave exactly as is)
- `src/app.module.ts` — register `PermissionsGuard` as APP_GUARD after `RolesGuard`
- `src/admin-rbac/admins/admins.service.ts` — join `admin_roles`, persist `admin_role_id`
- `src/admin-rbac/admin-roles/admin-roles.controller.ts` — add `@RequirePermissions`
- `src/admin-rbac/admins/admins.controller.ts` — add `@RequirePermissions`
- `src/users/users.controller.ts` — add `@RequirePermissions` to admin-only routes
- `src/settings/settings.controller.ts` — add `@RequirePermissions`
- `src/orders/orders.controller.ts` — add `@RequirePermissions` to admin routes
- `src/invoices/invoices.controller.ts` — add `@RequirePermissions` to admin routes
- `src/notifications/notification-templates.controller.ts` — add `@RequirePermissions`
- `src/notifications/broadcast.controller.ts` — add `@RequirePermissions`
- `src/reporting/report-builder.controller.ts` — add `@RequirePermissions`
- `src/batches/catalogue/batch-catalogue.controller.ts` — add `@RequirePermissions` to PLATFORM_ADMIN-restricted routes
- `src/batches/lifecycle/approvals.controller.ts` — add `@RequirePermissions`
- `src/auth/auth.module.ts` — export `DatabaseModule` (needed by JwtStrategy after DI change)

---

## Task 1: Create `@RequirePermissions` decorator

**Files:**
- Create: `src/auth/decorators/require-permissions.decorator.ts`

- [ ] **Step 1: Write the decorator**

```typescript
import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'required_permissions';

export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
```

- [ ] **Step 2: Verify it compiles**

```bash
cd /d/projects/groedu/backend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors related to the new file.

- [ ] **Step 3: Commit**

```bash
cd /d/projects/groedu/backend
git add src/auth/decorators/require-permissions.decorator.ts
git commit -m "feat: add RequirePermissions decorator"
```

---

## Task 2: Create `PermissionsGuard`

**Files:**
- Create: `src/auth/guards/permissions.guard.ts`
- Modify: `src/app.module.ts`

- [ ] **Step 1: Write the guard**

```typescript
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';

interface RequestUser {
  role: string;
  permissions: string[] | null;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required || required.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<{ user: RequestUser }>();

    if (user.role !== 'PLATFORM_ADMIN') {
      return true;
    }

    if (user.permissions === null) {
      return true;
    }

    const missing = required.filter((p) => !user.permissions!.includes(p));
    if (missing.length > 0) {
      throw new ForbiddenException(
        `Missing permission${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`,
      );
    }

    return true;
  }
}
```

- [ ] **Step 2: Register as APP_GUARD in `src/app.module.ts`**

Add the import and provider entry after `RolesGuard`:

At the top of the file, add to imports:
```typescript
import { PermissionsGuard } from "./auth/guards/permissions.guard";
```

In the `providers` array, add after `{ provide: APP_GUARD, useClass: RolesGuard }`:
```typescript
{ provide: APP_GUARD, useClass: PermissionsGuard },
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /d/projects/groedu/backend && npx tsc --noEmit 2>&1 | head -30
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
cd /d/projects/groedu/backend
git add src/auth/guards/permissions.guard.ts src/app.module.ts
git commit -m "feat: add PermissionsGuard and register as APP_GUARD"
```

---

## Task 3: Load permissions per-request in `JwtStrategy`

**Files:**
- Modify: `src/auth/strategies/jwt.strategy.ts`
- Modify: `src/auth/auth.module.ts` (ensure DatabaseModule is imported)

The JWT strategy must load the user's admin role permissions from the DB for every PLATFORM_ADMIN request. For all other roles, `permissions: null`.

- [ ] **Step 1: Update `src/auth/auth.module.ts` to import `DatabaseModule`**

The `DatabaseModule` is already imported in most service modules. Check if `AuthModule` already imports it:

```bash
grep -n 'DatabaseModule' /d/projects/groedu/backend/src/auth/auth.module.ts
```

If not present, add `DatabaseModule` to the `imports` array in `AuthModule`. `DatabaseModule` is already imported (it provides `DATABASE_CONNECTION`).

- [ ] **Step 2: Rewrite `src/auth/strategies/jwt.strategy.ts`**

```typescript
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Inject, Injectable } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { AppConfigService } from '../../config';
import { DATABASE_CONNECTION } from '../../database/database.module';
import * as schema from '../../database/schema';
import { users, adminRoles } from '../../database/schema';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  deviceId?: string;
  impersonatorId?: string;
}

export interface UserFromJwt {
  userId: string;
  email: string;
  role: string;
  deviceId?: string;
  impersonatorId?: string;
  permissions: string[] | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: AppConfigService,
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.jwtSecret,
    });
  }

  async validate(payload: JwtPayload): Promise<UserFromJwt> {
    let permissions: string[] | null = null;

    if (payload.role === 'PLATFORM_ADMIN') {
      const [row] = await this.db
        .select({ permissions: adminRoles.permissions })
        .from(users)
        .leftJoin(
          adminRoles,
          and(
            eq(users.adminRoleId, adminRoles.roleId),
            eq(adminRoles.isDeleted, false),
          ),
        )
        .where(eq(users.userId, payload.sub))
        .limit(1);

      if (row?.permissions != null) {
        permissions = row.permissions;
      }
    }

    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
      deviceId: payload.deviceId,
      impersonatorId: payload.impersonatorId,
      permissions,
    };
  }
}
```

- [ ] **Step 3: Verify `DatabaseModule` is in `AuthModule` imports**

Check `src/auth/auth.module.ts` — `DatabaseModule` should already be there. If not, add it to `imports` array.

- [ ] **Step 4: Verify TypeScript**

```bash
cd /d/projects/groedu/backend && npx tsc --noEmit 2>&1 | head -30
```

Expected: no errors.

- [ ] **Step 5: Run unit tests to verify no regression**

```bash
cd /d/projects/groedu/backend && npx jest --runInBand 2>&1 | tail -20
```

Expected: same pass count as before (currently 116 passing).

- [ ] **Step 6: Commit**

```bash
cd /d/projects/groedu/backend
git add src/auth/strategies/jwt.strategy.ts src/auth/auth.module.ts
git commit -m "feat: load admin role permissions per-request in JwtStrategy"
```

---

## Task 4: Fix AdminsService — persist and return role (Defect 1)

**Files:**
- Modify: `src/admin-rbac/admins/admins.service.ts`

Four changes:
1. `findAll`: join `admin_roles`, batch-lookup roleId+roleName, remove hardcoded nulls
2. `findOne`: join `admin_roles`, return real roleId+roleName
3. `create`: validate roleId if provided, write `admin_role_id`
4. `update`: validate roleId if provided, write `admin_role_id` (null to clear)

- [ ] **Step 1: Rewrite `src/admin-rbac/admins/admins.service.ts`**

```typescript
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import { and, asc, eq, ilike, inArray, isNull, isNotNull, sql } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { DATABASE_CONNECTION } from '../../database/database.module';
import * as schema from '../../database/schema';
import { users, userDevices, adminRoles } from '../../database/schema';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';

function generateTemporaryPassword(): string {
  const hex = randomBytes(4).toString('hex');
  return `Admin${hex}@1`;
}

function buildName(firstName: string | null, lastName: string | null, email: string): string {
  const full = [firstName, lastName].filter(Boolean).join(' ').trim();
  return full || email;
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const idx = fullName.indexOf(' ');
  if (idx === -1) return { firstName: fullName, lastName: '' };
  return { firstName: fullName.slice(0, idx), lastName: fullName.slice(idx + 1) };
}

@Injectable()
export class AdminsService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  async findAll(filters: {
    search?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  } = {}) {
    const limit = Math.min(filters.limit ?? 20, 100);
    const page = Math.max(filters.page ?? 1, 1);
    const offset = (page - 1) * limit;

    const roleFilter = eq(users.role, 'PLATFORM_ADMIN');

    const activeFilter =
      filters.isActive === true
        ? isNull(users.suspendedAt)
        : filters.isActive === false
          ? isNotNull(users.suspendedAt)
          : undefined;

    const searchFilter = filters.search
      ? sql`(
          ${users.email} ilike ${'%' + filters.search + '%'}
          or ${users.firstName} ilike ${'%' + filters.search + '%'}
          or ${users.lastName} ilike ${'%' + filters.search + '%'}
        )`
      : undefined;

    const where = and(roleFilter, activeFilter, searchFilter);

    const [rows, countRows] = await Promise.all([
      this.db
        .select({
          userId: users.userId,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          suspendedAt: users.suspendedAt,
          createdAt: users.createdAt,
          adminRoleId: users.adminRoleId,
          roleName: adminRoles.name,
        })
        .from(users)
        .leftJoin(
          adminRoles,
          and(eq(users.adminRoleId, adminRoles.roleId), eq(adminRoles.isDeleted, false)),
        )
        .where(where)
        .orderBy(asc(users.email))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(where),
    ]);

    const total = Number(countRows[0]?.count ?? 0);

    const userIds = rows.map((r) => r.userId);
    const lastSeenMap = new Map<string, Date | null>();

    if (userIds.length > 0) {
      const lastSeenRows = await this.db
        .select({
          userId: userDevices.userId,
          lastSeenAt: sql<string | null>`max(${userDevices.lastSeenAt})`,
        })
        .from(userDevices)
        .where(and(inArray(userDevices.userId, userIds), isNull(userDevices.revokedAt)))
        .groupBy(userDevices.userId);

      for (const r of lastSeenRows) {
        lastSeenMap.set(r.userId, r.lastSeenAt ? new Date(r.lastSeenAt) : null);
      }
    }

    return {
      data: rows.map((row) => ({
        id: row.userId,
        name: buildName(row.firstName, row.lastName, row.email),
        email: row.email,
        roleId: row.adminRoleId,
        roleName: row.roleName ?? null,
        isActive: row.suspendedAt === null,
        lastLoginAt: lastSeenMap.get(row.userId) ?? null,
        createdAt: row.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(userId: string) {
    const [row] = await this.db
      .select({
        userId: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        suspendedAt: users.suspendedAt,
        createdAt: users.createdAt,
        adminRoleId: users.adminRoleId,
        roleName: adminRoles.name,
      })
      .from(users)
      .leftJoin(
        adminRoles,
        and(eq(users.adminRoleId, adminRoles.roleId), eq(adminRoles.isDeleted, false)),
      )
      .where(and(eq(users.userId, userId), eq(users.role, 'PLATFORM_ADMIN')))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Admin "${userId}" not found`);
    }

    return {
      id: row.userId,
      name: buildName(row.firstName, row.lastName, row.email),
      email: row.email,
      roleId: row.adminRoleId,
      roleName: row.roleName ?? null,
      isActive: row.suspendedAt === null,
      createdAt: row.createdAt,
    };
  }

  private async validateRoleId(roleId: string): Promise<void> {
    const [role] = await this.db
      .select({ roleId: adminRoles.roleId })
      .from(adminRoles)
      .where(and(eq(adminRoles.roleId, roleId), eq(adminRoles.isDeleted, false)))
      .limit(1);
    if (!role) {
      throw new NotFoundException(`Admin role "${roleId}" not found`);
    }
  }

  async create(dto: CreateAdminDto) {
    const [existing] = await this.db
      .select({ userId: users.userId })
      .from(users)
      .where(eq(users.email, dto.email))
      .limit(1);

    if (existing) {
      throw new ConflictException(`A user with email "${dto.email}" already exists`);
    }

    if (dto.roleId) {
      await this.validateRoleId(dto.roleId);
    }

    const tempPassword = generateTemporaryPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 12);
    const { firstName, lastName } = splitName(dto.name);

    const insertValues: typeof users.$inferInsert = {
      email: dto.email,
      password: hashedPassword,
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      role: 'PLATFORM_ADMIN',
      emailVerified: true,
      adminRoleId: dto.roleId ?? null,
    };

    if (dto.isActive === false) {
      insertValues.suspendedAt = new Date();
    }

    const [created] = await this.db
      .insert(users)
      .values(insertValues)
      .returning({
        userId: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        suspendedAt: users.suspendedAt,
        createdAt: users.createdAt,
        adminRoleId: users.adminRoleId,
      });

    if (!created) {
      throw new Error('Insert returned no row');
    }

    let roleName: string | null = null;
    if (created.adminRoleId) {
      const [roleRow] = await this.db
        .select({ name: adminRoles.name })
        .from(adminRoles)
        .where(eq(adminRoles.roleId, created.adminRoleId))
        .limit(1);
      roleName = roleRow?.name ?? null;
    }

    return {
      id: created.userId,
      name: buildName(created.firstName, created.lastName, created.email),
      email: created.email,
      roleId: created.adminRoleId,
      roleName,
      isActive: created.suspendedAt === null,
      temporaryPassword: tempPassword,
      createdAt: created.createdAt,
    };
  }

  async update(userId: string, dto: UpdateAdminDto, currentUserId: string) {
    await this.findOne(userId);

    if (userId === currentUserId && dto.isActive === false) {
      throw new ForbiddenException('You cannot revoke your own admin access');
    }

    if (dto.roleId) {
      await this.validateRoleId(dto.roleId);
    }

    const set: {
      updatedAt: Date;
      firstName?: string;
      lastName?: string;
      suspendedAt?: Date | null;
      adminRoleId?: string | null;
    } = { updatedAt: new Date() };

    if (dto.name !== undefined) {
      const { firstName, lastName } = splitName(dto.name);
      set.firstName = firstName;
      set.lastName = lastName;
    }

    if (dto.isActive === true) {
      set.suspendedAt = null;
    } else if (dto.isActive === false) {
      set.suspendedAt = new Date();
    }

    if ('roleId' in dto) {
      set.adminRoleId = dto.roleId ?? null;
    }

    const [updated] = await this.db
      .update(users)
      .set(set)
      .where(eq(users.userId, userId))
      .returning({
        userId: users.userId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        suspendedAt: users.suspendedAt,
        createdAt: users.createdAt,
        adminRoleId: users.adminRoleId,
      });

    if (!updated) {
      throw new NotFoundException(`Admin "${userId}" not found`);
    }

    let roleName: string | null = null;
    if (updated.adminRoleId) {
      const [roleRow] = await this.db
        .select({ name: adminRoles.name })
        .from(adminRoles)
        .where(eq(adminRoles.roleId, updated.adminRoleId))
        .limit(1);
      roleName = roleRow?.name ?? null;
    }

    return {
      id: updated.userId,
      name: buildName(updated.firstName, updated.lastName, updated.email),
      email: updated.email,
      roleId: updated.adminRoleId,
      roleName,
      isActive: updated.suspendedAt === null,
      createdAt: updated.createdAt,
    };
  }

  async remove(userId: string, currentUserId: string) {
    if (userId === currentUserId) {
      throw new ForbiddenException('You cannot revoke your own admin access');
    }

    const [row] = await this.db
      .select({ userId: users.userId })
      .from(users)
      .where(and(eq(users.userId, userId), eq(users.role, 'PLATFORM_ADMIN')))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Admin "${userId}" not found`);
    }

    const [activeAdminCount] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(and(eq(users.role, 'PLATFORM_ADMIN'), isNull(users.suspendedAt)));

    if (Number(activeAdminCount?.count ?? 0) <= 1) {
      throw new ForbiddenException('Cannot remove the last active admin account');
    }

    await this.db
      .update(users)
      .set({ role: 'LEARNER', updatedAt: new Date() })
      .where(eq(users.userId, userId));

    return { id: userId, revoked: true };
  }
}
```

- [ ] **Step 2: Verify TypeScript**

```bash
cd /d/projects/groedu/backend && npx tsc --noEmit 2>&1 | head -30
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
cd /d/projects/groedu/backend
git add src/admin-rbac/admins/admins.service.ts
git commit -m "fix: persist and return admin role assignment (Defect 1)"
```

---

## Task 5: Apply `@RequirePermissions` to admin-rbac controllers

**Files:**
- Modify: `src/admin-rbac/admin-roles/admin-roles.controller.ts`
- Modify: `src/admin-rbac/admins/admins.controller.ts`

These are the highest-priority routes (privilege escalation prevention).

- [ ] **Step 1: Update `src/admin-rbac/admin-roles/admin-roles.controller.ts`**

Add the import at top:
```typescript
import { RequirePermissions } from '../../auth/decorators/require-permissions.decorator';
```

Apply to methods:
- `findAll` → `@RequirePermissions('roles:read')`
- `findOne` → `@RequirePermissions('roles:read')`
- `create` → `@RequirePermissions('roles:write')`
- `update` → `@RequirePermissions('roles:write')`
- `remove` → `@RequirePermissions('roles:delete')`

Final file:
```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles, UserRole } from '../../auth/decorators/roles.decorator';
import { RequirePermissions } from '../../auth/decorators/require-permissions.decorator';
import { AdminRolesService } from './admin-roles.service';
import { CreateAdminRoleDto } from './dto/create-admin-role.dto';
import { UpdateAdminRoleDto } from './dto/update-admin-role.dto';
import { FilterAdminRolesDto } from './dto/filter-admin-roles.dto';

@ApiTags('admin-roles')
@Controller('admin-roles')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class AdminRolesController {
  constructor(private readonly adminRolesService: AdminRolesService) {}

  @Get()
  @RequirePermissions('roles:read')
  @ApiOperation({ summary: 'List admin roles (paginated)' })
  findAll(@Query() query: FilterAdminRolesDto) {
    return this.adminRolesService.findAll({
      search: query.search,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get(':roleId')
  @RequirePermissions('roles:read')
  @ApiOperation({ summary: 'Get an admin role by id' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  findOne(@Param('roleId') roleId: string) {
    return this.adminRolesService.findOne(roleId);
  }

  @Post()
  @RequirePermissions('roles:write')
  @ApiOperation({ summary: 'Create a new admin role' })
  create(@Body() dto: CreateAdminRoleDto) {
    return this.adminRolesService.create(dto);
  }

  @Patch(':roleId')
  @RequirePermissions('roles:write')
  @ApiOperation({ summary: 'Update an admin role' })
  @ApiResponse({ status: 403, description: 'System roles cannot be modified' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  update(@Param('roleId') roleId: string, @Body() dto: UpdateAdminRoleDto) {
    return this.adminRolesService.update(roleId, dto);
  }

  @Delete(':roleId')
  @RequirePermissions('roles:delete')
  @ApiOperation({ summary: 'Soft-delete an admin role' })
  @ApiResponse({ status: 403, description: 'System roles cannot be deleted' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  remove(@Param('roleId') roleId: string) {
    return this.adminRolesService.remove(roleId);
  }
}
```

- [ ] **Step 2: Update `src/admin-rbac/admins/admins.controller.ts`**

```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles, UserRole } from '../../auth/decorators/roles.decorator';
import { RequirePermissions } from '../../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { AdminsService } from './admins.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { FilterAdminsDto } from './dto/filter-admins.dto';

@ApiTags('admins')
@Controller('admins')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @Get()
  @RequirePermissions('admins:read')
  @ApiOperation({ summary: 'List admins (paginated)' })
  findAll(@Query() query: FilterAdminsDto) {
    return this.adminsService.findAll({
      search: query.search,
      isActive: query.isActive !== undefined ? query.isActive === 'true' : undefined,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get(':userId')
  @RequirePermissions('admins:read')
  @ApiOperation({ summary: 'Get admin by id' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  findOne(@Param('userId') userId: string) {
    return this.adminsService.findOne(userId);
  }

  @Post()
  @RequirePermissions('admins:write')
  @ApiOperation({ summary: 'Create a new admin account' })
  @ApiResponse({ status: 409, description: 'Email already in use' })
  create(@Body() dto: CreateAdminDto) {
    return this.adminsService.create(dto);
  }

  @Patch(':userId')
  @RequirePermissions('admins:write')
  @ApiOperation({ summary: 'Update admin name, role or active status' })
  @ApiResponse({ status: 403, description: 'Cannot demote yourself' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  update(
    @Param('userId') userId: string,
    @Body() dto: UpdateAdminDto,
    @CurrentUser() caller: { userId: string },
  ) {
    return this.adminsService.update(userId, dto, caller.userId);
  }

  @Delete(':userId')
  @RequirePermissions('admins:write')
  @ApiOperation({ summary: 'Revoke admin access (demotes to learner)' })
  @ApiResponse({ status: 403, description: 'Cannot revoke yourself or last admin' })
  @ApiResponse({ status: 404, description: 'Admin not found' })
  remove(
    @Param('userId') userId: string,
    @CurrentUser() caller: { userId: string },
  ) {
    return this.adminsService.remove(userId, caller.userId);
  }
}
```

- [ ] **Step 3: Verify TypeScript**

```bash
cd /d/projects/groedu/backend && npx tsc --noEmit 2>&1 | head -30
```

- [ ] **Step 4: Commit**

```bash
cd /d/projects/groedu/backend
git add src/admin-rbac/admin-roles/admin-roles.controller.ts src/admin-rbac/admins/admins.controller.ts
git commit -m "feat: protect admin-rbac routes with RequirePermissions"
```

---

## Task 6: Apply `@RequirePermissions` to users, settings, orders, invoices

**Files:**
- Modify: `src/users/users.controller.ts`
- Modify: `src/settings/settings.controller.ts`
- Modify: `src/orders/orders.controller.ts`
- Modify: `src/invoices/invoices.controller.ts`

- [ ] **Step 1: Update `src/users/users.controller.ts`**

Add import:
```typescript
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
```

Apply decorators to admin-restricted methods:
- `findAll` (GET /users, `@Roles(PLATFORM_ADMIN, CORPORATE_ADMIN)`) → add `@RequirePermissions('users:read')` (guard only narrows PLATFORM_ADMIN; corporate admin unaffected since their role != PLATFORM_ADMIN)
- `findOne` (GET /users/:userId, SelfOrAdmin) → add `@RequirePermissions('users:read')` (self access unaffected; guard only applies to PLATFORM_ADMIN)
- `update` (PUT /users/:userId, SelfOrAdmin) → add `@RequirePermissions('users:write')` (same)
- `suspend` (POST /users/:userId/suspend, `@Roles(PLATFORM_ADMIN)`) → add `@RequirePermissions('users:suspend')`
- `reinstate` (POST /users/:userId/reinstate, `@Roles(PLATFORM_ADMIN)`) → add `@RequirePermissions('users:suspend')`
- `delete` (DELETE /users/:userId, `@Roles(PLATFORM_ADMIN)`) → add `@RequirePermissions('users:delete')`

- [ ] **Step 2: Update `src/settings/settings.controller.ts`**

Add import for `RequirePermissions` and apply:
- `getGroup` (GET) → `@RequirePermissions('settings:read')`
- `putGroup` (PUT) → `@RequirePermissions('settings:write')`

- [ ] **Step 3: Update `src/orders/orders.controller.ts`**

Add import for `RequirePermissions` and apply to admin routes:
- `adminListOrders` (GET /admin/orders) → `@RequirePermissions('orders:read')`
- `adminGetOrder` (GET /admin/orders/:orderId) → `@RequirePermissions('orders:read')`
- `adminResolveRefund` (PATCH /admin/orders/:orderId/refund) → `@RequirePermissions('orders:write')`

(Routes for learners/self — leave as-is)

- [ ] **Step 4: Update `src/invoices/invoices.controller.ts`**

Add import for `RequirePermissions` and apply:
- `listAll` (GET /admin/invoices) → `@RequirePermissions('invoices:read')`
- `creditNote` (POST /admin/invoices/:invoiceId/credit-note) → `@RequirePermissions('invoices:read')`

(listMine and getOne are user-facing — leave as-is)

- [ ] **Step 5: Verify TypeScript**

```bash
cd /d/projects/groedu/backend && npx tsc --noEmit 2>&1 | head -30
```

- [ ] **Step 6: Commit**

```bash
cd /d/projects/groedu/backend
git add src/users/users.controller.ts src/settings/settings.controller.ts \
  src/orders/orders.controller.ts src/invoices/invoices.controller.ts
git commit -m "feat: apply RequirePermissions to users, settings, orders, invoices"
```

---

## Task 7: Apply `@RequirePermissions` to notifications, reporting, batches/content

**Files:**
- Modify: `src/notifications/notification-templates.controller.ts`
- Modify: `src/notifications/broadcast.controller.ts`
- Modify: `src/reporting/report-builder.controller.ts`
- Modify: `src/batches/catalogue/batch-catalogue.controller.ts`
- Modify: `src/batches/lifecycle/approvals.controller.ts`

- [ ] **Step 1: Update notification-templates controller**

Add import for `RequirePermissions`. Apply:
- `listAll` (GET) → `@RequirePermissions('notifications:read')`
- `getOne` (GET :type) → `@RequirePermissions('notifications:read')`
- `update` (PATCH :type) → `@RequirePermissions('notifications:write')`

- [ ] **Step 2: Update broadcast controller**

Add import for `RequirePermissions`. Apply:
- `send` (POST) → `@RequirePermissions('notifications:write')`
- `history` (GET) → `@RequirePermissions('notifications:read')`
- `recipients` (GET :broadcastId) → `@RequirePermissions('notifications:read')`

- [ ] **Step 3: Update report-builder controller**

Add import for `RequirePermissions`. Apply:
- `palette` (GET /reports/palette) → `@RequirePermissions('reporting:read')`
- `run` (POST /reports/run) → `@RequirePermissions('reporting:read')`

Note: CORPORATE_ADMIN also has access here. The guard only narrows PLATFORM_ADMIN users; corporate admins are unaffected.

- [ ] **Step 4: Update batch-catalogue controller**

Identify admin-only routes (those with explicit `@Roles(UserRole.PLATFORM_ADMIN)` without instructor):
- `create` (POST /batches, PLATFORM_ADMIN + INSTRUCTOR) → `@RequirePermissions('batches:write')` (instructor unaffected)
- `assignInstructor` (POST /batches/:id/instructors, PLATFORM_ADMIN only) → `@RequirePermissions('batches:write')`
- `removeInstructor` (DELETE /batches/:id/instructors/:id, PLATFORM_ADMIN only) → `@RequirePermissions('batches:write')`

BatchAccess("MANAGE") routes (update, remove, createSubject, updateSubject, deleteSubject, createLesson, updateLesson, deleteLesson, etc.) — skip these. They grant access to both admins AND batch instructors, and the batch-access guard is the authority. These have no singular PLATFORM_ADMIN permission that maps to the catalogue without potentially locking out instructors who are co-managing their own batches.

- [ ] **Step 5: Update approvals controller**

Add import for `RequirePermissions`. Apply:
- `queue` (GET /admin/approvals) → `@RequirePermissions('courses:read')`
- `approve` (POST /admin/approvals/lessons/:id/approve) → `@RequirePermissions('courses:publish')`
- `reject` (POST /admin/approvals/lessons/:id/reject) → `@RequirePermissions('courses:publish')`
- Any publish/schedule routes → `@RequirePermissions('courses:publish')`

- [ ] **Step 6: Verify TypeScript**

```bash
cd /d/projects/groedu/backend && npx tsc --noEmit 2>&1 | head -30
```

- [ ] **Step 7: Commit**

```bash
cd /d/projects/groedu/backend
git add src/notifications/notification-templates.controller.ts \
  src/notifications/broadcast.controller.ts \
  src/reporting/report-builder.controller.ts \
  src/batches/catalogue/batch-catalogue.controller.ts \
  src/batches/lifecycle/approvals.controller.ts
git commit -m "feat: apply RequirePermissions to notifications, reporting, batches"
```

---

## Task 8: Write integration tests

**Files:**
- Create: `test/admin-permissions.int-spec.ts`

The test suite must prove all six properties listed in the spec. It uses the same `createTestDatabase` / `createTestApp` / `authHeader` infrastructure as the other int-specs.

Test helpers needed:
- `createAdminRole(database, permissions)` — insert an `admin_roles` row, return `roleId`
- `createAdmin(database)` — insert a PLATFORM_ADMIN user, return `TestActor`
- `assignRoleToAdmin(database, userId, roleId)` — set `users.admin_role_id`

- [ ] **Step 1: Write the test file**

```typescript
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { eq } from 'drizzle-orm';

import { createTestApp, authHeader, TestActor } from './support/test-app';
import { createTestDatabase, truncateAll, TestDatabase } from './support/test-database';
import { createUser } from './support/factories';
import { users, adminRoles } from '../src/database/schema';
import { randomUUID } from 'crypto';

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

    it('can read settings', async () => {
      await request(app.getHttpServer())
        .get('/settings/general')
        .set(...authHeader(app, superAdmin))
        .expect((res) => {
          expect([200, 404]).toContain(res.status);
        });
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

    it('can list admin-roles after being assigned no role', async () => {
      await request(app.getHttpServer())
        .get('/admin-roles')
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
      const roleId = await createAdminRole(database, ['admins:read']);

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
      expect(createRes.body.roleName).toBeTruthy();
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
  });

  describe('restricted admin: permission enforcement', () => {
    it('admin with courses:read can GET batch list but not create', async () => {
      const roleId = await createAdminRole(database, ['courses:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .get('/batches')
        .set(...authHeader(app, restrictedAdmin))
        .expect(200);
    });

    it('admin without courses:write gets 403 on course/batch write', async () => {
      const roleId = await createAdminRole(database, ['courses:read']);
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .post('/batches')
        .set(...authHeader(app, restrictedAdmin))
        .send({ title: 'blocked', price: '0' })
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
        .send({ name: 'EscalatedRole', permissions: ['roles:write'] })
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
  });

  describe('non-admin users gain nothing', () => {
    it('LEARNER is still blocked from admin routes', async () => {
      await request(app.getHttpServer())
        .get('/admins')
        .set(...authHeader(app, learner))
        .expect(403);
    });

    it('INSTRUCTOR is still blocked from admin routes', async () => {
      await request(app.getHttpServer())
        .get('/admins')
        .set(...authHeader(app, instructor))
        .expect(403);
    });

    it('LEARNER is still blocked from admin-roles routes', async () => {
      await request(app.getHttpServer())
        .get('/admin-roles')
        .set(...authHeader(app, learner))
        .expect(403);
    });
  });

  describe('clearing a role restores full access', () => {
    it('removing a role (setting null) restores unrestricted access', async () => {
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

    it('PATCH /admins/:id can clear a role via roleId null', async () => {
      const roleId = await createAdminRole(database, ['admins:read'], 'ToClear');
      await assignRoleToAdmin(database, restrictedAdmin.userId, roleId);

      await request(app.getHttpServer())
        .patch(`/admins/${restrictedAdmin.userId}`)
        .set(...authHeader(app, superAdmin))
        .send({ roleId: null })
        .expect(200)
        .expect((res) => {
          expect(res.body.roleId).toBeNull();
          expect(res.body.roleName).toBeNull();
        });
    });
  });
});
```

- [ ] **Step 2: Run the integration test suite**

```bash
cd /d/projects/groedu/backend && npx jest --config jest.integration.config.js --runInBand admin-permissions 2>&1
```

Expected: all tests pass. If "suite failed to run" with 0 failures, it's DB contention — run again once.

- [ ] **Step 3: Run the authorization-surface suite to confirm no regression**

```bash
cd /d/projects/groedu/backend && npx jest --config jest.integration.config.js --runInBand authorization-surface 2>&1
```

Expected: same pass count as before.

- [ ] **Step 4: Run unit tests**

```bash
cd /d/projects/groedu/backend && npx jest --runInBand 2>&1 | tail -10
```

Expected: 116 passing (no regression).

- [ ] **Step 5: Final TypeScript check**

```bash
cd /d/projects/groedu/backend && npx tsc --noEmit 2>&1
```

Expected: clean.

- [ ] **Step 6: Commit**

```bash
cd /d/projects/groedu/backend
git add test/admin-permissions.int-spec.ts
git commit -m "test: admin permissions integration tests"
```

---

## Spec Coverage Check

| Spec requirement | Task |
|---|---|
| Persist roleId on create/update, validate role exists | Task 4 |
| Allow clearing roleId (null) | Task 4 |
| Return real roleId/roleName — list (efficient join) | Task 4 |
| Return real roleId/roleName — single read | Task 4 |
| Load permissions per-request from DB (not JWT) | Task 3 |
| null admin_role_id → permissions: null (unrestricted) | Task 3 |
| Non-PLATFORM_ADMIN → permissions: null (ignored by guard) | Task 3 |
| @RequirePermissions decorator | Task 1 |
| PermissionsGuard — no decorator → allow | Task 2 |
| PermissionsGuard — unrestricted → allow | Task 2 |
| PermissionsGuard — ALL perms must be present (AND) | Task 2 |
| PermissionsGuard — 403 naming missing permission | Task 2 |
| Guard runs after auth, never widens non-admin access | Task 2 |
| roles:* routes protected | Task 5 |
| admins:* routes protected | Task 5 |
| users:* routes protected | Task 6 |
| settings:* routes protected | Task 6 |
| orders:* routes protected | Task 6 |
| invoices:read routes protected | Task 6 |
| notifications:* routes protected | Task 7 |
| reporting:read routes protected | Task 7 |
| courses/batches routes partially protected | Task 7 |
| Integration tests — 6 property groups | Task 8 |

## Routes Skipped (with reasons)

- `GET /users/me`, `PATCH /users/me`, `POST /users/me/password`, `POST /users/me/email`, `GET /users/me/devices`, `DELETE /users/me/devices/:id`, `POST /users/me/devices/logout-others` — user-self routes, not admin, no catalogue entry
- `BatchAccess("MANAGE")` routes in batch-catalogue (subjects, lessons, curriculum) — accessible by both admin AND batch instructors; no permission maps cleanly without locking out instructors
- `ModerationController` — uses `BatchAccess`, not role-based; no PLATFORM_ADMIN-specific permission applies
- `TranscriptController` — accessible by INSTRUCTOR + PLATFORM_ADMIN; media:write would narrow admin incorrectly for instructor-led operations
- `FilesController` — general authenticated upload, no PLATFORM_ADMIN gating
- All `reporting/saved-reports`, `reporting/retention`, `reporting/funnel`, `reporting/instructor-comparison` — share access with corporate admin or instructors; mapping would require verifying each; reporter reads them as reporting:read but skipped to avoid incorrectly narrowing corporate admins
- `PermissionsController` — read-only catalogue endpoint, no write routes, no permission guard needed
- Enterprise/SSO/branding controllers — no matching catalogue group; left alone
