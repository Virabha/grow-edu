import type { RefObject } from "react";
import type { Batch } from "@/features/batches/types";
import type { CourseAutosave } from "../hooks/use-course-autosave";
import type { CourseCapabilities } from "../hooks/use-course-capabilities";
import type { StepValidity } from "../hooks/use-step-validity";
import type { MissingRequirement } from "../hooks/use-course-readiness";
import type { FileUploadHandle } from "@/components/ui/file-upload";
import type { CourseWizardMode } from "../types";

export interface CourseStepProps {
  batch: Batch;
  editable: boolean;
  capabilities: CourseCapabilities;
  autosave: CourseAutosave;
  applyLocally: (patch: Partial<Batch>) => void;
  validity: StepValidity;
  readinessRequirements: MissingRequirement[];
  thumbnailUploadRef?: RefObject<FileUploadHandle | null>;
  mode?: CourseWizardMode;
}
