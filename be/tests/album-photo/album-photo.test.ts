import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";

interface PhotoRow {
  id: string;
  cardId: string;
  accountId: string;
  url: string;
  thumbUrl: string | null;
  caption: string | null;
  isCover: boolean;
  sortOrder: number;
  createdAt: number;
}

interface WhereClause {
  id?: string;
  cardId?: string;
  isCover?: boolean;
  slug?: string;
}

const CARD = { id: "card-1", accountId: "acc-1", slug: "thiep-549194" } as const;
const OTHER_CARD_ID = "card-2";

const store = vi.hoisted(() => ({
  rows: [] as PhotoRow[],
  seq: 0,
  categoryData: {} as unknown,
  version: 0,
}));

function matches(row: PhotoRow, where: WhereClause | undefined): boolean {
  if (!where) return true;
  if (where.id !== undefined && row.id !== where.id) return false;
  if (where.cardId !== undefined && row.cardId !== where.cardId) return false;
  if (where.isCover !== undefined && row.isCover !== where.isCover) return false;
  return true;
}

function sorted(rows: PhotoRow[]): PhotoRow[] {
  return [...rows].sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);
}

const db = vi.hoisted(() => ({
  card: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    update: vi.fn(),
  },
  cardPhoto: {
    count: vi.fn(),
    aggregate: vi.fn(),
    create: vi.fn(),
    findMany: vi.fn(),
    findFirst: vi.fn(),
    deleteMany: vi.fn(),
    update: vi.fn(),
  },
  $queryRaw: vi.fn(),
}));

const prismaMock = vi.hoisted(() => ({
  ...db,
  $transaction: vi.fn(async (callback: (tx: typeof db) => Promise<unknown>) => callback(db)),
}));

const mediaMock = vi.hoisted(() => ({
  assertValidImageFile: vi.fn(),
  uploadAlbumPhoto: vi.fn(),
  deleteByUrl: vi.fn(),
}));

vi.mock("../../src/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("../../src/lib/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("../../src/lib/rate-limiter", () => ({ checkRateLimit: vi.fn(async () => undefined) }));
vi.mock("../../src/services/media.service", () => ({ MediaService: mediaMock }));

import {
  AlbumPhotoService,
  buildCategoryDataWithAlbum3DPages,
  buildCategoryDataWithPhotos,
} from "../../src/services/album-photo.service";
import { ALBUM_MAX_PHOTOS, evaluateAlbumCapacity } from "../../src/schemas/album-photo.schema";
import {
  assertGuestListAccess,
  deriveGuestListCode,
  guestListAccessGuard,
  isValidGuestListCode,
} from "../../src/lib/guest-list-access";
import { logger } from "../../src/lib/logger";
import { HttpError } from "../../src/lib/http-error";

function seed(count: number, cardId: string = CARD.id): void {
  for (let i = 0; i < count; i += 1) {
    store.seq += 1;
    store.rows.push({
      id: `seed-${cardId}-${store.seq}`,
      cardId,
      accountId: CARD.accountId,
      url: `https://res.cloudinary.com/demo/image/upload/v1/seed-${store.seq}.jpg`,
      thumbUrl: null,
      caption: null,
      isCover: store.rows.filter((r) => r.cardId === cardId).length === 0,
      sortOrder: store.seq,
      createdAt: store.seq,
    });
  }
}

function makeFile(name: string, mimetype: string = "image/jpeg"): Express.Multer.File {
  return {
    originalname: name,
    mimetype,
    size: 2048,
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]),
  } as Express.Multer.File;
}

function makeFiles(n: number): Express.Multer.File[] {
  return Array.from({ length: n }, (_, i) => makeFile(`new-${i}.jpg`));
}

async function expectHttpError(promise: Promise<unknown>, status: number, code: string): Promise<HttpError> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e
  );
  expect(error).toBeInstanceOf(HttpError);
  const httpError = error as HttpError;
  expect(httpError.status).toBe(status);
  expect(httpError.code).toBe(code);
  return httpError;
}

beforeEach(() => {
  store.rows = [];
  store.seq = 0;
  store.categoryData = { photos: [], keep: "giữ nguyên" };
  store.version = 0;

  db.card.findUnique.mockImplementation(async ({ where }: { where: WhereClause }) =>
    where.slug === CARD.slug ? { id: CARD.id, accountId: CARD.accountId } : null
  );
  db.card.findUniqueOrThrow.mockImplementation(async () => ({ categoryData: store.categoryData }));
  db.card.update.mockImplementation(async ({ data }: { data: { categoryData: unknown } }) => {
    store.categoryData = data.categoryData;
    store.version += 1;
    return {};
  });

  db.cardPhoto.count.mockImplementation(async ({ where }: { where: WhereClause }) =>
    store.rows.filter((r) => matches(r, where)).length
  );
  db.cardPhoto.aggregate.mockImplementation(async ({ where }: { where: WhereClause }) => {
    const rows = store.rows.filter((r) => matches(r, where));
    return {
      _count: { _all: rows.length },
      _max: { sortOrder: rows.length ? Math.max(...rows.map((r) => r.sortOrder)) : null },
    };
  });
  db.cardPhoto.create.mockImplementation(async ({ data }: { data: Omit<PhotoRow, "id" | "createdAt"> }) => {
    store.seq += 1;
    const row: PhotoRow = { ...data, id: `photo-${store.seq}`, createdAt: store.seq };
    store.rows.push(row);
    return row;
  });
  db.cardPhoto.findMany.mockImplementation(async ({ where }: { where: WhereClause }) =>
    sorted(store.rows.filter((r) => matches(r, where)))
  );
  db.cardPhoto.findFirst.mockImplementation(async ({ where }: { where: WhereClause }) =>
    sorted(store.rows.filter((r) => matches(r, where)))[0] ?? null
  );
  db.cardPhoto.deleteMany.mockImplementation(async ({ where }: { where: WhereClause }) => {
    const before = store.rows.length;
    store.rows = store.rows.filter((r) => !matches(r, where));
    return { count: before - store.rows.length };
  });
  db.cardPhoto.update.mockImplementation(
    async ({ where, data }: { where: { id: string }; data: Partial<PhotoRow> }) => {
      const row = store.rows.find((r) => r.id === where.id);
      if (row) Object.assign(row, data);
      return row;
    }
  );
  db.$queryRaw.mockResolvedValue([]);

  mediaMock.assertValidImageFile.mockImplementation(() => undefined);
  mediaMock.uploadAlbumPhoto.mockImplementation(async (file: Express.Multer.File) => ({
    url: `https://res.cloudinary.com/demo/image/upload/v1/${file.originalname}`,
    thumbUrl: `https://res.cloudinary.com/demo/image/upload/c_fill/v1/${file.originalname}`,
  }));
  mediaMock.deleteByUrl.mockResolvedValue(undefined);
});

describe("evaluateAlbumCapacity — biên giới hạn 100 ảnh", () => {
  it("99 + 1 vừa đủ", () => {
    expect(evaluateAlbumCapacity(99, 1)).toEqual({ remaining: 1, acceptable: 1, overflow: 0, fits: true });
  });

  it("100 + 1 bị chặn", () => {
    expect(evaluateAlbumCapacity(100, 1)).toEqual({ remaining: 0, acceptable: 0, overflow: 1, fits: false });
  });

  it("chọn 10 ảnh nhưng chỉ còn 3 slot -> nhận 3, loại 7", () => {
    expect(evaluateAlbumCapacity(97, 10)).toEqual({ remaining: 3, acceptable: 3, overflow: 7, fits: false });
  });

  it("số ảnh hiện có vượt trần (dữ liệu cũ) vẫn không trả slot âm", () => {
    expect(evaluateAlbumCapacity(120, 1).remaining).toBe(0);
  });
});

describe("AlbumPhotoService.addPhotos — giới hạn 100 ảnh", () => {
  it("99 ảnh + 1 ảnh mới -> thành công, đủ 100, hết slot", async () => {
    seed(99);
    const result = await AlbumPhotoService.addPhotos(CARD.slug, makeFiles(1));

    expect(result.addedCount).toBe(1);
    expect(result.count).toBe(ALBUM_MAX_PHOTOS);
    expect(result.remaining).toBe(0);
    expect(store.rows).toHaveLength(100);
  });

  it("100 ảnh + 1 ảnh mới -> 409, KHÔNG upload, DB không đổi", async () => {
    seed(100);
    await expectHttpError(AlbumPhotoService.addPhotos(CARD.slug, makeFiles(1)), 409, "ALBUM_LIMIT_EXCEEDED");

    expect(mediaMock.uploadAlbumPhoto).not.toHaveBeenCalled();
    expect(store.rows).toHaveLength(100);
  });

  it("chọn 10 ảnh khi chỉ còn 3 slot -> từ chối cả request (không nhận nửa vời)", async () => {
    seed(97);
    const error = await expectHttpError(
      AlbumPhotoService.addPhotos(CARD.slug, makeFiles(10)),
      409,
      "ALBUM_LIMIT_EXCEEDED"
    );

    expect(error.details).toMatchObject({ max: 100, count: 97, remaining: 3 });
    expect(mediaMock.uploadAlbumPhoto).not.toHaveBeenCalled();
    expect(store.rows).toHaveLength(97);
  });

  it("race: kiểm tra trước thấy còn slot nhưng trong transaction đã đầy -> 409 và dọn file vừa upload", async () => {
    seed(100);
    // Mô phỏng request khác vừa chèn ảnh sau lần đếm đầu tiên
    db.cardPhoto.count.mockResolvedValueOnce(99);

    await expectHttpError(AlbumPhotoService.addPhotos(CARD.slug, makeFiles(1)), 409, "ALBUM_LIMIT_EXCEEDED");

    expect(mediaMock.uploadAlbumPhoto).toHaveBeenCalledTimes(1);
    expect(mediaMock.deleteByUrl).toHaveBeenCalledTimes(1);
    expect(db.cardPhoto.create).not.toHaveBeenCalled();
    expect(store.rows).toHaveLength(100);
  });

  it("khóa dòng thiệp (FOR UPDATE) trước khi đếm và ghi", async () => {
    seed(1);
    await AlbumPhotoService.addPhotos(CARD.slug, makeFiles(1));
    expect(db.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it("ghi DB thất bại giữa chừng -> xóa toàn bộ file đã upload và ném lại lỗi", async () => {
    seed(5);
    db.cardPhoto.create
      .mockImplementationOnce(async ({ data }: { data: Omit<PhotoRow, "id" | "createdAt"> }) => {
        store.seq += 1;
        const row: PhotoRow = { ...data, id: `photo-${store.seq}`, createdAt: store.seq };
        store.rows.push(row);
        return row;
      })
      .mockRejectedValueOnce(new Error("db down"));

    await expect(AlbumPhotoService.addPhotos(CARD.slug, makeFiles(2))).rejects.toThrow("db down");

    expect(mediaMock.deleteByUrl).toHaveBeenCalledTimes(2);
  });

  it("upload một file thất bại -> dọn các file đã upload, không ghi DB", async () => {
    seed(5);
    mediaMock.uploadAlbumPhoto
      .mockResolvedValueOnce({ url: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg", thumbUrl: "t" })
      .mockRejectedValueOnce(new HttpError(502, "boom", "STORAGE_UPLOAD_FAILED"))
      .mockResolvedValueOnce({ url: "https://res.cloudinary.com/demo/image/upload/v1/c.jpg", thumbUrl: "t" });

    await expectHttpError(AlbumPhotoService.addPhotos(CARD.slug, makeFiles(3)), 502, "STORAGE_UPLOAD_FAILED");

    expect(mediaMock.deleteByUrl).toHaveBeenCalledTimes(2);
    expect(db.cardPhoto.create).not.toHaveBeenCalled();
    expect(store.rows).toHaveLength(5);
  });

  it("định dạng không hỗ trợ -> 400 trước khi upload", async () => {
    await expectHttpError(
      AlbumPhotoService.addPhotos(CARD.slug, [makeFile("tai-lieu.pdf", "application/pdf")]),
      400,
      "INVALID_FILE"
    );
    expect(mediaMock.uploadAlbumPhoto).not.toHaveBeenCalled();
  });

  it("slug không tồn tại -> 404", async () => {
    await expectHttpError(AlbumPhotoService.addPhotos("khong-ton-tai", makeFiles(1)), 404, "CARD_NOT_FOUND");
    expect(mediaMock.uploadAlbumPhoto).not.toHaveBeenCalled();
  });

  it("ảnh đầu tiên của album rỗng trở thành ảnh bìa và đồng bộ vào categoryData.photos", async () => {
    const result = await AlbumPhotoService.addPhotos(CARD.slug, makeFiles(2));

    expect(result.photos[0]?.isCover).toBe(true);
    expect(result.photos[1]?.isCover).toBe(false);
    const synced = store.categoryData as { keep: string; photos: Array<{ url: string }> };
    expect(synced.keep).toBe("giữ nguyên");
    expect(synced.photos).toHaveLength(2);
    expect(store.version).toBe(1);
  });
});

describe("AlbumPhotoService.deletePhoto", () => {
  it("xóa ảnh khi đầy 100 -> còn 99 và thêm lại được 1 ảnh mới", async () => {
    seed(100);
    const target = store.rows[50];
    if (!target) throw new Error("seed lỗi");

    const afterDelete = await AlbumPhotoService.deletePhoto(CARD.slug, target.id);
    expect(afterDelete.count).toBe(99);
    expect(afterDelete.remaining).toBe(1);
    expect(mediaMock.deleteByUrl).toHaveBeenCalledWith(target.url);

    const afterAdd = await AlbumPhotoService.addPhotos(CARD.slug, makeFiles(1));
    expect(afterAdd.count).toBe(100);
    expect(afterAdd.remaining).toBe(0);
  });

  it("ảnh thuộc thiệp khác -> 404, không xóa DB hay storage", async () => {
    seed(3);
    seed(2, OTHER_CARD_ID);
    const foreign = store.rows.find((r) => r.cardId === OTHER_CARD_ID);
    if (!foreign) throw new Error("seed lỗi");

    await expectHttpError(AlbumPhotoService.deletePhoto(CARD.slug, foreign.id), 404, "PHOTO_NOT_FOUND");

    expect(store.rows).toHaveLength(5);
    expect(mediaMock.deleteByUrl).not.toHaveBeenCalled();
  });

  it("xóa ảnh bìa -> ảnh kế tiếp được chọn làm bìa", async () => {
    seed(3);
    const cover = store.rows.find((r) => r.isCover);
    if (!cover) throw new Error("seed lỗi");

    const result = await AlbumPhotoService.deletePhoto(CARD.slug, cover.id);

    expect(result.photos.filter((p) => p.isCover)).toHaveLength(1);
    expect(result.photos.some((p) => p.id === cover.id)).toBe(false);
  });

  it("xóa file storage thất bại vẫn trả thành công (chỉ ghi log, không lộ lỗi nội bộ)", async () => {
    seed(2);
    mediaMock.deleteByUrl.mockRejectedValueOnce(new Error("cloudinary secret detail"));
    const target = store.rows[1];
    if (!target) throw new Error("seed lỗi");

    const result = await AlbumPhotoService.deletePhoto(CARD.slug, target.id);
    expect(result.count).toBe(1);
  });

  it("cảnh báo logger.warn khi xóa ảnh có URL không thuộc provider lưu trữ đã cấu hình", async () => {
    seed(1);
    const target = store.rows[0];
    if (!target) throw new Error("seed lỗi");
    target.url = "https://untrusted-cdn.example.com/photo.jpg";

    const warnSpy = vi.mocked(logger.warn);
    warnSpy.mockClear();

    const result = await AlbumPhotoService.deletePhoto(CARD.slug, target.id);
    expect(result.count).toBe(0);
    expect(mediaMock.deleteByUrl).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });
});

describe("buildCategoryDataWithAlbum3DPages (merge an toàn)", () => {
  it("giữ nguyên thứ tự & caption đã chỉnh tay, chỉ xóa trang của ảnh đã mất và thêm ảnh mới vào cuối", () => {
    const result = buildCategoryDataWithAlbum3DPages(
      {
        album3d: {
          theme: "gold",
          pages: [
            { id: "p2", url: "u2", caption: "Caption sửa tay", sortOrder: 0 },
            { id: "p-deleted", url: "u-deleted", caption: "Đã xóa", sortOrder: 1 },
            { id: "p1", url: "u1", caption: null, sortOrder: 2 },
          ],
        },
      },
      [
        { id: "p1", url: "u1", thumbUrl: null, caption: "Gốc 1", isCover: true, sortOrder: 0 },
        { id: "p2", url: "u2", thumbUrl: null, caption: "Gốc 2", isCover: false, sortOrder: 1 },
        { id: "p3", url: "u3", thumbUrl: null, caption: "Ảnh mới", isCover: false, sortOrder: 2 },
      ]
    );

    expect(result).toEqual({
      album3d: {
        theme: "gold",
        pages: [
          { id: "p2", url: "u2", caption: "Caption sửa tay", sortOrder: 0 },
          { id: "p1", url: "u1", caption: null, sortOrder: 1 },
          { id: "p3", url: "u3", caption: "Ảnh mới", sortOrder: 2 },
        ],
      },
    });
  });
});

describe("buildCategoryDataWithPhotos", () => {
  it("giữ nguyên các key khác và các trường phụ (category) của ảnh cũ khớp theo url", () => {
    const result = buildCategoryDataWithPhotos(
      { title: "x", photos: [{ url: "u1", category: "STUDIO" }, { url: "u-da-xoa", category: "OUTDOOR" }] },
      [{ id: "p1", url: "u1", thumbUrl: null, caption: null, isCover: true, sortOrder: 0 }]
    );

    expect(result).toEqual({
      title: "x",
      photos: [{ id: "p1", url: "u1", thumbUrl: null, caption: null, isCover: true, category: "STUDIO" }],
    });
  });

  it("categoryData không phải object -> tạo mới chỉ với photos", () => {
    expect(buildCategoryDataWithPhotos(null, [])).toEqual({ photos: [] });
  });
});

describe("Quyền truy cập bằng mã x-guest-list-code theo từng thiệp", () => {
  const makeReq = (code?: string, slug: string = "thiep-549194"): Request =>
    ({
      params: slug ? { slug } : {},
      headers: code === undefined ? {} : { "x-guest-list-code": code },
      ip: "1.2.3.4",
      socket: { remoteAddress: "1.2.3.4" },
    }) as unknown as Request;

  beforeEach(() => {
    process.env.GUEST_LIST_ACCESS_SECRET = "test-secret-key-at-least-32-chars-long";
  });

  it("thiếu GUEST_LIST_ACCESS_SECRET -> throw lỗi rõ ràng, không fallback về 'damcuoi'", () => {
    delete process.env.GUEST_LIST_ACCESS_SECRET;
    expect(() => deriveGuestListCode("thiep-549194")).toThrow(/GUEST_LIST_ACCESS_SECRET/);
    expect(() => isValidGuestListCode("damcuoi", "thiep-549194")).toThrow(/GUEST_LIST_ACCESS_SECRET/);
  });

  it("mỗi thiệp có mã HMAC riêng: mã của thiệp A không dùng được cho thiệp B", async () => {
    const codeA = deriveGuestListCode("thiep-a");
    const codeB = deriveGuestListCode("thiep-b");
    expect(codeA).not.toBe(codeB);

    await expect(assertGuestListAccess(makeReq(codeA, "thiep-a"))).resolves.toBeUndefined();
    await expectHttpError(assertGuestListAccess(makeReq(codeA, "thiep-b")), 401, "INVALID_ACCESS_CODE");
  });

  it("mã đúng của thiệp (không phân biệt hoa thường, bỏ khoảng trắng) -> cho phép", async () => {
    const validCode = deriveGuestListCode("thiep-549194");
    await expect(assertGuestListAccess(makeReq(`  ${validCode.toUpperCase()} `, "thiep-549194"))).resolves.toBeUndefined();
  });

  it("mã sai -> 401", async () => {
    await expectHttpError(assertGuestListAccess(makeReq("sai-ma", "thiep-549194")), 401, "INVALID_ACCESS_CODE");
  });

  it("thiếu header -> 401", async () => {
    await expectHttpError(assertGuestListAccess(makeReq(undefined, "thiep-549194")), 401, "INVALID_ACCESS_CODE");
  });

  it("thiếu slug/cardId trong request -> 400 INVALID_PARAMS", async () => {
    await expectHttpError(assertGuestListAccess(makeReq("abc", "")), 400, "INVALID_PARAMS");
  });

  it("guard: mã sai gọi next(HttpError 401), không gọi next() rỗng", async () => {
    const next = vi.fn() as unknown as NextFunction;
    await guestListAccessGuard(makeReq("sai-ma", "thiep-549194"), {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    const arg = (next as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(arg).toBeInstanceOf(HttpError);
    expect((arg as HttpError).status).toBe(401);
  });

  it("guard: mã đúng của thiệp gọi next() không lỗi", async () => {
    const validCode = deriveGuestListCode("thiep-549194");
    const next = vi.fn() as unknown as NextFunction;
    await guestListAccessGuard(makeReq(validCode, "thiep-549194"), {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });
});
