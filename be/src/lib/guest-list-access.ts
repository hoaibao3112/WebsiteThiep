import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { HttpError } from "./http-error";
import { checkRateLimit } from "./rate-limiter";

export const GUEST_LIST_CODE_HEADER = "x-guest-list-code";
const DERIVED_CODE_LENGTH = 12;

/**
 * Đọc secret server để sinh/kiểm tra mã truy cập riêng cho từng thiệp.
 * Bắt buộc phải cấu hình GUEST_LIST_ACCESS_SECRET — không fallback sang giá trị mặc định.
 */
export function getGuestListAccessSecret(): string {
  const secret = process.env.GUEST_LIST_ACCESS_SECRET?.trim();
  if (!secret) {
    throw new Error("Missing GUEST_LIST_ACCESS_SECRET environment variable");
  }
  return secret;
}

/** Sinh mã truy cập riêng theo từng card (slug hoặc cardId) bằng HMAC-SHA256. */
export function deriveGuestListCode(cardKey: string): string {
  const normalizedKey = cardKey.trim();
  if (!normalizedKey) {
    throw new HttpError(400, "Thiếu thông tin thiệp để xác thực", "INVALID_PARAMS");
  }
  const secret = getGuestListAccessSecret();
  return createHmac("sha256", secret)
    .update(normalizedKey)
    .digest("hex")
    .slice(0, DERIVED_CODE_LENGTH);
}

/** So sánh constant-time mã khách gửi lên với mã riêng của thiệp (`cardKey`: slug hoặc cardId). */
export function isValidGuestListCode(input: string, cardKey: string): boolean {
  const trimmedInput = input.trim().toLowerCase();
  const trimmedKey = cardKey.trim();
  if (!trimmedInput || !trimmedKey) return false;

  // GUEST_LIST_ACCESS_CODE (nếu có) là một mật khẩu cố định dùng chung; không có thì dùng mã riêng theo thiệp.
  const fixedCode = process.env.GUEST_LIST_ACCESS_CODE?.trim().toLowerCase();
  const expected = fixedCode || deriveGuestListCode(trimmedKey);
  const a = Buffer.from(trimmedInput);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function extractCardKey(req: Request): string {
  const candidate =
    req.params?.slug ??
    req.params?.cardId ??
    (typeof req.body === "object" && req.body !== null
      ? (req.body as Record<string, unknown>).slug ?? (req.body as Record<string, unknown>).cardId
      : undefined);

  if (typeof candidate !== "string" || !candidate.trim()) {
    throw new HttpError(400, "Thiếu mã định danh thiệp (slug hoặc cardId)", "INVALID_PARAMS");
  }
  return candidate.trim();
}

/**
 * Xác thực mã truy cập /gui-thiep ở phía server (header `x-guest-list-code`) theo từng thiệp.
 * Chỉ đếm các lần SAI mã để chống dò mã (30 lần / 10 phút / IP); lần đúng không bị giới hạn.
 */
export async function assertGuestListAccess(req: Request): Promise<void> {
  const cardKey = extractCardKey(req);
  const code = req.headers[GUEST_LIST_CODE_HEADER];
  if (typeof code === "string" && code && isValidGuestListCode(code, cardKey)) return;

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
