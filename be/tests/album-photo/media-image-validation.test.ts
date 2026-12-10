import { describe, expect, it, vi } from "vitest";

vi.mock("../../src/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

import { MediaService } from "../../src/services/media.service";
import { HttpError } from "../../src/lib/http-error";
import { ALBUM_MAX_FILE_BYTES } from "../../src/schemas/album-photo.schema";

function makeFile(name: string, mimetype: string, buffer: Buffer): Express.Multer.File {
  return { originalname: name, mimetype, size: buffer.length, buffer } as Express.Multer.File;
}

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0, 0, 0, 0]), Buffer.from("WEBP")]);

function statusOf(fn: () => void): number | null {
  try {
    fn();
    return null;
  } catch (error: unknown) {
    return error instanceof HttpError ? error.status : -1;
  }
}

describe("MediaService.assertValidImageFile (ảnh album)", () => {
  it("chấp nhận JPG, PNG, WEBP hợp lệ", () => {
    expect(statusOf(() => MediaService.assertValidImageFile(makeFile("a.jpg", "image/jpeg", JPEG), ALBUM_MAX_FILE_BYTES))).toBeNull();
    expect(statusOf(() => MediaService.assertValidImageFile(makeFile("a.png", "image/png", PNG), ALBUM_MAX_FILE_BYTES))).toBeNull();
    expect(statusOf(() => MediaService.assertValidImageFile(makeFile("a.webp", "image/webp", WEBP), ALBUM_MAX_FILE_BYTES))).toBeNull();
  });

  it("từ chối file đổi đuôi .jpg nhưng nội dung không phải ảnh (magic bytes)", () => {
    const fake = makeFile("virus.jpg", "image/jpeg", Buffer.from("MZ not an image"));
    expect(statusOf(() => MediaService.assertValidImageFile(fake, ALBUM_MAX_FILE_BYTES))).toBe(400);
  });

  it("từ chối đuôi file không khớp mime", () => {
    expect(statusOf(() => MediaService.assertValidImageFile(makeFile("a.png", "image/jpeg", JPEG), ALBUM_MAX_FILE_BYTES))).toBe(400);
  });

  it("từ chối định dạng ngoài JPG/PNG/WEBP", () => {
    expect(statusOf(() => MediaService.assertValidImageFile(makeFile("a.gif", "image/gif", JPEG), ALBUM_MAX_FILE_BYTES))).toBe(400);
  });

  it("từ chối file vượt 10 MB (413) và file rỗng (400)", () => {
    const big = makeFile("big.jpg", "image/jpeg", Buffer.concat([JPEG, Buffer.alloc(ALBUM_MAX_FILE_BYTES)]));
    expect(statusOf(() => MediaService.assertValidImageFile(big, ALBUM_MAX_FILE_BYTES))).toBe(413);
    expect(statusOf(() => MediaService.assertValidImageFile(makeFile("e.jpg", "image/jpeg", Buffer.alloc(0)), ALBUM_MAX_FILE_BYTES))).toBe(400);
  });
});
