import { prisma } from "../lib/prisma";
import { checkRateLimit } from "../lib/rate-limiter";
import { RsvpSubmitInput } from "../lib/validators/rsvp.schema";
import { rsvpNotificationQueue } from "../queues/rsvp-notification.queue";
import { logger } from "../lib/logger";
import { HttpError } from "../lib/http-error";

export class RsvpService {
  /**
   * Submit phản hồi RSVP
   */
  static async submitRsvp(
    input: RsvpSubmitInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const { cardId, guestCode, guestToken, fullName, phone, status, guestCount, side, note } =
      input;

    // 1. Rate limiting bằng Redis: 1 IP chỉ được gửi tối đa 5 lần trong 5 phút
    if (meta?.ipAddress) {
      await checkRateLimit(
        `ratelimit:rsvp:${meta.ipAddress}:${cardId}`,
        5,
        300,
        "Bạn đã gửi xác nhận quá nhiều lần. Vui lòng thử lại sau 5 phút!"
      );
    }

    // 2. Kiểm tra thiệp tồn tại & đang hoạt động (public endpoint — không cần filter accountId)
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      select: {
        id: true,
        slug: true,
        status: true,
        expiredAt: true,
        telegramChatId: true,
        accountId: true,
      },
    });

    if (!card) {
      throw new HttpError(404, "Thiệp không tồn tại", "CARD_NOT_FOUND");
    }

    if (card.status !== "ACTIVE" || (card.expiredAt && card.expiredAt <= new Date())) {
      throw new HttpError(400, "Thiệp đã hết hạn hoặc tạm dừng nhận phản hồi", "CARD_INACTIVE_OR_EXPIRED");
    }

    // 3. Tìm Guest ID nếu có guestCode/guestToken
    let guestId: string | null = null;
    let resolvedName = fullName;
    let resolvedPhone = phone;
    if (guestCode || guestToken) {
      const orConditions = [
        ...(guestToken ? [{ guestToken }] : []),
        ...(guestCode ? [{ guestCode }] : []),
      ];
      const guest = await prisma.guest.findFirst({
        where: { accountId: card.accountId, cardId, OR: orConditions },
      });
      if (guest) {
        guestId = guest.id;
        resolvedName = guest.fullName;
        resolvedPhone = guest.phone || undefined;
      }
    }

    // 4. Lưu bản ghi RSVP vào Database
    const commonData = {
      fullName: guestId ? resolvedName : fullName,
      phone: guestId ? resolvedPhone : phone,
      status,
      guestCount,
      side,
      note,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    };

    let rsvp;
    if (guestId) {
      // Khách có danh sách → upsert theo guestId (cho phép cập nhật phản hồi)
      rsvp = await prisma.rsvpResponse.upsert({
        where: { cardId_guestId: { cardId, guestId } },
        create: {
          accountId: card.accountId,
          cardId,
          guestId,
          ...commonData,
        },
        update: commonData,
      });
    } else {
      // Khách vãng lai → tạo mới
      rsvp = await prisma.rsvpResponse.create({
        data: {
          accountId: card.accountId,
          cardId,
          ...commonData,
        },
      });
    }

    // 5. Đẩy Job vào hàng đợi BullMQ để bắn thông báo ngầm (Telegram/Zalo)
    if (card.telegramChatId) {
      // Fix #7: Gửi resolvedName / resolvedPhone (từ commonData) thay vì raw input
      await rsvpNotificationQueue.add("send-telegram-rsvp", {
        cardSlug: card.slug,
        telegramChatId: card.telegramChatId,
        fullName: commonData.fullName,
        phone: commonData.phone || undefined,
        status,
        guestCount,
        note: note || undefined,
        side,
      }).catch((error: unknown) => {
        logger.error({ error, cardId, rsvpId: rsvp.id }, "Không thể xếp hàng thông báo RSVP");
      });
    }

    return rsvp;
  }

  /**
   * Lấy thống kê RSVP cho Dashboard của Host
   */
  static async getRsvpStats(accountId: string, cardId: string) {
    // Multi-tenant check: Chỉ account sở hữu thiệp mới xem được thống kê
    const card = await prisma.card.findFirst({
      where: { id: cardId, accountId },
    });
    if (!card) throw new HttpError(404, "Không tìm thấy thiệp hoặc bạn không có quyền truy cập", "CARD_NOT_FOUND");

    const [totalAttending, totalDeclined, totalUndecided, totalGuestsCount, responses] =
      await Promise.all([
        prisma.rsvpResponse.count({
          where: { accountId, cardId, status: "ATTENDING" },
        }),
        prisma.rsvpResponse.count({
          where: { accountId, cardId, status: "DECLINED" },
        }),
        prisma.rsvpResponse.count({
          where: { accountId, cardId, status: "UNDECIDED" },
        }),
        prisma.rsvpResponse.aggregate({
          where: { accountId, cardId, status: "ATTENDING" },
          _sum: { guestCount: true },
        }),
        prisma.rsvpResponse.findMany({
          where: { accountId, cardId },
          orderBy: { createdAt: "desc" },
        }),
      ]);

    return {
      summary: {
        attendingCount: totalAttending,
        declinedCount: totalDeclined,
        undecidedCount: totalUndecided,
        totalAttendingGuests: totalGuestsCount._sum.guestCount || 0,
      },
      responses,
    };
  }

  /**
   * Danh sách xác nhận tham dự theo slug thiệp, dùng cho trang /gui-thiep (không cần đăng nhập,
   * được bảo vệ bằng mã truy cập ở controller). Chỉ trả các trường cần thiết.
   */
  static async getGuestListBySlug(slug: string) {
    const card = await prisma.card.findFirst({
      where: { slug },
      select: { id: true, accountId: true },
    });
    if (!card) throw new HttpError(404, "Thiệp không tồn tại", "CARD_NOT_FOUND");

    const responses = await prisma.rsvpResponse.findMany({
      where: { cardId: card.id, accountId: card.accountId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        fullName: true,
        phone: true,
        status: true,
        guestCount: true,
        side: true,
        note: true,
        createdAt: true,
      },
    });

    return { responses };
  }
}