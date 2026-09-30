import { Injectable, Logger } from '@nestjs/common';

interface CalendarEventFields {
  id?: string;
  title?: string;
  description?: string;
  start?: string;
  end?: string;
  hangoutLink?: string;
}

interface CalendarEventPayload extends CalendarEventFields {
  meet_link?: string;
  result?: CalendarEventFields;
}

interface ComposioCalendarEvent {
  id?: string;
  title?: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  meetLink?: string;
}

interface CreateEventDto {
  connectionId: string;
  title: string;
  description?: string;
  startsAt?: Date | null;
  endsAt?: Date | null;
  autoRecord: boolean;
}

interface UpdateEventDto extends CreateEventDto {
  eventId: string;
}

interface DeleteEventDto {
  connectionId: string;
  eventId: string;
}

const COMPOSIO_BASE_URL = 'https://api.composio.dev/api/v1';
const REQUEST_TIMEOUT_MS = 30_000;
const MEET_CODE_PATTERN = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

export function normaliseMeetLink(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (MEET_CODE_PATTERN.test(trimmed)) {
    return `https://meet.google.com/${trimmed}`;
  }
  if (trimmed.startsWith('https://')) return trimmed;
  return undefined;
}

@Injectable()
export class ComposioService {
  private readonly logger = new Logger(ComposioService.name);
  private readonly composioApiKey: string;

  constructor() {
    this.composioApiKey = process.env.COMPOSIO_API_KEY || '';
    if (!this.composioApiKey) {
      this.logger.warn('COMPOSIO_API_KEY not set');
    }
  }

  async createCalendarEventWithMeet(
    dto: CreateEventDto,
  ): Promise<ComposioCalendarEvent> {
    try {
      const data = await this.post(
        '/integrations/google-calendar/actions/create-event',
        {
          input: {
            calendar_id: 'primary',
            title: dto.title,
            description: dto.description,
            start_time: dto.startsAt?.toISOString(),
            end_time: dto.endsAt?.toISOString(),
            conference_data: {
              conference_type: 'hangoutsMeet',
            },
            auto_recording: dto.autoRecord ? 'on' : 'off',
          },
          connectionId: dto.connectionId,
        },
      );

      return this.parseCalendarEvent(data as CalendarEventPayload);
    } catch (error) {
      this.logger.error(
        `Composio: Failed to create calendar event with Meet: ${this.errorMessage(error)}`,
      );
      throw error;
    }
  }

  async updateCalendarEventWithMeet(
    dto: UpdateEventDto,
  ): Promise<ComposioCalendarEvent> {
    try {
      const data = await this.post(
        '/integrations/google-calendar/actions/update-event',
        {
          input: {
            event_id: dto.eventId,
            calendar_id: 'primary',
            title: dto.title,
            description: dto.description,
            start_time: dto.startsAt?.toISOString(),
            end_time: dto.endsAt?.toISOString(),
            conference_data: {
              conference_type: 'hangoutsMeet',
            },
            auto_recording: dto.autoRecord ? 'on' : 'off',
          },
          connectionId: dto.connectionId,
        },
      );

      return this.parseCalendarEvent(data as CalendarEventPayload);
    } catch (error) {
      this.logger.error(
        `Composio: Failed to update calendar event: ${this.errorMessage(error)}`,
      );
      throw error;
    }
  }

  async deleteCalendarEvent(dto: DeleteEventDto): Promise<void> {
    try {
      await this.post('/integrations/google-calendar/actions/delete-event', {
        input: {
          event_id: dto.eventId,
          calendar_id: 'primary',
        },
        connectionId: dto.connectionId,
      });
    } catch (error) {
      this.logger.error(
        `Composio: Failed to delete calendar event: ${this.errorMessage(error)}`,
      );
      throw error;
    }
  }

  private async post(path: string, body: unknown): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(`${COMPOSIO_BASE_URL}${path}`, {
        method: 'POST',
        headers: {
          'X-API-Key': this.composioApiKey,
          Authorization: `Bearer ${this.composioApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 500);
      throw new Error(
        `Composio POST ${path} failed (${response.status}): ${detail}`,
      );
    }

    if (response.status === 204) return {};
    return response.json();
  }

  private parseCalendarEvent(data: CalendarEventPayload): ComposioCalendarEvent {
    return {
      id: data.id || data.result?.id,
      title: data.title || data.result?.title,
      description: data.description || data.result?.description,
      startTime: data.start || data.result?.start,
      endTime: data.end || data.result?.end,
      meetLink: normaliseMeetLink(
        data.hangoutLink || data.result?.hangoutLink || data.meet_link,
      ),
    };
  }

  private errorMessage(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (typeof error === 'string') return error;
    return JSON.stringify(error);
  }
}
