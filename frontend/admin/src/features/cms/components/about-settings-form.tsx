"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { useFieldArray } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import {
  SortableHandle,
  useSortableIndex,
} from "@/features/courses/components/sortable-list";
import { useSiteSettingsAdmin, useUpsertSiteSetting } from "../hooks/use-cms";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import type { SiteSetting } from "../types";

const heroSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().optional(),
});

type HeroValues = z.infer<typeof heroSchema>;

const visionMissionSchema = z.object({
  visionTitle: z.string().min(1, "Vision title is required"),
  visionText: z.string().min(1, "Vision text is required"),
  visionIcon: z.string().optional(),
  missionTitle: z.string().min(1, "Mission title is required"),
  missionText: z.string().min(1, "Mission text is required"),
  missionIcon: z.string().optional(),
});

type VisionMissionValues = z.infer<typeof visionMissionSchema>;

const employeeSchema = z.object({
  designation: z.string().min(1, "Designation is required"),
  name: z.string().min(1, "Name is required"),
});

const importantDirectorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  designation: z.string().min(1, "Designation is required"),
  bio: z.string().min(1, "About is required"),
  photoUrl: z.string().min(1, "Photo is required"),
});

const leadershipSchema = z.object({
  employees: z.array(employeeSchema).default([]),
  importantDirectors: z.array(importantDirectorSchema).default([]),
});

type LeadershipValues = z.infer<typeof leadershipSchema>;

const PENDING_IMAGE = "__pending__";

function getSettingValue(settings: SiteSetting[], key: string): Record<string, unknown> {
  const found = settings.find((s) => s.key === key);
  return (found?.value as Record<string, unknown>) ?? {};
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(source: unknown, key: string): string {
  if (!isRecord(source)) return "";
  const value = source[key];
  return typeof value === "string" ? value : "";
}

export function AboutSettingsForm() {
  const { data: settings = [], isLoading } = useSiteSettingsAdmin();
  const upsert = useUpsertSiteSetting();
  const [initialized, setInitialized] = useState(false);

  const heroForm = useForm<HeroValues>({
    resolver: zodResolver(heroSchema),
    defaultValues: { title: "", subtitle: "" },
  });

  const vmForm = useForm<VisionMissionValues>({
    resolver: zodResolver(visionMissionSchema),
    defaultValues: {
      visionTitle: "",
      visionText: "",
      visionIcon: "",
      missionTitle: "",
      missionText: "",
      missionIcon: "",
    },
  });

  const leadershipForm = useForm<LeadershipValues>({
    resolver: zodResolver(leadershipSchema),
    defaultValues: { employees: [], importantDirectors: [] },
  });

  const directorPhotoRefs = useRef<(FileUploadHandle | null)[]>([]);

  const employeesFieldArray = useFieldArray({
    control: leadershipForm.control,
    name: "employees",
  });
  const importantDirectorsFieldArray = useFieldArray({
    control: leadershipForm.control,
    name: "importantDirectors",
  });

  const watchedDirectors = useWatch({
    control: leadershipForm.control,
    name: "importantDirectors",
  });

  const [openDirectors, setOpenDirectors] = useState<string[]>([]);
  const openNewDirector = useRef(false);

  const employeesSortable = useSortableIndex((from, to) => {
    employeesFieldArray.move(from, to);
  });
  const directorsSortable = useSortableIndex((from, to) => {
    importantDirectorsFieldArray.move(from, to);
  });

  useEffect(() => {
    if (!openNewDirector.current) return;
    const last = importantDirectorsFieldArray.fields.at(-1);
    if (!last) return;
    openNewDirector.current = false;
    setOpenDirectors((prev) =>
      prev.includes(last.id) ? prev : [...prev, last.id],
    );
  }, [importantDirectorsFieldArray.fields]);

  useEffect(() => {
    if (settings.length > 0 && !initialized) {
      const hero = getSettingValue(settings, "aboutHero");
      heroForm.reset({
        title: (hero.title as string) || "",
        subtitle: (hero.subtitle as string) || "",
      });

      const vm = getSettingValue(settings, "aboutVisionMission");
      vmForm.reset({
        visionTitle: (vm.visionTitle as string) || "",
        visionText: (vm.visionText as string) || "",
        visionIcon: (vm.visionIcon as string) || "",
        missionTitle: (vm.missionTitle as string) || "",
        missionText: (vm.missionText as string) || "",
        missionIcon: (vm.missionIcon as string) || "",
      });

      const leadership = getSettingValue(settings, "aboutLeadership");
      const employeesRaw = Array.isArray(leadership.employees)
        ? leadership.employees
        : [];
      const importantDirectorsRaw = Array.isArray(leadership.importantDirectors)
        ? leadership.importantDirectors
        : [];
      leadershipForm.reset({
        employees: employeesRaw
          .map((e) => ({
            designation: readString(e, "designation"),
            name: readString(e, "name"),
          }))
          .filter((e) => e.designation || e.name),
        importantDirectors: importantDirectorsRaw
          .map((d) => ({
            name: readString(d, "name"),
            designation: readString(d, "designation"),
            bio: readString(d, "bio"),
            photoUrl: readString(d, "photoUrl"),
          }))
          .filter((d) => d.name || d.designation || d.bio || d.photoUrl),
      });

      setInitialized(true);
    }
  }, [settings, initialized, heroForm, vmForm, leadershipForm]);

  const handleSaveHero = async (values: HeroValues) => {
    try {
      await upsert.mutateAsync({
        key: "aboutHero",
        value: { title: values.title.trim(), subtitle: values.subtitle?.trim() || "" },
      });
      toast.success("Hero section saved");
    } catch (err) {
      toast.error(getApiError(err, "Failed to save hero section").message);
    }
  };

  const handleSaveVisionMission = async (values: VisionMissionValues) => {
    try {
      await upsert.mutateAsync({
        key: "aboutVisionMission",
        value: {
          visionTitle: values.visionTitle.trim(),
          visionText: values.visionText.trim(),
          visionIcon: values.visionIcon?.trim() || "",
          missionTitle: values.missionTitle.trim(),
          missionText: values.missionText.trim(),
          missionIcon: values.missionIcon?.trim() || "",
        },
      });
      toast.success("Vision & Mission saved");
    } catch (err) {
      toast.error(getApiError(err, "Failed to save vision & mission").message);
    }
  };

  const handleSaveLeadership = async (values: LeadershipValues) => {
    const flushedPhotos = await Promise.all(
      values.importantDirectors.map((_, idx) =>
        directorPhotoRefs.current[idx]?.flushUpload() ?? Promise.resolve(null),
      ),
    );
    try {
      await upsert.mutateAsync({
        key: "aboutLeadership",
        value: {
          employees: values.employees.map((e) => ({
            designation: e.designation.trim(),
            name: e.name.trim(),
          })),
          importantDirectors: values.importantDirectors.map((d, idx) => {
            const flushed = flushedPhotos[idx];
            const photoUrl = flushed?.url ?? (d.photoUrl !== PENDING_IMAGE ? d.photoUrl : "");
            return {
              name: d.name.trim(),
              designation: d.designation.trim(),
              bio: d.bio.trim(),
              photoUrl: photoUrl.trim(),
            };
          }),
        },
      });
      toast.success("Leadership saved");
    } catch (err) {
      toast.error(getApiError(err, "Failed to save leadership").message);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full min-h-0 w-full flex-1 flex-col space-y-3">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      <Tabs
        id="admin-about-settings"
        defaultValue="hero"
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <TabsList className="grid w-full shrink-0 grid-cols-3">
          <TabsTrigger value="hero">Hero</TabsTrigger>
          <TabsTrigger value="vision-mission">Vision & Mission</TabsTrigger>
          <TabsTrigger value="leadership">Leadership</TabsTrigger>
        </TabsList>

        <TabsContent
          value="hero"
          className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <Form {...heroForm}>
            <form onSubmit={heroForm.handleSubmit(handleSaveHero)} className="max-w-2xl space-y-3">
              <FormField
                control={heroForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} className="h-9" placeholder="About Us page title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={heroForm.control}
                name="subtitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subtitle</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} placeholder="A brief subtitle for the hero section" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" size="sm" className="h-9" disabled={upsert.isLoading}>
                {upsert.isLoading ? "Saving…" : "Save hero"}
              </Button>
            </form>
          </Form>
        </TabsContent>

        <TabsContent
          value="vision-mission"
          className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <Form {...vmForm}>
            <form
              onSubmit={vmForm.handleSubmit(handleSaveVisionMission)}
              className="max-w-2xl space-y-4"
            >
              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">Vision</p>
                <FormField
                  control={vmForm.control}
                  name="visionTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Our Vision" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={vmForm.control}
                  name="visionText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Text</FormLabel>
                      <FormControl>
                        <Textarea {...field} rows={3} placeholder="Describe the vision" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={vmForm.control}
                  name="visionIcon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icon Name (optional)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Eye, Target" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-3 border-t pt-4">
                <p className="text-sm font-medium text-muted-foreground">Mission</p>
                <FormField
                  control={vmForm.control}
                  name="missionTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Our Mission" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={vmForm.control}
                  name="missionText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Text</FormLabel>
                      <FormControl>
                        <Textarea {...field} rows={3} placeholder="Describe the mission" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={vmForm.control}
                  name="missionIcon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icon Name (optional)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g. Rocket, Heart" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button type="submit" size="sm" className="h-9" disabled={upsert.isLoading}>
                {upsert.isLoading ? "Saving…" : "Save vision & mission"}
              </Button>
            </form>
          </Form>
        </TabsContent>

        <TabsContent
          value="leadership"
          className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <Form {...leadershipForm}>
            <form
              onSubmit={leadershipForm.handleSubmit(handleSaveLeadership)}
              className="max-w-2xl space-y-6 pb-2"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Other employees</p>
                    <p className="text-xs text-muted-foreground">
                      Add roles like CTO, CFO, Academic Director.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-9 shrink-0"
                    onClick={() =>
                      employeesFieldArray.append({ designation: "", name: "" })
                    }
                    aria-label="Add employee"
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>

                <div className="space-y-3">
                  {employeesFieldArray.fields.map((field, idx) => (
                    <div
                      key={field.id}
                      className={cn(
                        "flex items-start gap-2 rounded-md border border-border bg-card p-3 transition-opacity",
                        employeesSortable.itemClassName(idx),
                      )}
                      {...employeesSortable.rowProps(idx)}
                    >
                      <SortableHandle
                        label={`Reorder employee ${idx + 1}`}
                        className="mt-0.5"
                        {...employeesSortable.handleProps(idx)}
                      />
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="grid gap-3 md:grid-cols-2">
                          <FormField
                            control={leadershipForm.control}
                            name={`employees.${idx}.designation`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Designation</FormLabel>
                                <FormControl>
                                  <Input {...field} className="h-9" placeholder="CTO" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={leadershipForm.control}
                            name={`employees.${idx}.name`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Name</FormLabel>
                                <FormControl>
                                  <Input {...field} className="h-9" placeholder="Aditya" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 text-destructive hover:text-destructive"
                        onClick={() => employeesFieldArray.remove(idx)}
                        aria-label="Delete employee"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                  {employeesFieldArray.fields.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No employees added yet.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Important directors</p>
                    <p className="text-xs text-muted-foreground">
                      Name, designation, one paragraph, and photo.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-9 shrink-0"
                    onClick={() => {
                      openNewDirector.current = true;
                      importantDirectorsFieldArray.append({
                        name: "",
                        designation: "",
                        bio: "",
                        photoUrl: "",
                      });
                    }}
                    aria-label="Add director"
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>

                {importantDirectorsFieldArray.fields.length > 0 ? (
                  <Accordion
                    type="multiple"
                    value={openDirectors}
                    onValueChange={setOpenDirectors}
                    className="space-y-2"
                  >
                    {importantDirectorsFieldArray.fields.map((field, idx) => {
                      const director = watchedDirectors?.[idx];
                      const title =
                        [director?.name?.trim(), director?.designation?.trim()]
                          .filter(Boolean)
                          .join(" · ") || `Director ${idx + 1}`;

                      return (
                        <AccordionItem
                          key={field.id}
                          value={field.id}
                          className={cn(
                            "rounded-md border border-border bg-card px-2 transition-opacity",
                            directorsSortable.itemClassName(idx),
                          )}
                          {...directorsSortable.rowProps(idx)}
                        >
                          <div className="flex items-center gap-1">
                            <SortableHandle
                              label={`Reorder director ${idx + 1}`}
                              {...directorsSortable.handleProps(idx)}
                            />
                            <AccordionTrigger className="min-w-0 flex-1 py-2.5 text-left text-sm hover:no-underline">
                              <span className="truncate">{title}</span>
                            </AccordionTrigger>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-9 shrink-0 text-destructive hover:text-destructive"
                              onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                setOpenDirectors((prev) =>
                                  prev.filter((id) => id !== field.id),
                                );
                                importantDirectorsFieldArray.remove(idx);
                              }}
                              aria-label="Delete director"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>

                          <AccordionContent className="px-1 pb-3">
                            <div className="space-y-3 pt-1">
                              <div className="grid gap-3 md:grid-cols-2">
                                <FormField
                                  control={leadershipForm.control}
                                  name={`importantDirectors.${idx}.name`}
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Name</FormLabel>
                                      <FormControl>
                                        <Input
                                          {...field}
                                          className="h-9"
                                          placeholder="Rehman"
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={leadershipForm.control}
                                  name={`importantDirectors.${idx}.designation`}
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Designation</FormLabel>
                                      <FormControl>
                                        <Input
                                          {...field}
                                          className="h-9"
                                          placeholder="Academic Director"
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </div>

                              <FormField
                                control={leadershipForm.control}
                                name={`importantDirectors.${idx}.bio`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>About (one paragraph)</FormLabel>
                                    <FormControl>
                                      <Textarea {...field} rows={4} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              <FormField
                                control={leadershipForm.control}
                                name={`importantDirectors.${idx}.photoUrl`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Photo</FormLabel>
                                    <FormControl>
                                      <FileUpload
                                        ref={(el) => {
                                          directorPhotoRefs.current[idx] = el;
                                        }}
                                        preview={
                                          field.value &&
                                          field.value !== PENDING_IMAGE
                                            ? field.value
                                            : null
                                        }
                                        value={null}
                                        deferUpload
                                        cropAspect={1}
                                        aspectClassName="aspect-square"
                                        folder="about-us"
                                        label="Upload director photo"
                                        onPendingFile={(file) => {
                                          if (file && !field.value) {
                                            leadershipForm.setValue(
                                              `importantDirectors.${idx}.photoUrl`,
                                              PENDING_IMAGE,
                                              { shouldValidate: true },
                                            );
                                          } else if (!file) {
                                            if (field.value === PENDING_IMAGE) {
                                              leadershipForm.setValue(
                                                `importantDirectors.${idx}.photoUrl`,
                                                "",
                                                { shouldValidate: true },
                                              );
                                            }
                                          }
                                        }}
                                        onUploadComplete={(_, url) =>
                                          leadershipForm.setValue(
                                            `importantDirectors.${idx}.photoUrl`,
                                            url,
                                            { shouldValidate: true },
                                          )
                                        }
                                        onRemove={() =>
                                          leadershipForm.setValue(
                                            `importantDirectors.${idx}.photoUrl`,
                                            "",
                                            { shouldValidate: true },
                                          )
                                        }
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No directors added yet.
                  </p>
                )}
              </div>

              <Button type="submit" size="sm" className="h-9" disabled={upsert.isLoading}>
                {upsert.isLoading ? "Saving…" : "Save leadership"}
              </Button>
            </form>
          </Form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
