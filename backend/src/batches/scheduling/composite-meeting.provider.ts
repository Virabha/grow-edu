import { Injectable } from "@nestjs/common";

import {
  ManualMeetingProvider,
  MeetingProvider,
  MeetingRequest,
  ProvisionedMeeting,
  type LiveProvider,
} from "./meeting-provider";
import { JitsiMeetingProvider } from "./jitsi-meeting.provider";
import { ZoomMeetingProvider } from "./zoom-meeting.provider";
import { GoogleMeetProvider } from "./google-meet.provider";

@Injectable()
export class CompositeMeetingProvider implements MeetingProvider {
  private readonly manual = new ManualMeetingProvider();

  constructor(
    private readonly jitsi: JitsiMeetingProvider,
    private readonly zoom: ZoomMeetingProvider,
    private readonly googleMeet: GoogleMeetProvider,
  ) {}

  supports(provider: LiveProvider): boolean {
    return (
      this.jitsi.supports(provider) ||
      this.zoom.supports(provider) ||
      this.googleMeet.supports(provider)
    );
  }

  canRecord(provider: LiveProvider): boolean {
    return this.delegateFor(provider).canRecord(provider);
  }

  provision(request: MeetingRequest): Promise<ProvisionedMeeting> {
    return this.delegateFor(request.provider).provision(request);
  }

  reschedule(
    request: MeetingRequest,
    externalRef: string,
  ): Promise<ProvisionedMeeting> {
    return this.delegateFor(request.provider).reschedule(request, externalRef);
  }

  cancel(
    provider: LiveProvider,
    externalRef: string,
    hostUserId: string | null,
  ): Promise<void> {
    return this.delegateFor(provider).cancel(provider, externalRef, hostUserId);
  }

  private delegateFor(provider: LiveProvider): MeetingProvider {
    if (this.jitsi.supports(provider)) return this.jitsi;
    if (this.zoom.supports(provider)) return this.zoom;
    if (this.googleMeet.supports(provider)) return this.googleMeet;
    return this.manual;
  }
}
