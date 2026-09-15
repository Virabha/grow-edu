"use client";

import { PageFilters } from "@/components/layout/page-filters";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RatingStatus } from "../api";

type RatingFilter = "all" | "1" | "2" | "3" | "4" | "5";
type StatusFilter = "all" | RatingStatus;

interface CourseOption {
  batchId: string;
  title: string;
}

interface RatingsFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  courseFilter: string;
  onCourseChange: (value: string) => void;
  ratingFilter: RatingFilter;
  onRatingChange: (value: RatingFilter) => void;
  statusFilter: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  courses: CourseOption[];
  activeCount: number;
}

export type { RatingFilter, StatusFilter };

export function RatingsFilters({
  search,
  onSearchChange,
  courseFilter,
  onCourseChange,
  ratingFilter,
  onRatingChange,
  statusFilter,
  onStatusChange,
  courses,
  activeCount,
}: RatingsFiltersProps) {
  const activeFlags = [
    courseFilter !== "all",
    ratingFilter !== "all",
    statusFilter !== "all",
  ];

  return (
    <PageFilters
      search={search}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search course, learner, or comment…"
      primaryCount={2}
      activeFlags={activeFlags}
      activeCount={activeCount}
    >
      <Select value={courseFilter} onValueChange={onCourseChange}>
        <SelectTrigger className="w-full text-xs">
          <SelectValue placeholder="Any course" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Any course</SelectItem>
          {courses.map((course) => (
            <SelectItem key={course.batchId} value={course.batchId}>
              {course.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={ratingFilter}
        onValueChange={(value) => onRatingChange(value as RatingFilter)}
      >
        <SelectTrigger className="w-full text-xs">
          <SelectValue placeholder="Any rating" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Any rating</SelectItem>
          <SelectItem value="5">5 stars</SelectItem>
          <SelectItem value="4">4 stars</SelectItem>
          <SelectItem value="3">3 stars</SelectItem>
          <SelectItem value="2">2 stars</SelectItem>
          <SelectItem value="1">1 star</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={statusFilter}
        onValueChange={(value) => onStatusChange(value as StatusFilter)}
      >
        <SelectTrigger className="w-full text-xs">
          <SelectValue placeholder="Any status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Any status</SelectItem>
          <SelectItem value="PUBLISHED">Published</SelectItem>
          <SelectItem value="HIDDEN">Hidden</SelectItem>
        </SelectContent>
      </Select>
    </PageFilters>
  );
}
