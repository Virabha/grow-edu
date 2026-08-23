import { apiClient } from "@/lib/api/client";
import type {
  CertificateDesign,
  CertificatePreset,
  CertificateTemplate,
} from "../types";

export const certificatesApi = {
  presets: () =>
    apiClient
      .get<CertificatePreset[]>("/certificate-designs/presets")
      .then((r) => r.data),

  list: (includeArchived = false) =>
    apiClient
      .get<CertificateTemplate[]>("/certificate-designs", {
        params: includeArchived ? { includeArchived: "true" } : undefined,
      })
      .then((r) => r.data),

  read: (designId: string) =>
    apiClient
      .get<CertificateTemplate>(`/certificate-designs/${designId}`)
      .then((r) => r.data),

  create: (body: {
    name: string;
    description?: string;
    presetKey?: string;
    design?: Partial<CertificateDesign>;
  }) =>
    apiClient
      .post<CertificateTemplate>("/certificate-designs", body)
      .then((r) => r.data),

  update: (
    designId: string,
    body: {
      name?: string;
      description?: string;
      design?: Partial<CertificateDesign>;
      isArchived?: boolean;
    },
  ) =>
    apiClient
      .put<CertificateTemplate>(`/certificate-designs/${designId}`, body)
      .then((r) => r.data),

  duplicate: (designId: string) =>
    apiClient
      .post<CertificateTemplate>(`/certificate-designs/${designId}/duplicate`, {})
      .then((r) => r.data),

  makeDefault: (designId: string) =>
    apiClient
      .post<CertificateTemplate>(`/certificate-designs/${designId}/default`, {})
      .then((r) => r.data),

  remove: (designId: string) =>
    apiClient
      .delete<{ success: boolean }>(`/certificate-designs/${designId}`)
      .then((r) => r.data),

  assignToCourse: (batchId: string, designId: string | null) =>
    apiClient
      .put<{ batchId: string; certificateDesignId: string | null }>(
        `/certificate-designs/assign/${batchId}`,
        { designId },
      )
      .then((r) => r.data),
};
