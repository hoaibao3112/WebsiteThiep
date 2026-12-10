import crypto from "node:crypto";

/**
 * Gộp danh sách trang của khung Album 3D (`categoryData.album3d.pages`) từ hai nguồn:
 * - ảnh khách/chủ tiệc upload ở /gui-thiep (bảng CardPhoto, đánh dấu source = "guest");
 * - trang do chủ thiệp tự thêm trong editor (ví dụ import Google Drive, source = "owner").
 *
 * Quy tắc:
 * - Trang guest: chỉ giữ khi ảnh còn trong CardPhoto (ảnh đã xóa thì bỏ), giữ thứ tự editor đã sắp xếp.
 * - Trang owner: giữ nguyên.
 * - Ảnh guest có trong CardPhoto nhưng chưa có trong danh sách: nối vào cuối theo thứ tự DB.
 */
export interface AlbumPageEntry {
  id: string;
  url: string;
  caption?: string;
  aspectRatio?: "portrait" | "landscape" | "square";
  sortOrder: number;
  source: "guest" | "owner";
}

export interface AlbumPhotoSource {
  id: string;
  url: string;
  caption: string | null;
}

type LooseRecord = Record<string, unknown>;

function isRecord(value: unknown): value is LooseRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toOwnerPage(item: LooseRecord, url: string): AlbumPageEntry {
  const id = typeof item.id === "string" && item.id.length > 0 ? item.id : `owner-${crypto.randomUUID()}`;
  const page: AlbumPageEntry = { id, url, sortOrder: 0, source: "owner" };
  if (typeof item.caption === "string" && item.caption.length > 0) page.caption = item.caption;
  if (item.aspectRatio === "portrait" || item.aspectRatio === "landscape" || item.aspectRatio === "square") {
    page.aspectRatio = item.aspectRatio;
  }
  return page;
}

function toGuestPage(photo: AlbumPhotoSource): AlbumPageEntry {
  return {
    id: photo.id,
    url: photo.url,
    ...(photo.caption ? { caption: photo.caption } : {}),
    sortOrder: 0,
    source: "guest",
  };
}

export function mergeAlbumPages(existingPages: unknown, photos: readonly AlbumPhotoSource[]): AlbumPageEntry[] {
  const photoByUrl = new Map(photos.map((photo) => [photo.url, photo] as const));
  const placed = new Set<string>();
  const result: AlbumPageEntry[] = [];
  const list: unknown[] = Array.isArray(existingPages) ? existingPages : [];

  for (const item of list) {
    if (!isRecord(item) || typeof item.url !== "string" || item.url.length === 0) continue;
    const url = item.url;
    const photo = photoByUrl.get(url);
    const isGuest = item.source === "guest" || photo !== undefined;

    if (isGuest) {
      // Ảnh guest đã bị xóa khỏi CardPhoto (hoặc trùng) thì bỏ qua
      if (!photo || placed.has(url)) continue;
      placed.add(url);
      result.push(toGuestPage(photo));
      continue;
    }

    result.push(toOwnerPage(item, url));
  }

  for (const photo of photos) {
    if (placed.has(photo.url)) continue;
    placed.add(photo.url);
    result.push(toGuestPage(photo));
  }

  return result.map((page, sortOrder) => ({ ...page, sortOrder }));
}