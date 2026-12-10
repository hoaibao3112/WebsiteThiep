"use client";

import React, { useCallback, useRef } from "react";
import { Check, ImagePlus, Images, Loader2, Plus, RefreshCw, RotateCcw, Star, X } from "lucide-react";
import { ALBUM_ACCEPT_ATTRIBUTE } from "@/lib/album-photo-limits";
import { useAlbumUploadQueue } from "@/hooks/useAlbumUploadQueue";
import { AlbumPhotoLightbox } from "@/components/wedding/AlbumPhotoLightbox";
import type { PhotoSectionKey } from "@/types/card.types";

const SECTION_TABS: ReadonlyArray<{ key: "ALL" | PhotoSectionKey; label: string; shortLabel: string }> = [
  { key: "ALL", label: "Tất cả kho ảnh", shortLabel: "Kho ảnh" },
  { key: "heroArch", label: "Khung vòm", shortLabel: "Vòm" },
  { key: "bride", label: "Cô Dâu", shortLabel: "Cô Dâu" },
  { key: "groom", label: "Chú Rể", shortLabel: "Chú Rể" },
  { key: "gallery", label: "Kỷ Niệm", shortLabel: "Kỷ Niệm" },
  { key: "album", label: "Album Cưới", shortLabel: "Album" },
];

interface GuestAlbumPanelProps {
  slug: string;
  /** Mã truy cập trang /gui-thiep (gửi lên server qua header, không cần đăng nhập). */
  accessCode: string;
}

export function GuestAlbumPanel({ slug, accessCode }: GuestAlbumPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const {
    loading,
    error,
    album,
    pending,
    notice,
    deletingId,
    lightboxPhoto,
    setLightboxPhoto,
    activeSection,
    setActiveSection,
    savingSection,
    maxPhotos,
    remaining,
    activeSectionIds,
    load,
    handleFilesPicked,
    retryItem,
    removePendingItem,
    handleDeletePhoto,
    handleTogglePhotoInSection,
    handleClearActiveSection,
  } = useAlbumUploadQueue(slug, accessCode);

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      handleFilesPicked(e.dataTransfer.files);
    },
    [handleFilesPicked]
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F2DCE3] shadow-[0_14px_38px_rgba(168,98,116,0.1)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#4A3339] flex items-center gap-1.5">
            <Images className="size-4 text-[#B67283]" />
            Album ảnh của thiệp
          </h2>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-[#FDF4F6] border border-[#F2DCE3] text-[#A36172] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            <span>Tải lại</span>
          </button>
        </div>

        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

        {album && (
          <>
            {/* Thanh chọn mục hiển thị trên thiệp */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {SECTION_TABS.map((tab) => {
                  const isActive = activeSection === tab.key;
                  const count =
                    tab.key === "ALL" ? album.photos.length : (album.sections?.[tab.key]?.length ?? 0);
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveSection(tab.key)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        isActive
                          ? "bg-[#A86274] text-white shadow-xs"
                          : "bg-[#FDF4F6] text-[#755860] border border-[#F2DCE3] hover:bg-[#F9E6EB]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {count > 0 && (
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                            isActive ? "bg-white/25 text-white" : "bg-white text-[#A36172]"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {activeSection !== "ALL" && (
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FFF9FA] border border-[#F2DCE3] px-3 py-2 text-[11px] text-[#664B52]">
                  <span>
                    {activeSectionIds.size > 0
                      ? `Đã chọn ${activeSectionIds.size} ảnh cho mục này. Bấm nút ✓ / + ở góc ảnh để thêm hoặc bỏ.`
                      : "Chưa chọn ảnh riêng (thiệp đang tự chia). Bấm + ở góc ảnh hoặc tải ảnh mới để gán vào mục này."}
                  </span>
                  {activeSectionIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleClearActiveSection()}
                      disabled={savingSection}
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#EFC2CE] text-[#A36172] font-bold cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="size-3" />
                      <span>Bỏ chọn hết</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              className="rounded-2xl border-2 border-dashed border-[#EFC2CE] bg-[#FFF9FA] hover:bg-[#FDF4F6] transition p-5 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer"
            >
              <ImagePlus className="size-6 text-[#D494A3]" />
              <p className="text-xs font-bold text-[#4A3339]">Nhấn hoặc kéo-thả ảnh vào đây</p>
              <p className="text-[11px] text-[#967880]">
                JPG, PNG, WEBP · tối đa 10MB/ảnh · còn {remaining}/{maxPhotos} chỗ trống
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept={ALBUM_ACCEPT_ATTRIBUTE}
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFilesPicked(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            {notice && (
              <p
                className={`text-[11px] font-medium rounded-xl px-3 py-2 ${
                  notice.kind === "error"
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : notice.kind === "warning"
                      ? "bg-amber-50 text-amber-800 border border-amber-200"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                {notice.text}
              </p>
            )}

            {(pending.length > 0 || album.photos.length > 0) && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {pending.map((item) => (
                  <div
                    key={item.id}
                    className="relative aspect-square rounded-2xl overflow-hidden bg-[#FDF4F6] border border-[#F2DCE3]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.previewUrl} alt="" className="w-full h-full object-cover opacity-70" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/35 text-white p-2 text-center">
                      {item.status === "uploading" ? (
                        <>
                          <Loader2 className="size-5 animate-spin" />
                          <span className="text-[10px] font-bold">{item.progress}%</span>
                        </>
                      ) : (
                        <>
                          <span className="text-[10px] font-semibold leading-snug line-clamp-2">
                            {item.error || "Tải lên thất bại"}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => retryItem(item)}
                              className="px-2 py-1 rounded-lg bg-white/90 text-[#4A3339] text-[10px] font-bold cursor-pointer"
                            >
                              Thử lại
                            </button>
                            <button
                              type="button"
                              onClick={() => removePendingItem(item)}
                              className="p-1 rounded-lg bg-white/90 text-[#4A3339] cursor-pointer"
                              aria-label="Bỏ qua ảnh này"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}

                {album.photos.map((photo) => {
                  const inActiveSection = activeSection !== "ALL" && activeSectionIds.has(photo.id);
                  const photoTags =
                    activeSection === "ALL"
                      ? SECTION_TABS.filter(
                          (t): t is { key: PhotoSectionKey; label: string; shortLabel: string } =>
                            t.key !== "ALL" && Boolean(album.sections?.[t.key]?.includes(photo.id))
                        )
                      : [];
                  return (
                    <div
                      key={photo.id}
                      className={`relative aspect-square rounded-2xl overflow-hidden bg-[#FDF4F6] border transition group ${
                        inActiveSection
                          ? "border-[#A86274] ring-2 ring-[#A86274]/40"
                          : "border-[#F2DCE3]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(photo)}
                        className="w-full h-full cursor-pointer block"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.thumbUrl || photo.url}
                          alt={photo.caption || "Ảnh album"}
                          className="w-full h-full object-cover transition group-hover:scale-105"
                          loading="lazy"
                        />
                      </button>
                      {photo.isCover && (
                        <span className="pointer-events-none absolute top-1.5 left-1.5 p-1 rounded-full bg-white/90 text-amber-500 shadow-xs">
                          <Star className="size-3 fill-amber-400" />
                        </span>
                      )}
                      {activeSection !== "ALL" && (
                        <button
                          type="button"
                          onClick={() => void handleTogglePhotoInSection(photo.id)}
                          disabled={savingSection}
                          aria-label={inActiveSection ? "Bỏ ảnh khỏi mục này" : "Thêm ảnh vào mục này"}
                          className={`absolute top-1.5 right-1.5 size-7 rounded-full flex items-center justify-center shadow-sm transition cursor-pointer ${
                            inActiveSection
                              ? "bg-[#A86274] text-white"
                              : "bg-white/95 text-[#4A3339] hover:bg-[#FDF4F6]"
                          }`}
                        >
                          {inActiveSection ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                        </button>
                      )}
                      {activeSection === "ALL" && photoTags.length > 0 && (
                        <div className="pointer-events-none absolute bottom-1.5 inset-x-1.5 flex flex-wrap gap-1">
                          {photoTags.map((tag) => (
                            <span
                              key={tag.key}
                              className="px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[9px] font-bold leading-none"
                            >
                              {tag.shortLabel}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {pending.length === 0 && album.photos.length === 0 && (
              <p className="text-xs text-[#967880] text-center py-6">
                Album chưa có ảnh nào. Hãy là người đầu tiên thêm ảnh nhé!
              </p>
            )}
          </>
        )}
      </div>

      <AlbumPhotoLightbox
        photo={lightboxPhoto}
        deletingId={deletingId}
        onClose={() => setLightboxPhoto(null)}
        onDelete={(photo) => void handleDeletePhoto(photo)}
      />
    </div>
  );
}
