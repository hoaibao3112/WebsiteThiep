import { z } from "zod";

/** Giới hạn cứng số ảnh trong một album. */
export const ALBUM_MAX_PHOTOS = 100;
/** Dung lượng tối đa mỗi file (10 MB). */
export const ALBUM_MAX_FILE_BYTES = 10 * 1024 * 1024;
/** Số file tối đa trong một request upload. */
export const ALBUM_MAX_FILES_PER_REQUEST = 20;
/** Tên field multipart chứa file ảnh. */
export const ALBUM_UPLOAD_FIELD = "photos";

export const ALBUM_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const PHOTO_SECTION_KEYS = ["heroArch", "bride", "groom", "gallery", "album"] as const;
export type PhotoSectionKey = (typeof PHOTO_SECTION_KEYS)[number];

export type PhotoSectionsConfig = Partial<Record<PhotoSectionKey, string[]>>;

const PhotoSectionIdsSchema = z
  .array(z.string().trim().min(1, "Mã ảnh không hợp lệ").max(64, "Mã ảnh quá dài"))
  .max(ALBUM_MAX_PHOTOS, `Mỗi mục tối đa ${ALBUM_MAX_PHOTOS} ảnh`)
  .optional();

export const PhotoSectionsUpdateSchema = z
  .object({
    heroArch: PhotoSectionIdsSchema,
    bride: PhotoSectionIdsSchema,
    groom: PhotoSectionIdsSchema,
    gallery: PhotoSectionIdsSchema,
    album: PhotoSectionIdsSchema,
  })
  .strict();

export const AlbumSlugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Thiếu slug thiệp")
    .max(100, "Slug thiệp quá dài")
    .regex(/^[A-Za-z0-9_-]+$/, "Slug thiệp không hợp lệ"),
});

export const AlbumPhotoParamsSchema = AlbumSlugParamSchema.extend({
  photoId: z.string().trim().min(1, "Thiếu mã ảnh").max(64, "Mã ảnh không hợp lệ"),
});

/** Metadata của file upload (không chứa buffer) — dùng để validate trước khi đụng storage. */
export const AlbumUploadFileMetaSchema = z.object({
  originalname: z.string().min(1).max(255),
  mimetype: z.enum(ALBUM_ALLOWED_MIME_TYPES, {
    errorMap: () => ({ message: "Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP" }),
  }),
  size: z
    .number()
    .int()
    .positive("File ảnh rỗng")
    .max(ALBUM_MAX_FILE_BYTES, "Mỗi ảnh tối đa 10 MB"),
});

export const AlbumUploadFilesMetaSchema = z
  .array(AlbumUploadFileMetaSchema)
  .min(1, "Vui lòng chọn ít nhất 1 ảnh")
  .max(ALBUM_MAX_FILES_PER_REQUEST, `Mỗi lần tải lên tối đa ${ALBUM_MAX_FILES_PER_REQUEST} ảnh`);

export interface AlbumCapacity {
  /** Số slot còn trống hiện tại. */
  remaining: number;
  /** Số ảnh mới có thể nhận (≤ incoming). */
  acceptable: number;
  /** Số ảnh mới bị loại do hết slot. */
  overflow: number;
  /** true nếu toàn bộ `incoming` ảnh đều vừa. */
  fits: boolean;
}

/** Tính sức chứa album. Thuần (pure) — dùng chung cho kiểm tra trước upload và trong transaction. */
export function evaluateAlbumCapacity(
  currentCount: number,
  incomingCount: number,
  max: number = ALBUM_MAX_PHOTOS
): AlbumCapacity {
  const remaining = Math.max(0, max - Math.max(0, currentCount));
  const incoming = Math.max(0, incomingCount);
  const acceptable = Math.min(remaining, incoming);
  return { remaining, acceptable, overflow: incoming - acceptable, fits: incoming <= remaining };
}
