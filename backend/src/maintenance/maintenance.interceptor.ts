import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { EMPTY, Observable } from 'rxjs';
import type { Request, Response } from 'express';
import { SettingsService } from '../settings/settings.service';

const EXEMPT_PREFIXES = ['/auth/', '/public/', '/health'];

@Injectable()
export class MaintenanceInterceptor implements NestInterceptor {
  constructor(private readonly settings: SettingsService) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request & { user?: { role?: string } }>();
    const response = http.getResponse<Response>();
    const { path } = request;

    if (request.user?.role === 'PLATFORM_ADMIN') {
      return next.handle();
    }

    if (EXEMPT_PREFIXES.some((p) => path === p || path.startsWith(p))) {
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
