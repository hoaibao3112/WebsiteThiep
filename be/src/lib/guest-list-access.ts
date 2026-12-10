import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { HttpError } from "./http-error";
import { checkRateLimit } from "./rate-limiter";

// Mã truy cập trang /gui-thiep. Nên đặt biến GUEST_LIST_ACCESS_CODE trên Render để đổi mã.
const DEFAULT_GUEST_LIST_CODE = "damcuoi";

export const GUEST_LIST_CODE_HEADER = "x-guest-list-code";

export function isValidGuestListCode(input: string): boolean {
  const expected = (process.env.GUEST_LIST_ACCESS_CODE || DEFAULT_GUEST_LIST_CODE).trim().toLowerCase();
  const a = Buffer.from(input.trim().toLowerCase());
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Xác thực mã truy cập /gui-thiep ở phía server (header `x-guest-list-code`).
 * Chỉ đếm các lần SAI mã để chống dò mã (30 lần / 10 phút / IP); lần đúng không bị giới hạn.
 */
export async function assertGuestListAccess(req: Request): Promise<void> {
  const code = req.headers[GUEST_LIST_CODE_HEADER];
  if (typeof code === "string" && code && isValidGuestListCode(code)) return;

  const ip = req.ip || req.socket.remoteAddress || "unknown";
  await checkRateLimit(
    `ratelimit:guestlist-badcode:${ip}`,
    30,
    600,
    "Bạn thử quá nhiều lần. Vui lòng thử lại sau ít phút!"
  );
  throw new HttpError(401, "Mã truy cập không đúng", "INVALID_ACCESS_CODE");
}

/**
 * Middleware: đặt TRƯỚC multer để request sai mã bị từ chối trước khi server đọc body upload vào RAM.
 */
export async function guestListAccessGuard(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    await assertGuestListAccess(req);
    next();
  } catch (error: unknown) {
    next(error);
  }
}