"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type AlbumPhoto,
  type AlbumState,
  deleteAlbumPhoto,
  fetchAlbum,
  prepareFileForUpload,
  updateAlbumSections,
  uploadAlbumFile,
} from "@/lib/album-photo-api";
import { describeSelection, selectFilesForAlbum } from "@/lib/album-photo-limits";
import type { PhotoSectionKey } from "@/types/card.types";

export type PendingStatus = "uploading" | "done" | "error";

export interface PendingUpload {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: PendingStatus;
  error?: string;
}

export interface AlbumNotice {
  kind: "success" | "warning" | "error";
  text: string;
}

function makePendingId(): string {
  return `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useAlbumUploadQueue(slug: string, accessCode: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [album, setAlbum] = useState<AlbumState | null>(null);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [notice, setNotice] = useState<AlbumNotice | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<AlbumPhoto | null>(null);
  const [activeSection, setActiveSection] = useState<"ALL" | PhotoSectionKey>("ALL");
  const [savingSection, setSavingSection] = useState(false);

  const requestRef = useRef(0);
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

  // Dọn object URL và hủy request khi unmount để tránh rò bộ nhớ
  useEffect(() => {
    const controllers = abortControllersRef.current;
    return () => {
      pending.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      controllers.forEach((controller) => controller.abort());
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

  return {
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
  };
}
