import { apiClient } from "./client";

/**
 * Upload a file to storage. Returns the public CDN URL.
 * `type` is a folder hint (any string accepted by backend).
 */
export type UploadType =
    | "batch"
    | "profile"
    | "lesson"
    | "payment-proofs"
    | "qr"
    | "thumbnails"
    | "documents"
    | "misc"
    | "attachments";

export interface UploadedFile {
    key: string;
    url: string;
}

export async function uploadFileWithKey(
    file: File,
    type: UploadType = "misc",
): Promise<UploadedFile> {
    const keyRes = await apiClient.post<{ key: string; uploadEndpoint?: string }>(
        "/storage/upload-key",
        { type, fileName: file.name, contentType: file.type },
    );
    const key = keyRes.data.key;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("key", key);

    const uploadRes = await apiClient.post<{ url: string; key: string }>(
        "/storage/upload",
        formData,
        { headers: { "Content-Type": "multipart/form-data" }, timeout: 300000 },
    );
    return { key: uploadRes.data.key ?? key, url: uploadRes.data.url };
}

export async function uploadFile(file: File, type: UploadType = "misc"): Promise<string> {
    const keyRes = await apiClient.post<{ key: string; uploadEndpoint?: string }>(
        "/storage/upload-key",
        { type, fileName: file.name },
    );
    const key = keyRes.data.key;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("key", key);

    const uploadRes = await apiClient.post<{ url: string; key: string }>(
        "/storage/upload",
        formData,
        { headers: { "Content-Type": "multipart/form-data" }, timeout: 300000 },
    );
    return uploadRes.data.url;
}
