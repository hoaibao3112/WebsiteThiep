"use client";

import React, { useRef, useState, useMemo } from "react";
import { useEditor } from "./EditorContext";
import { Plus, Image as ImageIcon, Star, Trash2, Loader2, Sparkles, Check } from "lucide-react";
import { uploadSingleImage } from "@/lib/image-upload";

export function BottomPhotoStrip() {
  const {
    draft,
    selectedField,
    selectedCanvasElement,
    canvasMode,
    replaceSelectedImage,
    setCoverPhoto,
    updatePhotos,
    removePhotoFromGallery,
  } = useEditor();

  const fileRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);

  // Extract photos list with fallback to coverPhotoUrl if list is empty
  const rawPhotos = useMemo(() => {
    const p1 = (draft as any)?.photos;
    if (Array.isArray(p1) && p1.length > 0) return p1 as Array<{ id: string; url: string; caption?: string; isCover?: boolean }>;
    const p2 = (draft as any)?.categoryData?.photos;
    if (Array.isArray(p2) && p2.length > 0) return p2 as Array<{ id: string; url: string; caption?: string; isCover?: boolean }>;
    return [];
  }, [draft]);
  const coverUrl = (draft as any)?.categoryData?.coverPhotoUrl || (draft as any)?.coverPhotoUrl;

  const photos = useMemo(() => {
    if (rawPhotos.length > 0) return rawPhotos;
    if (coverUrl) {
      return [{ id: "photo-cover-default", url: coverUrl, caption: "Ảnh bìa", isCover: true }];
    }
    return [];
  }, [rawPhotos, coverUrl]);

  // Determine current active image URL from selected canvas node or selected field
  const activeImageUrl = useMemo(() => {
    if (selectedCanvasElement?.imageUrl) {
      return selectedCanvasElement.imageUrl;
    }
    if (selectedField?.type === "image") {
      const fieldVal = (draft as any)?.categoryData?.[selectedField.id] || coverUrl;
      return typeof fieldVal === "string" ? fieldVal : null;
    }
    return coverUrl || null;
  }, [selectedCanvasElement, selectedField, draft, coverUrl]);

  const hasSelectedImageTarget = Boolean(
    (selectedCanvasElement && (selectedCanvasElement.imageUrl || selectedCanvasElement.type === "image" || selectedCanvasElement.presetId)) ||
    (selectedField && selectedField.type === "image")
  );

  const handleSelectPhoto = (photoUrl: string, index?: number) => {
    if (canvasMode === "album3d") {
      // Khi đang ở chế độ xem Album 3D, bấm vào ảnh sẽ lật nhanh đến trang chứa ảnh đó
      if (typeof window !== "undefined") {
        const targetSpread = index !== undefined ? Math.floor(index / 2) + 1 : 1;
        window.dispatchEvent(
          new CustomEvent("jump-flipbook-spread", { detail: { target: targetSpread } })
        );
      }
      return;
    }
    replaceSelectedImage(photoUrl);
  };

  const handleSetCover = (e: React.MouseEvent, photoUrl: string) => {
    e.stopPropagation();
    setCoverPhoto(photoUrl);
  };

  const handleRemovePhoto = (e: React.MouseEvent, photoIdOrUrl: string) => {
    e.stopPropagation();
    removePhotoFromGallery(photoIdOrUrl);
  };

  const processUploadFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.(jpg|jpeg|png|webp|heic|heif)$/i.test(f.name));
    if (imageFiles.length === 0) return;

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccessMsg(null);

    try {
      const uploadedItems: Array<{ id: string; url: string; caption?: string; isCover?: boolean }> = [];
      for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];
        const uploadedUrl = await uploadSingleImage(file);
        if (uploadedUrl) {
          uploadedItems.push({
            id: `photo-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            url: uploadedUrl,
            caption: file.name.replace(/\.[^/.]+$/, ""),
            isCover: photos.length === 0 && i === 0,
          });
        }
      }

      if (uploadedItems.length > 0) {
        const nextPhotos = [...photos, ...uploadedItems];
        updatePhotos(nextPhotos);

        const firstUploadedUrl = uploadedItems[0].url;
        if (hasSelectedImageTarget) {
          replaceSelectedImage(firstUploadedUrl);
          setUploadSuccessMsg("Đã thay ảnh vào vị trí đang chọn");
        } else {
          // Tự động áp dụng ảnh vừa thêm vào ảnh bìa thiệp mẫu để người dùng thấy ngay kết quả
          setCoverPhoto(firstUploadedUrl);
          setUploadSuccessMsg(`Đã thêm ${uploadedItems.length} ảnh & cập nhật lên thiệp`);
        }
        setTimeout(() => setUploadSuccessMsg(null), 3000);
      }
    } catch (err) {
      console.error("Upload error:", err);
      setUploadError("Không thể tải ảnh lên. Vui lòng thử lại.");
    } finally {
      setIsUploading(false);
      if (fileRef.current) {
        fileRef.current.value = "";
      }
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    await processUploadFiles(files);
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setUploadError(null);
    setUploadSuccessMsg(null);
    try {
      const uploadedUrl = await uploadSingleImage(file);
      if (uploadedUrl) {
        const hasExistingCover = photos.some((p) => p.isCover);
        const nextPhotos = hasExistingCover
          ? photos.map((p) => (p.isCover ? { ...p, url: uploadedUrl } : p))
          : [{ id: `photo-${Date.now()}-cover`, url: uploadedUrl, caption: "Ảnh bìa", isCover: true }, ...photos];
        updatePhotos(nextPhotos);
        setCoverPhoto(uploadedUrl);
        setUploadSuccessMsg("Đã đổi ảnh bìa mới thành công");
        setTimeout(() => setUploadSuccessMsg(null), 3000);
      }
    } catch (err) {
      console.error("Upload cover error:", err);
      setUploadError("Không thể tải ảnh bìa lên. Vui lòng thử lại.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      await processUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      className="w-full max-w-[420px] mx-auto mt-2 px-2 select-none"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={handleDrop}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleUploadPhoto}
      />
      <input
        ref={coverFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUploadCover}
      />

      <div
        className={`bg-white/95 backdrop-blur-md rounded-2xl p-2.5 shadow-lg border transition-all ${
          isDraggingOver ? "border-amber-500 ring-2 ring-amber-400/50 bg-amber-50/40" : "border-stone-200/80"
        }`}
      >
        {/* Header bar with contextual feedback */}
        <div className="flex items-center justify-between gap-2 px-1 mb-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium">
            <ImageIcon className="size-3.5 text-amber-600" />
            <span className="font-semibold text-stone-800">Dải ảnh cưới</span>
            <span className="text-[10px] text-stone-400 bg-stone-100 rounded-full px-1.5 py-0.2">
              {photos.length}
            </span>
            <button
              type="button"
              disabled={isUploading}
              onClick={() => coverFileRef.current?.click()}
              className="ml-1 px-2 py-0.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 text-[10px] font-semibold transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
              title="Chọn ảnh mới thay trực tiếp làm ảnh bìa thiệp"
            >
              <Star className="size-2.5 fill-rose-500 text-rose-500" />
              <span>Đổi ảnh bìa</span>
            </button>
          </div>

          {canvasMode === "album3d" ? (
            <span className="text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200/80 rounded-full px-2 py-0.5 flex items-center gap-1">
              <Sparkles className="size-2.5 text-amber-600" />
              Bấm ảnh để lật nhanh đến trang trong Album 3D
            </span>
          ) : hasSelectedImageTarget ? (
            <span className="text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-200/60 rounded-full px-2 py-0.5 flex items-center gap-1 animate-pulse">
              <Sparkles className="size-2.5" />
              Bấm ảnh để thay thế vào node đang chọn
            </span>
          ) : (
            <span className="text-[10px] text-stone-400">
              Chọn ảnh trên thiệp để thay nhanh
            </span>
          )}
        </div>

        {uploadError && (
          <div className="text-[11px] text-rose-600 bg-rose-50 rounded-lg px-2 py-1 mb-2">
            {uploadError}
          </div>
        )}
        {uploadSuccessMsg && (
          <div className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-lg px-2 py-1 mb-2 flex items-center gap-1.5">
            <Check className="size-3 shrink-0" />
            <span>{uploadSuccessMsg}</span>
          </div>
        )}

        {/* Scrollable strip */}
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-thin scrollbar-thumb-stone-300">
          {photos.map((photo, idx) => {
            const isCover = photo.isCover || photo.url === coverUrl;
            const isActive = activeImageUrl === photo.url;

            return (
              <div
                key={photo.id || idx}
                onClick={() => handleSelectPhoto(photo.url, idx)}
                className={`relative group size-12 sm:size-14 rounded-xl overflow-hidden shrink-0 border transition-all cursor-pointer bg-stone-100 ${
                  isActive
                    ? "ring-2 ring-amber-500 ring-offset-2 border-amber-500 scale-105 shadow-md"
                    : "border-stone-200 hover:border-amber-400 hover:scale-102"
                }`}
                title={
                  canvasMode === "album3d"
                    ? "Bấm để lật đến trang ảnh này trong Album 3D"
                    : hasSelectedImageTarget
                    ? "Nhấp để thay ảnh vào node đang chọn"
                    : "Nhấp để chọn ảnh"
                }
              >
                <img
                  src={photo.url}
                  alt={photo.caption || "Thumbnail"}
                  className="w-full h-full object-cover pointer-events-none"
                  loading="lazy"
                />

                {/* Cover badge */}
                {isCover && (
                  <div
                    className="absolute top-1 left-1 bg-amber-500/90 text-white rounded-md px-1 py-0.2 text-[8px] font-bold shadow flex items-center gap-0.5 pointer-events-none"
                    title="Ảnh bìa chính"
                  >
                    <Star className="size-2 fill-white" />
                    Bìa
                  </div>
                )}

                {/* Hover overlay actions */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-around px-1">
                  {!isCover && (
                    <button
                      type="button"
                      onClick={(e) => handleSetCover(e, photo.url)}
                      className="size-5 rounded-full bg-white/90 hover:bg-amber-500 text-stone-700 hover:text-white flex items-center justify-center transition"
                      title="Đặt làm ảnh bìa"
                    >
                      <Star className="size-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleRemovePhoto(e, photo.id || photo.url)}
                    className="size-5 rounded-full bg-white/90 hover:bg-rose-500 text-stone-700 hover:text-white flex items-center justify-center transition"
                    title="Xóa khỏi dải ảnh"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Upload Button */}
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileRef.current?.click()}
            className="size-12 sm:size-14 rounded-xl border-2 border-dashed border-stone-300 hover:border-amber-500 bg-white/70 hover:bg-amber-50/50 flex flex-col items-center justify-center text-stone-400 hover:text-amber-600 shrink-0 transition cursor-pointer disabled:opacity-50"
            title="Thêm ảnh mới vào dải ảnh"
          >
            {isUploading ? (
              <Loader2 className="size-4 animate-spin text-amber-600" />
            ) : (
              <>
                <Plus className="size-4" />
                <span className="text-[9px] font-medium mt-0.5">Thêm ảnh</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
