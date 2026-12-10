import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import { logger } from "../lib/logger";
import { MediaService } from "./media.service";
import {
  ALBUM_MAX_FILE_BYTES,
  ALBUM_MAX_PHOTOS,
  AlbumUploadFilesMetaSchema,
  evaluateAlbumCapacity,
  PHOTO_SECTION_KEYS,
  type PhotoSectionsConfig,
  PhotoSectionsUpdateSchema,
} from "../schemas/album-photo.schema";

const PHOTO_SELECT = {
  id: true,
  url: true,
  thumbUrl: true,
  caption: true,
  isCover: true,
  sortOrder: true,
} as const;

const UPLOAD_CONCURRENCY = 4;
const TX_OPTIONS = { timeout: 20_000, maxWait: 10_000 } as const;

export interface AlbumPhotoDto {
  id: string;
  url: string;
  thumbUrl: string | null;
  caption: string | null;
  isCover: boolean;
  sortOrder: number;
}

export interface AlbumState {
  photos: AlbumPhotoDto[];
  count: number;
  max: number;
  remaining: number;
  sections: PhotoSectionsConfig;
}

export interface AlbumAddResult extends AlbumState {
  addedCount: number;
}

interface UploadedImage {
  url: string;
  thumbUrl: string;
}

type JsonObject = { [key: string]: Prisma.JsonValue };

function isJsonObject(value: Prisma.JsonValue | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function photoOrderBy(): Prisma.CardPhotoOrderByWithRelationInput[] {
  return [{ sortOrder: "asc" }, { createdAt: "asc" }];
}

function extractPhotoSections(categoryData: Prisma.JsonValue | undefined): PhotoSectionsConfig {
  if (!isJsonObject(categoryData)) return {};
  const raw = categoryData.photoSections;
  if (!isJsonObject(raw)) return {};
  const result: PhotoSectionsConfig = {};
  for (const key of PHOTO_SECTION_KEYS) {
    const list = raw[key];
    if (Array.isArray(list)) {
      result[key] = list.filter((item): item is string => typeof item === "string" && item.length > 0);
    }
  }
  return result;
}

function sanitizeSectionsAgainstPhotos(
  sections: PhotoSectionsConfig,
  validPhotoIds: ReadonlySet<string>
): PhotoSectionsConfig {
  const cleaned: PhotoSectionsConfig = {};
  for (const key of PHOTO_SECTION_KEYS) {
    const list = sections[key];
    if (list !== undefined) {
      cleaned[key] = Array.from(new Set(list)).filter((id) => validPhotoIds.has(id));
    }
  }
  return cleaned;
}

function toAlbumState(photos: AlbumPhotoDto[], sections: PhotoSectionsConfig = {}): AlbumState {
  return {
    photos,
    count: photos.length,
    max: ALBUM_MAX_PHOTOS,
    remaining: evaluateAlbumCapacity(photos.length, 0).remaining,
    sections,
  };
}

/**
 * Dựng lại `categoryData.photos` từ danh sách CardPhoto (nguồn chính), giữ lại các trường phụ
 * (vd. category/alt) của ảnh cũ khớp theo url. Các key khác trong categoryData không bị đụng tới.
 */
export function buildCategoryDataWithPhotos(
  categoryData: Prisma.JsonValue,
  photos: readonly AlbumPhotoDto[]
): Prisma.InputJsonObject {
  const base: JsonObject = isJsonObject(categoryData) ? categoryData : {};
  const previous = Array.isArray(base.photos) ? base.photos : [];

  const extrasByUrl = new Map<string, JsonObject>();
  for (const item of previous) {
    if (isJsonObject(item) && typeof item.url === "string") extrasByUrl.set(item.url, item);
  }

  const nextPhotos = photos.map((photo) => ({
    ...(extrasByUrl.get(photo.url) ?? {}),
    id: photo.id,
    url: photo.url,
    thumbUrl: photo.thumbUrl,
    caption: photo.caption,
    isCover: photo.isCover,
  }));

  return { ...base, photos: nextPhotos };
}

/**
 * Hợp nhất an toàn `categoryData.album3d.pages` với danh sách `CardPhoto` hiện có:
 * - Giữ nguyên thứ tự và caption của các trang hiện có mà ảnh vẫn còn tồn tại.
 * - Chỉ loại bỏ các trang tương ứng với ảnh đã bị xóa khỏi `CardPhoto`.
 * - Chỉ thêm các ảnh mới (chưa có trong `pages`) vào cuối danh sách.
 */
export function buildCategoryDataWithAlbum3DPages(
  categoryData: Prisma.JsonValue,
  photos: readonly AlbumPhotoDto[]
): Prisma.InputJsonObject {
  const base: JsonObject = isJsonObject(categoryData) ? categoryData : {};
  const existingAlbum3d: JsonObject = isJsonObject(base.album3d) ? base.album3d : {};
  const existingPages = Array.isArray(existingAlbum3d.pages) ? existingAlbum3d.pages : [];

  const photoById = new Map<string, AlbumPhotoDto>();
  const photoByUrl = new Map<string, AlbumPhotoDto>();
  for (const photo of photos) {
    photoById.set(photo.id, photo);
    photoByUrl.set(photo.url, photo);
  }

  const seenPhotoIds = new Set<string>();
  const mergedPages: Array<{ id: string; url: string; caption: string | null; sortOrder: number }> = [];

  for (const rawPage of existingPages) {
    if (!isJsonObject(rawPage)) continue;
    const pageId = typeof rawPage.id === "string" ? rawPage.id : undefined;
    const pageUrl = typeof rawPage.url === "string" ? rawPage.url : undefined;
    const matched = (pageId && photoById.get(pageId)) || (pageUrl && photoByUrl.get(pageUrl));
    if (!matched || seenPhotoIds.has(matched.id)) continue;

    seenPhotoIds.add(matched.id);
    const preservedCaption =
      rawPage.caption === null || typeof rawPage.caption === "string"
        ? (rawPage.caption as string | null)
        : matched.caption;

    mergedPages.push({
      id: matched.id,
      url: matched.url,
      caption: preservedCaption,
      sortOrder: mergedPages.length,
    });
  }

  for (const photo of photos) {
    if (seenPhotoIds.has(photo.id)) continue;
    seenPhotoIds.add(photo.id);
    mergedPages.push({
      id: photo.id,
      url: photo.url,
      caption: photo.caption,
      sortOrder: mergedPages.length,
    });
  }

  return { ...base, album3d: { ...existingAlbum3d, pages: mergedPages } };
}

function assertCapacity(currentCount: number, incomingCount: number): void {
  const capacity = evaluateAlbumCapacity(currentCount, incomingCount);
  if (capacity.fits) return;

  const message =
    capacity.remaining === 0
      ? `Album đã đủ ${ALBUM_MAX_PHOTOS} ảnh. Hãy xóa bớt ảnh trước khi thêm mới.`
      : `Album chỉ còn ${capacity.remaining} chỗ trống, không thể thêm ${incomingCount} ảnh.`;
  throw new HttpError(409, message, "ALBUM_LIMIT_EXCEEDED", {
    max: ALBUM_MAX_PHOTOS,
    count: currentCount,
    remaining: capacity.remaining,
  });
}

/** Khóa dòng thiệp trong transaction để các request thêm/xóa song song được xử lý tuần tự. */
async function lockCardRow(tx: Prisma.TransactionClient, cardId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "cards" WHERE id = ${cardId} FOR UPDATE`;
}

/**
 * Đồng bộ categoryData.photos + categoryData.album3d.pages (nguồn trang của khung Album 3D thật)
 * rồi tăng version (để editor đang mở phát hiện xung đột thay vì ghi đè).
 */
async function persistPhotosSnapshot(
  tx: Prisma.TransactionClient,
  cardId: string
): Promise<{ photos: AlbumPhotoDto[]; sections: PhotoSectionsConfig }> {
  const photos = await tx.cardPhoto.findMany({
    where: { cardId },
    orderBy: photoOrderBy(),
    select: PHOTO_SELECT,
  });
  const card = await tx.card.findUniqueOrThrow({
    where: { id: cardId },
    select: { categoryData: true },
  });
  const validIds = new Set(photos.map((p) => p.id));
  const currentSections = extractPhotoSections(card.categoryData);
  const cleanedSections = sanitizeSectionsAgainstPhotos(currentSections, validIds);
  const withPhotos = buildCategoryDataWithPhotos(card.categoryData, photos);
  const withAlbum3D = buildCategoryDataWithAlbum3DPages(withPhotos as Prisma.JsonValue, photos);
  const finalCategoryData: Prisma.InputJsonObject =
    Object.keys(cleanedSections).length > 0
      ? { ...withAlbum3D, photoSections: cleanedSections as Prisma.InputJsonObject }
      : withAlbum3D;
  await tx.card.update({
    where: { id: cardId },
    data: {
      categoryData: finalCategoryData,
      version: { increment: 1 },
    },
  });
  return { photos, sections: cleanedSections };
}

function getConfiguredStorageHosts(): ReadonlySet<string> {
  const hosts = new Set<string>();
  const rawAllowed = process.env.STORAGE_ALLOWED_DOMAINS;
  if (rawAllowed) {
    for (const entry of rawAllowed.split(",")) {
      const host = entry.trim().toLowerCase();
      if (host) hosts.add(host);
    }
  }
  const hasCloudinaryConfig = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
  if (hasCloudinaryConfig || hosts.size === 0) {
    hosts.add("res.cloudinary.com");
  }
  return hosts;
}

function isUrlOnStorageProvider(rawUrl: string, allowedHosts: ReadonlySet<string>): boolean {
  try {
    const parsed = new URL(rawUrl);
    return allowedHosts.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** Xóa file trên storage theo cấu hình provider. Log cảnh báo nếu gặp URL không khớp provider nào. */
async function removeStoredFiles(urls: readonly string[]): Promise<void> {
  const allowedHosts = getConfiguredStorageHosts();
  const matchedUrls: string[] = [];

  for (const url of urls) {
    if (isUrlOnStorageProvider(url, allowedHosts)) {
      matchedUrls.push(url);
    } else {
      logger.warn(
        { url, allowedHosts: Array.from(allowedHosts) },
        "URL ảnh không khớp provider lưu trữ hiện tại, bỏ qua xóa file trên storage"
      );
    }
  }

  const results = await Promise.allSettled(matchedUrls.map((url) => MediaService.deleteByUrl(url)));
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      logger.error({ err: result.reason, url: matchedUrls[index] }, "Không thể xóa file ảnh album trên storage");
    }
  });
}

export class AlbumPhotoService {
  private static async findCardOrThrow(slug: string): Promise<{ id: string; accountId: string }> {
    const card = await prisma.card.findUnique({
      where: { slug },
      select: { id: true, accountId: true },
    });
    if (!card) throw new HttpError(404, "Không tìm thấy thiệp theo slug này", "CARD_NOT_FOUND");
    return card;
  }

  static async getAlbum(slug: string): Promise<AlbumState> {
    const card = await AlbumPhotoService.findCardOrThrow(slug);
    const [photos, cardRow] = await Promise.all([
      prisma.cardPhoto.findMany({
        where: { cardId: card.id },
        orderBy: photoOrderBy(),
        select: PHOTO_SELECT,
      }),
      prisma.card.findUnique({
        where: { id: card.id },
        select: { categoryData: true },
      }),
    ]);
    const validIds = new Set(photos.map((p) => p.id));
    const sections = sanitizeSectionsAgainstPhotos(extractPhotoSections(cardRow?.categoryData), validIds);
    return toAlbumState(photos, sections);
  }

  /**
   * Thêm ảnh vào album. Thứ tự: validate file → đếm số ảnh hiện có → kiểm tra slot →
   * upload → (transaction có khóa dòng) đếm lại + ghi DB. Ghi DB thất bại thì xóa file vừa upload.
   * Không bao giờ nhận một phần: nếu không đủ slot cho TOÀN BỘ file trong request thì từ chối cả request.
   */
  static async addPhotos(slug: string, files: readonly Express.Multer.File[]): Promise<AlbumAddResult> {
    const meta = AlbumUploadFilesMetaSchema.safeParse(
      files.map((file) => ({
        originalname: file.originalname,
        mimetype: file.mimetype.toLowerCase(),
        size: file.size,
      }))
    );
    if (!meta.success) {
      throw new HttpError(400, meta.error.errors[0]?.message ?? "Dữ liệu ảnh không hợp lệ", "INVALID_FILE");
    }
    // Kiểm tra nội dung (magic bytes) toàn bộ file TRƯỚC khi đụng storage -> không upload nửa vời
    files.forEach((file) => MediaService.assertValidImageFile(file, ALBUM_MAX_FILE_BYTES));

    const card = await AlbumPhotoService.findCardOrThrow(slug);

    const existingCount = await prisma.cardPhoto.count({ where: { cardId: card.id } });
    assertCapacity(existingCount, files.length);

    const uploaded = await AlbumPhotoService.uploadAll(files, card.accountId, card.id);

    try {
      const snapshot = await prisma.$transaction(async (tx) => {
        await lockCardRow(tx, card.id);

        const aggregate = await tx.cardPhoto.aggregate({
          where: { cardId: card.id },
          _count: { _all: true },
          _max: { sortOrder: true },
        });
        // Kiểm tra lại trong lúc ghi để chặn race condition khi upload song song
        assertCapacity(aggregate._count._all, uploaded.length);

        const coverCount = await tx.cardPhoto.count({ where: { cardId: card.id, isCover: true } });
        let nextSortOrder = (aggregate._max.sortOrder ?? -1) + 1;

        for (const [index, image] of uploaded.entries()) {
          await tx.cardPhoto.create({
            data: {
              accountId: card.accountId,
              cardId: card.id,
              url: image.url,
              thumbUrl: image.thumbUrl,
              caption: null,
              isCover: coverCount === 0 && index === 0,
              sortOrder: nextSortOrder,
            },
          });
          nextSortOrder += 1;
        }

        return persistPhotosSnapshot(tx, card.id);
      }, TX_OPTIONS);

      return { ...toAlbumState(snapshot.photos, snapshot.sections), addedCount: uploaded.length };
    } catch (error: unknown) {
      await removeStoredFiles(uploaded.map((image) => image.url));
      throw error;
    }
  }

  /** Xóa một ảnh của đúng thiệp này (ảnh thuộc thiệp khác -> 404), rồi xóa file trên storage. */
  static async deletePhoto(slug: string, photoId: string): Promise<AlbumState> {
    const card = await AlbumPhotoService.findCardOrThrow(slug);

    const photo = await prisma.cardPhoto.findFirst({
      where: { id: photoId, cardId: card.id },
      select: { id: true, url: true, isCover: true },
    });
    if (!photo) throw new HttpError(404, "Không tìm thấy ảnh trong album này", "PHOTO_NOT_FOUND");

    const snapshot = await prisma.$transaction(async (tx) => {
      await lockCardRow(tx, card.id);

      const removed = await tx.cardPhoto.deleteMany({ where: { id: photo.id, cardId: card.id } });
      if (removed.count !== 1) {
        throw new HttpError(404, "Ảnh đã được xóa trước đó", "PHOTO_NOT_FOUND");
      }

      if (photo.isCover) {
        const nextCover = await tx.cardPhoto.findFirst({
          where: { cardId: card.id },
          orderBy: photoOrderBy(),
          select: { id: true },
        });
        if (nextCover) {
          await tx.cardPhoto.update({ where: { id: nextCover.id }, data: { isCover: true } });
        }
      }

      return persistPhotosSnapshot(tx, card.id);
    }, TX_OPTIONS);

    await removeStoredFiles([photo.url]);
    return toAlbumState(snapshot.photos, snapshot.sections);
  }

  /** Cập nhật danh sách photoId cho từng mục hiển thị trên thiệp (Khung vòm, Cô Dâu, Chú Rể, Kỷ Niệm, Album). */
  static async updateSections(slug: string, rawInput: unknown): Promise<AlbumState> {
    const parsed = PhotoSectionsUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.errors[0]?.message ?? "Dữ liệu phân mục ảnh không hợp lệ", "INVALID_SECTIONS");
    }

    const card = await AlbumPhotoService.findCardOrThrow(slug);

    return prisma.$transaction(async (tx) => {
      await lockCardRow(tx, card.id);

      const [photos, cardRow] = await Promise.all([
        tx.cardPhoto.findMany({
          where: { cardId: card.id },
          orderBy: photoOrderBy(),
          select: PHOTO_SELECT,
        }),
        tx.card.findUniqueOrThrow({
          where: { id: card.id },
          select: { categoryData: true },
        }),
      ]);

      const validIds = new Set(photos.map((p) => p.id));
      const existing = extractPhotoSections(cardRow.categoryData);
      const merged: PhotoSectionsConfig = { ...existing };

      for (const key of PHOTO_SECTION_KEYS) {
        const incoming = parsed.data[key];
        if (incoming !== undefined) {
          merged[key] = incoming;
        }
      }

      const cleaned = sanitizeSectionsAgainstPhotos(merged, validIds);
      const base: JsonObject = isJsonObject(cardRow.categoryData) ? cardRow.categoryData : {};
      await tx.card.update({
        where: { id: card.id },
        data: {
          categoryData: {
            ...base,
            photoSections: cleaned as Prisma.InputJsonObject,
          },
          version: { increment: 1 },
        },
      });

      return toAlbumState(photos, cleaned);
    }, TX_OPTIONS);
  }

  private static async uploadAll(
    files: readonly Express.Multer.File[],
    accountId: string,
    cardId: string
  ): Promise<UploadedImage[]> {
    const uploaded: UploadedImage[] = [];

    for (let start = 0; start < files.length; start += UPLOAD_CONCURRENCY) {
      const chunk = files.slice(start, start + UPLOAD_CONCURRENCY);
      const settled = await Promise.allSettled(
        chunk.map((file) => MediaService.uploadAlbumPhoto(file, accountId, cardId, ALBUM_MAX_FILE_BYTES))
      );

      let failed = false;
      let failureReason: unknown;
      for (const result of settled) {
        if (result.status === "fulfilled") {
          uploaded.push(result.value);
        } else if (!failed) {
          failed = true;
          failureReason = result.reason;
        }
      }

      if (failed) {
        await removeStoredFiles(uploaded.map((image) => image.url));
        throw failureReason;
      }
    }

    return uploaded;
  }
}
