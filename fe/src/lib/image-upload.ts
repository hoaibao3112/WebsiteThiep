import { ApiClient } from "./api";

/**
 * Nén ảnh phía client bằng HTMLCanvas để tối ưu dung lượng (tương thích cả iPhone, Android và Laptop)
 */
export async function compressImage(file: File, maxWidth = 1600, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Safari/iOS không xuất được WebP mà âm thầm trả PNG (nặng hơn nhiều), khi đó chuyển sang JPEG.
        // Ảnh gốc là PNG thì giữ PNG để không mất nền trong suốt.
        let dataUrl = canvas.toDataURL("image/webp", quality);
        if (!dataUrl.startsWith("data:image/webp") && file.type !== "image/png") {
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        resolve(dataUrl);
      };
      img.onerror = () => {
        resolve(event.target?.result as string);
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Upload 1 file ảnh lên server hoặc fallback về compressed Base64
 */
export async function uploadSingleImage(file: File): Promise<string> {
  // 1. Nén ảnh trước
  const compressedBase64 = await compressImage(file);

  // 2. Thử gửi lên backend qua FormData (ưu tiên bản đã nén nếu file gốc > 350KB hoặc định dạng lạ để tải lên cực nhanh)
  try {
    let uploadFile = file;
    const lowerMime = (file.type || "").toLowerCase();
    const isSupportedMime = ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(lowerMime);
    if (!isSupportedMime || file.size > 350 * 1024) {
      uploadFile = await dataUrlOrBlobToUploadFile(compressedBase64, 0);
    }
    const formData = new FormData();
    formData.append("file", uploadFile);

    const res = await ApiClient.request<{ url: string }>("/media/upload", {
      method: "POST",
      body: formData,
    });

    if (res.success && res.data?.url) {
      // Nếu server trả về relative path "/uploads/..." thì chỉ nối origin khi có NEXT_PUBLIC_API_URL
      if (res.data.url.startsWith("/")) {
        const apiBase = process.env.NEXT_PUBLIC_API_URL;
        if (apiBase) {
          const origin = apiBase.replace(/\/api\/?$/, "");
          return `${origin}${res.data.url}`;
        }
      }
      return res.data.url;
    }
  } catch (err) {
    console.warn("Upload ảnh lên server thất bại, sử dụng fallback client-side:", err);
  }

  // Fallback an toàn 100% bằng base64 nén siêu nhẹ
  return compressedBase64;
}

export function isLocalImageUrl(value: unknown): value is string {
  return typeof value === "string" && (value.startsWith("blob:") || value.startsWith("data:image/"));
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) {
    throw new Error("Định dạng dữ liệu ảnh không hợp lệ.");
  }
  const header = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+)/i);
  const mime = (mimeMatch?.[1] || "image/webp").toLowerCase().trim();
  const isBase64 = /;base64/i.test(header);

  if (isBase64) {
    const cleaned = body.replace(/\s+/g, "");
    const padLen = (4 - (cleaned.length % 4)) % 4;
    const padded = padLen ? cleaned.padEnd(cleaned.length + padLen, "=") : cleaned;
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  return new Blob([decodeURIComponent(body)], { type: mime });
}

async function localImageUrlToBlob(localUrl: string): Promise<Blob> {
  if (localUrl.startsWith("data:")) {
    return dataUrlToBlob(localUrl);
  }
  const resp = await fetch(localUrl);
  return resp.blob();
}

async function dataUrlOrBlobToUploadFile(localUrl: string, index = 0): Promise<File> {
  const blob = await localImageUrlToBlob(localUrl);
  const normalizedMime = (blob.type || "image/webp").toLowerCase().split(";")[0].trim();

  if (MIME_TO_EXT[normalizedMime]) {
    const ext = MIME_TO_EXT[normalizedMime];
    return new File([blob], `photo-${Date.now()}-${index}${ext}`, { type: normalizedMime });
  }

  // Nếu định dạng không nằm trong danh sách hỗ trợ (vd: HEIC/BMP/GIF), nén lại thành WebP chuẩn
  const rawFile = new File([blob], `photo-${Date.now()}-${index}.png`, { type: normalizedMime || "image/png" });
  const webpDataUrl = await compressImage(rawFile, 1600, 0.85);
  const webpBlob = await localImageUrlToBlob(webpDataUrl);
  const webpMime = (webpBlob.type || "image/webp").toLowerCase().split(";")[0].trim();
  const webpExt = MIME_TO_EXT[webpMime] || ".webp";
  return new File([webpBlob], `photo-${Date.now()}-${index}${webpExt}`, { type: MIME_TO_EXT[webpMime] ? webpMime : "image/webp" });
}

/**
 * Upload bắt buộc 1 URL ảnh cục bộ (blob: hoặc data:image/) lên máy chủ.
 * Ném lỗi rõ ràng nếu thất bại, tuyệt đối không trả lại data:image/.
 */
export async function uploadImageFromUrlStrict(localUrl: string, index = 0): Promise<string> {
  if (!isLocalImageUrl(localUrl)) return localUrl;

  const file = await dataUrlOrBlobToUploadFile(localUrl, index);
  const formData = new FormData();
  formData.append("file", file);

  const res = await ApiClient.request<{ url: string }>("/media/upload", {
    method: "POST",
    body: formData,
  });

  if (!res.success || !res.data?.url) {
    throw new Error(
      res.error || "Không thể tải ảnh lên máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử chọn ảnh khác."
    );
  }

  if (res.data.url.startsWith("/") && process.env.NEXT_PUBLIC_API_URL) {
    const origin = process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, "");
    return `${origin}${res.data.url}`;
  }

  return res.data.url;
}

/**
 * Quét đệ quy toàn bộ payload (photos, categoryData, canvasDocument, canvasElements, album3d...)
 * để tải mọi ảnh blob: / data:image/ lên máy chủ trước khi lưu hoặc xuất bản.
 * Tự động chống trùng lặp nếu cùng 1 ảnh xuất hiện ở nhiều vị trí.
 */
export async function ensureUploadedImagesInPayload<T>(payload: T): Promise<T> {
  const uploadCache = new Map<string, Promise<string>>();
  let counter = 0;

  // Giới hạn tối đa 4 upload song song để không làm nghẽn server Render khi thiệp có tới 100 ảnh
  const MAX_CONCURRENT_UPLOADS = 4;
  let activeUploads = 0;
  const waitQueue: Array<() => void> = [];

  const runWithLimit = async <R,>(fn: () => Promise<R>): Promise<R> => {
    if (activeUploads >= MAX_CONCURRENT_UPLOADS) {
      await new Promise<void>((resolve) => waitQueue.push(resolve));
    }
    activeUploads++;
    try {
      return await fn();
    } finally {
      activeUploads--;
      const next = waitQueue.shift();
      if (next) next();
    }
  };

  const getUploadedUrl = (localUrl: string): Promise<string> => {
    const existing = uploadCache.get(localUrl);
    if (existing) return existing;
    const idx = counter++;
    const promise = runWithLimit(() => uploadImageFromUrlStrict(localUrl, idx));
    uploadCache.set(localUrl, promise);
    return promise;
  };

  const transformNode = async (node: unknown): Promise<unknown> => {
    if (isLocalImageUrl(node)) {
      return getUploadedUrl(node);
    }
    if (Array.isArray(node)) {
      return Promise.all(node.map((item) => transformNode(item)));
    }
    if (node && typeof node === "object") {
      if (node instanceof Date) return node;
      const entries = Object.entries(node as Record<string, unknown>);
      const resolvedEntries = await Promise.all(
        entries.map(async ([key, val]) => [key, await transformNode(val)] as const)
      );
      return Object.fromEntries(resolvedEntries);
    }
    return node;
  };

  return (await transformNode(payload)) as T;
}
