import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

interface ComposioCalendarEvent {
  id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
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

@Injectable()
export class ComposioService {
  private readonly logger = new Logger(ComposioService.name);
  private readonly client: AxiosInstance;
  private readonly composioApiKey: string;

  constructor() {
    this.composioApiKey = process.env.COMPOSIO_API_KEY || '';
    if (!this.composioApiKey) {
      this.logger.warn('COMPOSIO_API_KEY not set');
    }

    this.client = axios.create({
      baseURL: 'https://api.composio.dev/api/v1',
      headers: {
        'X-API-Key': this.composioApiKey,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  async createCalendarEventWithMeet(
    dto: CreateEventDto,
  ): Promise<ComposioCalendarEvent> {
    try {
      const response = await this.client.post(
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
        {
          headers: {
            Authorization: `Bearer ${this.composioApiKey}`,
          },
        },
      );

      return this.parseCalendarEvent(response.data);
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
      const response = await this.client.post(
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
        {
          headers: {
            Authorization: `Bearer ${this.composioApiKey}`,
          },
        },
      );

      return this.parseCalendarEvent(response.data);
    } catch (error) {
      this.logger.error(
        `Composio: Failed to update calendar event: ${this.errorMessage(error)}`,
      );
      throw error;
    }
  }

  async deleteCalendarEvent(dto: DeleteEventDto): Promise<void> {
    try {
      await this.client.post(
        '/integrations/google-calendar/actions/delete-event',
        {
          input: {
            event_id: dto.eventId,
            calendar_id: 'primary',
          },
          connectionId: dto.connectionId,
        },
        {
          headers: {
            Authorization: `Bearer ${this.composioApiKey}`,
          },
        },
      );
    } catch (error) {
      this.logger.error(
        `Composio: Failed to delete calendar event: ${this.errorMessage(error)}`,
      );
      throw error;
    }
  }

  private parseCalendarEvent(data: any): ComposioCalendarEvent {
    return {
      id: data.id || data.result?.id,
      title: data.title || data.result?.title,
      description: data.description || data.result?.description,
      startTime: data.start || data.result?.start,
      endTime: data.end || data.result?.end,
      meetLink: data.meet_link || data.hangoutLink || data.result?.hangoutLink,
    };
  }

  private errorMessage(error: any): string {
    if (error instanceof Error) return error.message;
    if (typeof error === 'string') return error;
    return JSON.stringify(error);
  }
}
