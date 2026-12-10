"use client";

import React from "react";
import { Loader2, Trash2, X } from "lucide-react";
import type { AlbumPhoto } from "@/lib/album-photo-api";

interface AlbumPhotoLightboxProps {
  photo: AlbumPhoto | null;
  deletingId: string | null;
  onClose: () => void;
  onDelete: (photo: AlbumPhoto) => void;
}

export function AlbumPhotoLightbox({
  photo,
  deletingId,
  onClose,
  onDelete,
}: AlbumPhotoLightboxProps) {
  if (!photo) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.url}
          alt={photo.caption || "Ảnh album"}
          className="w-full max-h-[80vh] object-contain rounded-2xl"
        />
        <div className="absolute top-2 right-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onDelete(photo)}
            disabled={deletingId === photo.id}
            className="p-2 rounded-xl bg-white/90 hover:bg-white text-rose-600 cursor-pointer disabled:opacity-60"
            aria-label="Xóa ảnh"
          >
            {deletingId === photo.id ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/90 hover:bg-white text-[#4A3339] cursor-pointer"
            aria-label="Đóng"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
