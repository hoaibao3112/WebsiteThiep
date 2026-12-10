/**
 * Cập nhật thiệp cưới slug `thiep-549194`:
 *  - Nhạc nền  -> /music/truc-nhan-ngay-lanh-thang-tot.mp3
 *  - Tên chú rể "Nguyễn Thái", cô dâu "Vũ Lành" ở mọi chuỗi trong categoryData,
 *    greetingMessage và caption ảnh.
 *
 * Cách chạy (trong thư mục be/):
 *   npx tsx scripts/update-card-thiep-549194.ts            # DRY-RUN: chỉ in thay đổi, KHÔNG ghi DB
 *   npx tsx scripts/update-card-thiep-549194.ts --apply    # Ghi thật trong 1 transaction
 *
 * DATABASE_URL được đọc từ be/.env qua dotenv. Script không in, không lưu thông tin đăng nhập.
 */
import "dotenv/config";
import { existsSync } from "node:fs";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";

const SLUG = "thiep-549194";
const NEW_MUSIC_URL = "/music/truc-nhan-ngay-lanh-thang-tot.mp3";
const MUSIC_FILE = path.resolve(__dirname, "../../fe/public", NEW_MUSIC_URL.replace(/^\//, ""));

const GROOM = "Nguyễn Thái";
const BRIDE = "Vũ Lành";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

/** Thứ tự quan trọng: cụm dài trước, cụm ngắn sau. Họ đứng trước được nuốt để tránh lặp họ. */
const RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/(?:Nguyễn\s+)?Văn\s+Thái/g, GROOM],
  [/(?:Nguyễn\s+)?Hoàng\s+Long/g, GROOM],
  [/(?:Vũ\s+)?Thị\s+Lành/g, BRIDE],
  [/(?:\S+\s+)?Bảo\s+Ngọc/g, BRIDE],
];

interface Change {
  where: string;
  before: string;
  after: string;
}

function rewriteString(value: string): string {
  return RULES.reduce((acc, [pattern, replacement]) => acc.replace(pattern, replacement), value);
}

function rewriteJson(value: JsonValue, pathLabel: string, changes: Change[]): JsonValue {
  if (typeof value === "string") {
    const after = rewriteString(value);
    if (after !== value) changes.push({ where: pathLabel, before: value, after });
    return after;
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => rewriteJson(item, `${pathLabel}[${index}]`, changes));
  }
  if (value !== null && typeof value === "object") {
    const result: { [key: string]: JsonValue } = {};
    for (const [key, child] of Object.entries(value)) {
      result[key] = rewriteJson(child, `${pathLabel}.${key}`, changes);
    }
    return result;
  }
  return value;
}

function isJsonValue(value: unknown): value is JsonValue {
  return value === null || ["string", "number", "boolean", "object"].includes(typeof value);
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");

  if (!existsSync(MUSIC_FILE)) {
    throw new Error(`Chưa có file nhạc: ${MUSIC_FILE}. Dừng lại để tránh trỏ musicUrl tới file 404.`);
  }

  const card = await prisma.card.findUnique({
    where: { slug: SLUG },
    select: {
      id: true,
      version: true,
      musicUrl: true,
      greetingMessage: true,
      categoryData: true,
      photos: { select: { id: true, caption: true } },
    },
  });
  if (!card) throw new Error(`Không tìm thấy thiệp slug="${SLUG}". Không thay đổi gì.`);
  if (!isJsonValue(card.categoryData)) throw new Error("categoryData có kiểu không hợp lệ.");

  const changes: Change[] = [];
  const newCategoryData = rewriteJson(card.categoryData, "categoryData", changes);
  const newGreeting = card.greetingMessage === null ? null : rewriteString(card.greetingMessage);
  if (newGreeting !== card.greetingMessage) {
    changes.push({ where: "greetingMessage", before: card.greetingMessage ?? "", after: newGreeting ?? "" });
  }
  const photoUpdates = card.photos
    .map((photo) => ({
      id: photo.id,
      before: photo.caption,
      after: photo.caption === null ? null : rewriteString(photo.caption),
    }))
    .filter((photo) => photo.after !== photo.before);
  for (const photo of photoUpdates) {
    changes.push({ where: `photo[${photo.id}].caption`, before: photo.before ?? "", after: photo.after ?? "" });
  }

  console.log(`Thiệp: ${card.id} (version ${card.version})`);
  console.log(`musicUrl: ${card.musicUrl ?? "(null)"} -> ${NEW_MUSIC_URL}`);
  console.log(`Số chuỗi sẽ đổi: ${changes.length}`);
  for (const change of changes) {
    console.log(`  • ${change.where}\n      - ${change.before}\n      + ${change.after}`);
  }

  if (!apply) {
    console.log("\nDRY-RUN: chưa ghi gì vào DB. Chạy lại với --apply để áp dụng.");
    return;
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.card.updateMany({
      where: { id: card.id, version: card.version }, // khoá lạc quan: fail nếu có người sửa giữa chừng
      data: {
        musicUrl: NEW_MUSIC_URL,
        greetingMessage: newGreeting,
        categoryData: newCategoryData as Prisma.InputJsonValue,
        version: { increment: 1 },
      },
    });
    if (updated.count !== 1) {
      throw new Error("Thiệp đã bị thay đổi bởi tiến trình khác (version lệch). Hủy.");
    }
    for (const photo of photoUpdates) {
      await tx.cardPhoto.update({ where: { id: photo.id }, data: { caption: photo.after } });
    }
  });
  console.log("\nĐã cập nhật thành công.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
