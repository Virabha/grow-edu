import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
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
  purpose?: string;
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
    if (payload.purpose) {
      throw new UnauthorizedException('That token cannot be used to sign in');
    }

    let permissions: string[] | null = null;

    if (payload.role === 'PLATFORM_ADMIN') {
      const [row] = await this.db
        .select({
          adminRoleId: users.adminRoleId,
          permissions: adminRoles.permissions,
        })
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

      if (row?.adminRoleId) {
        permissions = row.permissions ?? [];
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
