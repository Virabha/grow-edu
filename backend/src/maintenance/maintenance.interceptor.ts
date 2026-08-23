import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { EMPTY, Observable } from 'rxjs';
import type { Request, Response } from 'express';
import { SettingsService } from '../settings/settings.service';

const EXEMPT_PREFIXES = ['/auth/', '/public/'];
const EXEMPT_PATHS = ['/health'];

@Injectable()
export class MaintenanceInterceptor implements NestInterceptor {
  constructor(
    private readonly settings: SettingsService,
    private readonly jwt: JwtService,
  ) {}

  private isPlatformAdmin(request: Request & { user?: { role?: string } }): boolean {
    if (request.user?.role) {
      return request.user.role === 'PLATFORM_ADMIN';
    }

    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return false;
    }

    try {
      const payload = this.jwt.verify<{ role?: string }>(header.slice(7));
      return payload.role === 'PLATFORM_ADMIN';
    } catch {
      return false;
    }
  }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request & { user?: { role?: string } }>();
    const response = http.getResponse<Response>();
    const { path } = request;

    if (this.isPlatformAdmin(request)) {
      return next.handle();
    }

    if (EXEMPT_PATHS.includes(path) || EXEMPT_PREFIXES.some((p) => path.startsWith(p))) {
      return next.handle();
    }

    let enabled = false;
    let title = "We'll be back soon";
    let message =
      'We are currently performing scheduled maintenance. Please check back later.';
    let expectedBack = '';

    try {
      const group = await this.settings.getGroup('maintenance');
      enabled = group.values['enabled'] === true;
      if (enabled) {
        if (typeof group.values['title'] === 'string') title = group.values['title'];
        if (typeof group.values['message'] === 'string') message = group.values['message'];
        if (typeof group.values['expectedBack'] === 'string')
          expectedBack = group.values['expectedBack'];
      }
    } catch {
      return next.handle();
    }

    if (!enabled) {
      return next.handle();
    }

    response.status(HttpStatus.SERVICE_UNAVAILABLE).json({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'MAINTENANCE_MODE',
      title,
      message,
      expectedBack,
    });

    return EMPTY;
  }
}
