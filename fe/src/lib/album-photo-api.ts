import { API_BASE_URL, ApiClient, getCsrfToken, type ApiResult } from "./api";
import { compressImage } from "./image-upload";
import { ALBUM_ACCEPTED_MIME_TYPES } from "./album-photo-limits";
import type { PhotoSectionsConfig } from "@/types/card.types";

export interface AlbumPhoto {
  id: string;
  url: string;
  thumbUrl: string | null;
  caption: string | null;
  isCover: boolean;
  sortOrder: number;
}

export interface AlbumState {
  photos: AlbumPhoto[];
  count: number;
  max: number;
  remaining: number;
  sections?: PhotoSectionsConfig;
}

export interface AlbumAddResult extends AlbumState {
  addedCount: number;
}

export type AlbumUploadOutcome =
  | { ok: true; data: AlbumAddResult }
  | { ok: false; status: number; code?: string; error: string };

const ACCESS_CODE_HEADER = "x-guest-list-code";
/** File nhỏ hơn mức này được gửi nguyên bản; lớn hơn thì nén phía client để upload nhanh và nhẹ. */
const COMPRESS_THRESHOLD_BYTES = 400 * 1024;

function albumPath(slug: string): string {
  return `/cards/by-slug/${encodeURIComponent(slug)}/album/photos`;
}

export function fetchAlbum(slug: string, accessCode: string): Promise<ApiResult<AlbumState>> {
  return ApiClient.request<AlbumState>(albumPath(slug), { headers: { [ACCESS_CODE_HEADER]: accessCode } });
}

export function deleteAlbumPhoto(slug: string, accessCode: string, photoId: string): Promise<ApiResult<AlbumState>> {
  return ApiClient.request<AlbumState>(`${albumPath(slug)}/${encodeURIComponent(photoId)}`, {
    method: "DELETE",
    headers: { [ACCESS_CODE_HEADER]: accessCode },
  });
}

export function updateAlbumSections(
  slug: string,
  accessCode: string,
  sections: PhotoSectionsConfig
): Promise<ApiResult<AlbumState>> {
  return ApiClient.request<AlbumState>(`/cards/by-slug/${encodeURIComponent(slug)}/album/sections`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      [ACCESS_CODE_HEADER]: accessCode,
    },
    body: JSON.stringify(sections),
  });
}

/** Nén ảnh lớn xuống WebP/JPEG (tối đa 1920px, quality 0.82) trước khi gửi; lỗi hoặc không nhẹ hơn thì dùng file gốc. */
export async function prepareFileForUpload(file: File): Promise<File> {
  if (file.size <= COMPRESS_THRESHOLD_BYTES) return file;
  try {
    const dataUrl = await compressImage(file, 1920, 0.82);
    const blob = await (await fetch(dataUrl)).blob();
    const acceptedType = (ALBUM_ACCEPTED_MIME_TYPES as readonly string[]).includes(blob.type);
    if (!acceptedType || blob.size >= file.size) return file;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    const extension = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
    return new File([blob], `${baseName}.${extension}`, { type: blob.type });
  } catch {
    return file;
  }
}

interface UploadPayload {
  success?: boolean;
  data?: AlbumAddResult;
  error?: string;
  code?: string;
}

function parsePayload(text: string): UploadPayload {
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === "object" && parsed !== null ? (parsed as UploadPayload) : {};
  } catch {
    return {};
  }
}

function describeUploadFailure(status: number, payload: UploadPayload): string {
  if (status === 401) return "Mã truy cập không đúng. Hãy khóa lại và nhập lại mật khẩu.";
  if (status === 409) return payload.error || "Album đã đủ 100 ảnh.";
  if (status === 413) return "Ảnh vượt quá dung lượng cho phép (tối đa 10 MB).";
  if (status === 429) return "Bạn tải ảnh quá nhiều. Vui lòng thử lại sau ít phút.";
  if (status === 0) return "Mất kết nối mạng. Vui lòng thử lại.";
  if (status >= 500) return "Máy chủ đang bận, vui lòng thử lại sau.";
  return payload.error || "Không thể tải ảnh lên.";
}

/** Upload 1 ảnh (multipart) bằng XHR để có tiến trình theo từng file. */
export function uploadAlbumFile(
  slug: string,
  accessCode: string,
  file: File,
  onProgress: (percent: number) => void,
  signal?: AbortSignal
): Promise<AlbumUploadOutcome> {
  return new Promise<AlbumUploadOutcome>((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}${albumPath(slug)}`);
    xhr.timeout = 120_000;
    xhr.setRequestHeader(ACCESS_CODE_HEADER, accessCode);
    const csrfToken = getCsrfToken();
    if (csrfToken) xhr.setRequestHeader("X-CSRF-Token", csrfToken);

    xhr.upload.onprogress = (event: ProgressEvent) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    const fail = (status: number, payload: UploadPayload = {}): void =>
      resolve({ ok: false, status, code: payload.code, error: describeUploadFailure(status, payload) });

    xhr.onload = () => {
      const payload = parsePayload(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300 && payload.success && payload.data) {
        onProgress(100);
        resolve({ ok: true, data: payload.data });
      } else {
        fail(xhr.status, payload);
      }
    };
    xhr.onerror = () => fail(0);
    xhr.ontimeout = () => fail(0);
    xhr.onabort = () => resolve({ ok: false, status: 0, code: "ABORTED", error: "Đã hủy tải lên." });

    signal?.addEventListener("abort", () => xhr.abort(), { once: true });

    const form = new FormData();
    form.append("photos", file, file.name);
    xhr.send(form);
  });
}
