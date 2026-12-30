"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";

interface StorageUploadOptions {
  folder?: string;
  accept?: string;
  maxBytes?: number;
  onUploadComplete: (key: string, url: string) => void;
  onFileSelect?: (file: File) => void;
}

export function useStorageUpload({
  folder = "courses",
  accept = "image/*",
  maxBytes,
  onUploadComplete,
  onFileSelect,
}: StorageUploadOptions) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const openFilePicker = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const uploadFile = useCallback(
    async (file: File) => {
      if (maxBytes !== undefined && file.size > maxBytes) {
        const message = `${file.name} is larger than ${Math.round(maxBytes / (1024 * 1024))} MB`;
        toast.error(message);
        throw new Error(message);
      }
      onFileSelect?.(file);
      setUploading(true);
      setProgress(0);

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", folder);

        const { data } = await apiClient.post<{ url: string; key: string }>(
          "/files/storage/upload-url",
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total && progressEvent.total > 0) {
                setProgress(
                  Math.round((progressEvent.loaded * 100) / progressEvent.total),
                );
              }
            },
            timeout: 300000,
          },
        );

        setProgress(100);
        toast.success("Upload successful");
        onUploadComplete(data.key, data.url);
        return data;
      } catch (error: unknown) {
        setProgress(0);
        toast.error(getApiError(error, "Upload failed").message);
        throw error;
      } finally {
        setUploading(false);
      }
    },
    [folder, maxBytes, onFileSelect, onUploadComplete],
  );

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await uploadFile(file);
      } catch {
        return;
      } finally {
        e.target.value = "";
      }
    },
    [uploadFile],
  );

  return {
    inputRef,
    uploading,
    progress,
    openFilePicker,
    handleFileChange,
    uploadFile,
    accept,
  };
}
