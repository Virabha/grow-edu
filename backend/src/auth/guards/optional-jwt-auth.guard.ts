import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

interface JwtUser {
  userId: string;
  email: string;
  role: string;
}

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  // Missing token → anonymous. Present-but-invalid token → 401 (do not
  // silently fall through to the public unpublished filter).
  handleRequest<TUser extends JwtUser = JwtUser>(
    err: unknown,
    user: TUser | false | null | undefined,
    _info: unknown,
    context: ExecutionContext,
  ): TUser {
    const request = context.switchToHttp().getRequest<{
      headers?: { authorization?: string };
    }>();
    const hasBearer = Boolean(request.headers?.authorization?.startsWith('Bearer '));
    if (hasBearer && (err || !user)) {
      if (err instanceof Error) throw err;
      throw new UnauthorizedException();
    }
    return (user || undefined) as TUser;
  }
}

