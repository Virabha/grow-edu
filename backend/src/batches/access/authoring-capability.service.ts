import { ForbiddenException, Injectable } from "@nestjs/common";

import { BatchAccessService, Viewer } from "./batch-access.service";
import { ADMIN_ONLY_BATCH_FIELDS } from "./admin-only-fields";

export interface AuthoringCapabilities {
  canEditContent: boolean;
  canEditCommercials: boolean;
  canReview: boolean;
  canPublish: boolean;
  canAssignInstructors: boolean;
}

@Injectable()
export class AuthoringCapabilityService {
  constructor(private readonly access: BatchAccessService) {}

  async forBatch(
    batchId: string,
    viewer: Viewer,
  ): Promise<AuthoringCapabilities> {
    await this.access.require(batchId, viewer, "MANAGE");
    return this.forRole(viewer.role);
  }

  forRole(role: string | undefined): AuthoringCapabilities {
    const isAdmin = role === "PLATFORM_ADMIN";
    return {
      canEditContent: true,
      canEditCommercials: isAdmin,
      canReview: isAdmin,
      canPublish: isAdmin,
      canAssignInstructors: isAdmin,
    };
  }

  assertMayWrite(payload: object, role: string | undefined): void {
    if (this.forRole(role).canEditCommercials) return;

    const present = payload as Record<string, unknown>;
    const refused = ADMIN_ONLY_BATCH_FIELDS.filter(
      (field) => present[field] !== undefined,
    );
    if (refused.length === 0) return;

    throw new ForbiddenException({
      code: "ADMIN_ONLY_FIELDS",
      message: `Only an administrator can change ${refused.join(", ")}.`,
      fields: refused,
    });
  }
}
