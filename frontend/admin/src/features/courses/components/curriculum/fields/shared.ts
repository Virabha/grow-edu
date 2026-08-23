import type { CourseLesson, UpdateLessonPayload } from "../../../types";

export interface ItemFieldsProps {
  batchId: string;
  lesson: CourseLesson;
  editable: boolean;
  commit: (patch: UpdateLessonPayload) => void;
}
