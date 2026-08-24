"use client";

import { ResourcePage } from "@/components/admin/resource-page";

export default function CourseLevelsPage() {
  return (
    <ResourcePage
      path="course-levels"
      idKey="id"
      subtitle="Catalogue"
      title="Course levels"
      description="How hard a course is pitched. These are the options an author picks from when creating a course or a batch."
      noun="level"
      searchPlaceholder="Search levels…"
      columns={[
        { key: "name", header: "Level" },
        { key: "code", header: "Code" },
        { key: "description", header: "Assumes" },
        { key: "courseCount", header: "Courses" },
        { key: "displayOrder", header: "Order" },
        { key: "isActive", header: "Selectable" },
      ]}
      fields={[
        { key: "name", label: "Level", type: "text", required: true },
        {
          key: "code",
          label: "Code",
          type: "text",
          required: true,
          help: "A stable identifier, for example BEGINNER. Changing it later will not move existing courses.",
        },
        {
          key: "description",
          label: "What it assumes",
          type: "textarea",
          placeholder: "No prior knowledge assumed",
        },
        { key: "displayOrder", label: "Display order", type: "number" },
        { key: "isActive", label: "Selectable", type: "boolean" },
      ]}
      filters={[]}
    />
  );
}
