import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/http-error";
import { checkRateLimit } from "../lib/rate-limiter";
import { AlbumPhotoService } from "../services/album-photo.service";
import { AlbumPhotoParamsSchema, AlbumSlugParamSchema } from "../schemas/album-photo.schema";

function parseSlug(req: Request): string {
  const parsed = AlbumSlugParamSchema.safeParse(req.params);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.errors[0]?.message ?? "Slug thiệp không hợp lệ", "INVALID_PARAMS");
  }
  return parsed.data.slug;
}

function getUploadedFiles(req: Request): Express.Multer.File[] {
  const files = req.files;
  return Array.isArray(files) ? files : [];
}

export class AlbumPhotoController {
  /** GET /cards/by-slug/:slug/album/photos (đã qua guestListAccessGuard ở route) */
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const album = await AlbumPhotoService.getAlbum(parseSlug(req));
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ success: true, data: album });
    } catch (error: unknown) {
      next(error);
    }
  }

  /** POST /cards/by-slug/:slug/album/photos (multipart, field "photos") */
  static async add(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = parseSlug(req);

      const ip = req.ip || req.socket.remoteAddress || "unknown";
      await checkRateLimit(
        `ratelimit:album-upload:${ip}`,
        120,
        600,
        "Bạn tải ảnh quá nhiều trong thời gian ngắn. Vui lòng thử lại sau ít phút!"
      );

      const result = await AlbumPhotoService.addPhotos(slug, getUploadedFiles(req));
      res.setHeader("Cache-Control", "no-store");
      res.status(201).json({
        success: true,
        message: `Đã thêm ${result.addedCount} ảnh vào album`,
        data: result,
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  /** DELETE /cards/by-slug/:slug/album/photos/:photoId */
  static async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = AlbumPhotoParamsSchema.safeParse(req.params);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.errors[0]?.message ?? "Tham số không hợp lệ", "INVALID_PARAMS");
      }
      const album = await AlbumPhotoService.deletePhoto(parsed.data.slug, parsed.data.photoId);
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ success: true, message: "Đã xóa ảnh khỏi album", data: album });
    } catch (error: unknown) {
      next(error);
    }
  }

  /** PUT /cards/by-slug/:slug/album/sections */
  static async updateSections(req: Request, res: Response, next: NextFunction) {
    try {
      const album = await AlbumPhotoService.updateSections(parseSlug(req), req.body);
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ success: true, message: "Đã cập nhật ảnh theo mục", data: album });
    } catch (error: unknown) {
      next(error);
    }
  }
}
