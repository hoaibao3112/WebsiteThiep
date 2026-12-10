"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ImagePlus, Images, Loader2, Plus, RefreshCw, RotateCcw, Star, Trash2, X } from "lucide-react";
import {
  type AlbumPhoto,
  type AlbumState,
  deleteAlbumPhoto,
  fetchAlbum,
  prepareFileForUpload,
  updateAlbumSections,
  uploadAlbumFile,
} from "@/lib/album-photo-api";
import { ALBUM_ACCEPT_ATTRIBUTE, describeSelection, selectFilesForAlbum } from "@/lib/album-photo-limits";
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

type PendingStatus = "uploading" | "done" | "error";

interface PendingUpload {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: PendingStatus;
  error?: string;
}

function makePendingId(): string {
  return `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function GuestAlbumPanel({ slug, accessCode }: GuestAlbumPanelProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [album, setAlbum] = useState<AlbumState | null>(null);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [notice, setNotice] = useState<{ kind: "success" | "warning" | "error"; text: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<AlbumPhoto | null>(null);
  const [activeSection, setActiveSection] = useState<"ALL" | PhotoSectionKey>("ALL");
  const [savingSection, setSavingSection] = useState(false);
  const requestRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const albumRef = useRef<AlbumState | null>(null);
  albumRef.current = album;

  const load = useCallback(async () => {
    if (!slug) {
      setError("Chưa có slug thiệp.");
      return;
    }
    const requestId = ++requestRef.current;
    const isStale = () => requestId !== requestRef.current;

    setLoading(true);
    setError(null);

    const res = await fetchAlbum(slug, accessCode);
    if (isStale()) return;
    if (!res.success || !res.data) {
      setAlbum(null);
      if (res.status === 401) {
        setError("Mã truy cập không đúng. Hãy khóa lại và nhập lại mật khẩu.");
      } else if (res.status === 404) {
        setError("Không tìm thấy thiệp theo slug này.");
      } else if (res.status === 429) {
        setError("Bạn thử quá nhiều lần. Vui lòng thử lại sau ít phút.");
      } else {
        setError(res.error || "Không thể tải album ảnh.");
      }
      setLoading(false);
      return;
    }
    setAlbum(res.data);
    setLoading(false);
  }, [slug, accessCode]);

  useEffect(() => {
    void load();
  }, [load]);

  // Dọn object URL khi unmount để tránh rò bộ nhớ
  useEffect(() => {
    return () => {
      pending.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      abortControllersRef.current.forEach((controller) => controller.abort());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const usedSlots = useMemo(() => {
    const inFlight = pending.filter((p) => p.status === "uploading").length;
    return (album?.count ?? 0) + inFlight;
  }, [album, pending]);

  const maxPhotos = album?.max ?? 100;
  const remaining = Math.max(0, maxPhotos - usedSlots);

  const uploadOne = useCallback(
    async (item: PendingUpload, targetSection: "ALL" | PhotoSectionKey) => {
      const prepared = await prepareFileForUpload(item.file);
      const controller = new AbortController();
      abortControllersRef.current.set(item.id, controller);

      const prevIds = new Set((albumRef.current?.photos ?? []).map((p) => p.id));
      const outcome = await uploadAlbumFile(
        slug,
        accessCode,
        prepared,
        (percent) => {
          setPending((prev) => prev.map((p) => (p.id === item.id ? { ...p, progress: percent } : p)));
        },
        controller.signal
      );

      abortControllersRef.current.delete(item.id);

      if (outcome.ok) {
        let nextAlbum: AlbumState = outcome.data;
        if (targetSection !== "ALL") {
          const addedIds = outcome.data.photos.filter((p) => !prevIds.has(p.id)).map((p) => p.id);
          if (addedIds.length > 0) {
            const currentSectionIds = outcome.data.sections?.[targetSection] ?? [];
            const mergedIds = Array.from(new Set([...currentSectionIds, ...addedIds]));
            const secRes = await updateAlbumSections(slug, accessCode, { [targetSection]: mergedIds });
            if (secRes.success && secRes.data) {
              nextAlbum = secRes.data;
            }
          }
        }
        setAlbum(nextAlbum);
        setPending((prev) => prev.filter((p) => p.id !== item.id));
        URL.revokeObjectURL(item.previewUrl);
      } else if (outcome.code !== "ABORTED") {
        setPending((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, status: "error", error: outcome.error } : p))
        );
      } else {
        setPending((prev) => prev.filter((p) => p.id !== item.id));
        URL.revokeObjectURL(item.previewUrl);
      }
    },
    [slug, accessCode]
  );

  const handleFilesPicked = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const files = Array.from(fileList);
      const selection = selectFilesForAlbum(files, usedSlots, maxPhotos);
      const message = describeSelection(selection, maxPhotos);
      setNotice(message);

      const newItems: PendingUpload[] = selection.accepted.map((file) => ({
        id: makePendingId(),
        file,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        status: "uploading",
      }));

      if (newItems.length > 0) {
        const targetSection = activeSection;
        setPending((prev) => [...newItems, ...prev]);
        // Giới hạn tối đa 3 ảnh nén + upload đồng thời để tránh nghẽn mạng / tràn RAM mobile
        const CONCURRENCY = 3;
        const queue = [...newItems];
        const runWorker = async () => {
          while (queue.length > 0) {
            const next = queue.shift();
            if (next) await uploadOne(next, targetSection);
          }
        };
        const workerCount = Math.min(CONCURRENCY, queue.length);
        for (let i = 0; i < workerCount; i += 1) {
          void runWorker();
        }
      }
    },
    [usedSlots, maxPhotos, uploadOne, activeSection]
  );

  const retryItem = useCallback(
    (item: PendingUpload) => {
      setPending((prev) => prev.map((p) => (p.id === item.id ? { ...p, status: "uploading", progress: 0 } : p)));
      void uploadOne(item, activeSection);
    },
    [uploadOne, activeSection]
  );

  const removePendingItem = useCallback((item: PendingUpload) => {
    abortControllersRef.current.get(item.id)?.abort();
    abortControllersRef.current.delete(item.id);
    setPending((prev) => prev.filter((p) => p.id !== item.id));
    URL.revokeObjectURL(item.previewUrl);
  }, []);

  const handleDeletePhoto = useCallback(
    async (photo: AlbumPhoto) => {
      setDeletingId(photo.id);
      const res = await deleteAlbumPhoto(slug, accessCode, photo.id);
      setDeletingId(null);
      if (res.success && res.data) {
        setAlbum(res.data);
        setLightboxPhoto((curr) => (curr?.id === photo.id ? null : curr));
      } else {
        setNotice({ kind: "error", text: res.error || "Không thể xóa ảnh. Vui lòng thử lại." });
      }
    },
    [slug, accessCode]
  );

  const handleTogglePhotoInSection = useCallback(
    async (photoId: string) => {
      if (activeSection === "ALL" || !album || savingSection) return;
      const prevSections = album.sections ?? {};
      const currentList = prevSections[activeSection] ?? [];
      const exists = currentList.includes(photoId);
      const nextList = exists ? currentList.filter((id) => id !== photoId) : [...currentList, photoId];
      const nextSections = { ...prevSections, [activeSection]: nextList };

      setAlbum({ ...album, sections: nextSections });
      setSavingSection(true);
      const res = await updateAlbumSections(slug, accessCode, { [activeSection]: nextList });
      setSavingSection(false);
      if (res.success && res.data) {
        setAlbum(res.data);
      } else {
        setAlbum({ ...album, sections: prevSections });
        setNotice({ kind: "error", text: res.error || "Không thể lưu phân mục ảnh. Vui lòng thử lại." });
      }
    },
    [activeSection, album, savingSection, slug, accessCode]
  );

  const handleClearActiveSection = useCallback(async () => {
    if (activeSection === "ALL" || !album || savingSection) return;
    const prevSections = album.sections ?? {};
    setAlbum({ ...album, sections: { ...prevSections, [activeSection]: [] } });
    setSavingSection(true);
    const res = await updateAlbumSections(slug, accessCode, { [activeSection]: [] });
    setSavingSection(false);
    if (res.success && res.data) {
      setAlbum(res.data);
    } else {
      setAlbum({ ...album, sections: prevSections });
      setNotice({ kind: "error", text: res.error || "Không thể đặt lại mục ảnh." });
    }
  }, [activeSection, album, savingSection, slug, accessCode]);

  const activeSectionIds = useMemo(() => {
    if (activeSection === "ALL") return new Set<string>();
    return new Set(album?.sections?.[activeSection] ?? []);
  }, [activeSection, album?.sections]);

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

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.caption || "Ảnh album"}
              className="w-full max-h-[80vh] object-contain rounded-2xl"
            />
            <div className="absolute top-2 right-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDeletePhoto(lightboxPhoto)}
                disabled={deletingId === lightboxPhoto.id}
                className="p-2 rounded-xl bg-white/90 hover:bg-white text-rose-600 cursor-pointer disabled:opacity-60"
                aria-label="Xóa ảnh"
              >
                {deletingId === lightboxPhoto.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-2 rounded-xl bg-white/90 hover:bg-white text-[#4A3339] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
