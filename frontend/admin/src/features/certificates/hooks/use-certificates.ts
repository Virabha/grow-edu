"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiError } from "@/lib/api/errors";
import { readinessKeys } from "@/features/courses/hooks/use-course-readiness";
import { certificatesApi } from "../api/certificates.api";
import type { CertificateDesign } from "../types";

const keys = {
  all: ["certificate-designs"] as const,
  list: (includeArchived: boolean) =>
    ["certificate-designs", "list", includeArchived] as const,
  detail: (designId: string) =>
    ["certificate-designs", "detail", designId] as const,
  presets: ["certificate-designs", "presets"] as const,
};

function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: keys.all });
}

export function useCertificatePresets() {
  return useQuery({
    queryKey: keys.presets,
    queryFn: () => certificatesApi.presets(),
    staleTime: 60 * 60 * 1000,
  });
}

export function useCertificateTemplates(includeArchived = false) {
  return useQuery({
    queryKey: keys.list(includeArchived),
    queryFn: () => certificatesApi.list(includeArchived),
  });
}

export function useCertificateTemplate(designId: string | null) {
  return useQuery({
    queryKey: keys.detail(designId ?? ""),
    queryFn: () => certificatesApi.read(designId!),
    enabled: !!designId,
  });
}

export function useCreateCertificateTemplate() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: {
      name: string;
      description?: string;
      presetKey?: string;
      design?: Partial<CertificateDesign>;
    }) => certificatesApi.create(body),
    onSuccess: () => {
      refresh();
      toast.success("Template added");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not add the template").message),
  });
}

export function useUpdateCertificateTemplate() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      designId,
      body,
    }: {
      designId: string;
      body: {
        name?: string;
        description?: string;
        design?: Partial<CertificateDesign>;
        isArchived?: boolean;
      };
    }) => certificatesApi.update(designId, body),
    onSuccess: () => {
      refresh();
      toast.success("Template saved");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not save the template").message),
  });
}

export function useDuplicateCertificateTemplate() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (designId: string) => certificatesApi.duplicate(designId),
    onSuccess: () => {
      refresh();
      toast.success("Template duplicated");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not duplicate").message),
  });
}

export function useMakeDefaultTemplate() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (designId: string) => certificatesApi.makeDefault(designId),
    onSuccess: () => {
      refresh();
      toast.success("Set as the default template");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not set the default").message),
  });
}

export function useDeleteCertificateTemplate() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (designId: string) => certificatesApi.remove(designId),
    onSuccess: () => {
      refresh();
      toast.success("Template deleted");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not delete the template").message),
  });
}

export function useAssignCertificateToCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      batchId,
      designId,
    }: {
      batchId: string;
      designId: string | null;
    }) => certificatesApi.assignToCourse(batchId, designId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["batches"] });
      qc.invalidateQueries({ queryKey: readinessKeys.all });
      toast.success("Certificate template attached");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not attach the template").message),
  });
}
