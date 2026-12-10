/** Hằng số & logic thuần cho tab "Album ảnh" (không phụ thuộc React/DOM — dễ unit test). */

export const ALBUM_MAX_PHOTOS = 100;
export const ALBUM_MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB / ảnh
export const ALBUM_ACCEPTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ALBUM_ACCEPT_ATTRIBUTE = ALBUM_ACCEPTED_MIME_TYPES.join(",");

const ACCEPTED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

export type RejectReason = "INVALID_TYPE" | "TOO_LARGE" | "NO_SLOT";

export interface RejectedFile {
  file: File;
  reason: RejectReason;
}

export interface FileSelectionResult {
  /** File được nhận (đúng định dạng, đúng dung lượng, còn slot) — theo thứ tự người dùng chọn. */
  accepted: File[];
  rejected: RejectedFile[];
  /** Số slot còn trống trước khi chọn. */
  slotsBefore: number;
}

export function remainingSlots(usedSlots: number, max: number = ALBUM_MAX_PHOTOS): number {
  return Math.max(0, max - Math.max(0, usedSlots));
}

function isAcceptedType(file: File): boolean {
  if (file.type) return (ALBUM_ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase());
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return ACCEPTED_EXTENSIONS.has(extension);
}

/**
 * Lọc danh sách file người dùng chọn theo định dạng, dung lượng và số slot còn lại.
 * File sai định dạng/quá lớn KHÔNG chiếm slot. Chỉ nhận đúng số file còn vừa (vd. còn 3 slot, chọn 10 -> nhận 3).
 * `usedSlots` = số ảnh đã có trong album + số ảnh đang chờ/đang tải lên.
 */
export function selectFilesForAlbum(
  files: readonly File[],
  usedSlots: number,
  max: number = ALBUM_MAX_PHOTOS
): FileSelectionResult {
  const slotsBefore = remainingSlots(usedSlots, max);
  let slotsLeft = slotsBefore;
  const accepted: File[] = [];
  const rejected: RejectedFile[] = [];

  for (const file of files) {
    if (!isAcceptedType(file)) {
      rejected.push({ file, reason: "INVALID_TYPE" });
    } else if (file.size > ALBUM_MAX_FILE_BYTES || file.size === 0) {
      rejected.push({ file, reason: "TOO_LARGE" });
    } else if (slotsLeft <= 0) {
      rejected.push({ file, reason: "NO_SLOT" });
    } else {
      accepted.push(file);
      slotsLeft -= 1;
    }
  }

  return { accepted, rejected, slotsBefore };
}

export type SelectionNoticeKind = "success" | "warning" | "error";

export interface SelectionNotice {
  kind: SelectionNoticeKind;
  text: string;
}

/** Tạo thông báo tiếng Việt rõ ràng cho kết quả chọn file; trả null nếu mọi file đều hợp lệ và vừa slot. */
export function describeSelection(result: FileSelectionResult, max: number = ALBUM_MAX_PHOTOS): SelectionNotice | null {
  const count = (reason: RejectReason): number => result.rejected.filter((item) => item.reason === reason).length;
  const noSlot = count("NO_SLOT");
  const invalid = count("INVALID_TYPE");
  const tooLarge = count("TOO_LARGE");

  if (noSlot + invalid + tooLarge === 0) return null;

  const parts: string[] = [];
  if (noSlot > 0) {
    parts.push(
      result.slotsBefore === 0
        ? `Album đã đủ ${max} ảnh nên không thể thêm ảnh mới`
        : `Album chỉ còn ${result.slotsBefore} chỗ trống (tối đa ${max} ảnh): đã nhận ${result.accepted.length} ảnh, bỏ qua ${noSlot} ảnh`
    );
  }
  if (invalid > 0) parts.push(`${invalid} file không phải ảnh JPG, PNG hoặc WEBP`);
  if (tooLarge > 0) parts.push(`${tooLarge} ảnh vượt quá 10 MB hoặc bị rỗng`);

  return {
    kind: result.accepted.length === 0 ? "error" : "warning",
    text: `${parts.join("; ")}.`,
  };
}
