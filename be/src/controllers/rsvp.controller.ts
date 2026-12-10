import { Request, Response, NextFunction } from "express";
import { RsvpService } from "../services/rsvp.service";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { checkRateLimit } from "../lib/rate-limiter";
import { HttpError } from "../lib/http-error";
import { isValidGuestListCode } from "../lib/guest-list-access";

export class RsvpController {
  static async submit(req: Request, res: Response, next: NextFunction) {
    try {
      // req.body đã được validate bởi middleware validate(RsvpSubmitSchema)
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = req.headers["user-agent"];

      const rsvp = await RsvpService.submitRsvp(req.body, {
        ipAddress,
        userAgent,
      });

      res.status(201).json({
        success: true,
        message: "Xác nhận tham dự thành công!",
        data: rsvp,
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  static async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const accountId = req.user?.accountId;
      if (!accountId) {
        return res.status(401).json({
          success: false,
          error: "Thiếu thông tin xác thực - lỗi hệ thống",
        });
      }

      const cardId = req.params.cardId as string;
      const stats = await RsvpService.getRsvpStats(accountId, cardId);
      res.status(200).json({ success: true, data: stats });
    } catch (error: unknown) {
      next(error);
    }
  }

  /**
   * GET /rsvp/by-slug/:slug/guest-list — xem danh sách xác nhận bằng mã truy cập (không cần đăng nhập).
   * Mã gửi qua header `x-guest-list-code`.
   */
  static async getGuestList(req: Request, res: Response, next: NextFunction) {
    try {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      // Chống dò mã: tối đa 30 lần / 10 phút / IP
      await checkRateLimit(
        `ratelimit:guestlist:${ip}`,
        30,
        600,
        "Bạn thử quá nhiều lần. Vui lòng thử lại sau ít phút!"
      );

      const slug = req.params.slug as string;
      const code = req.headers["x-guest-list-code"];
      if (typeof code !== "string" || !code || !slug || !isValidGuestListCode(code, slug)) {
        throw new HttpError(401, "Mã truy cập không đúng", "INVALID_ACCESS_CODE");
      }
      const data = await RsvpService.getGuestListBySlug(slug);
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ success: true, data });
    } catch (error: unknown) {
      next(error);
    }
  }
}