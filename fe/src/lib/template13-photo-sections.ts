import type { PhotoItem, PhotoSectionsConfig } from "@/types/card.types";

export interface ResolveTemplate13SectionsInput {
  allPhotos: readonly PhotoItem[];
  photoSections?: PhotoSectionsConfig;
  coverPhoto: string;
  brideAvatar: string;
  groomAvatar: string;
  usePlaceholders: boolean;
  heroArchMaxSlides: number;
  galleryBatchSize: number;
}

export interface ResolvedTemplate13Sections {
  heroArchPhotos: string[];
  bridePortraitPhotos: string[];
  groomPortraitPhotos: string[];
  galleryPhotos: PhotoItem[];
  albumPhotos: PhotoItem[];
}

function pickPhotosByIds(
  ids: readonly string[] | undefined,
  byId: ReadonlyMap<string, PhotoItem>
): PhotoItem[] {
  if (!ids || ids.length === 0) return [];
  const seen = new Set<string>();
  const result: PhotoItem[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    const match = byId.get(id);
    if (match) {
      seen.add(id);
      result.push(match);
    }
  }
  return result;
}

/**
 * Phân giải danh sách ảnh cho 5 mục của Mẫu 13:
 * - Mục nào người dùng đã tự chọn trong `photoSections` thì hiển thị đúng danh sách đó.
 * - Mục nào chưa chọn riêng thì tự chia không trùng nhau từ `allPhotos`.
 */
export function resolveTemplate13PhotoSections({
  allPhotos,
  photoSections,
  coverPhoto,
  brideAvatar,
  groomAvatar,
  usePlaceholders,
  heroArchMaxSlides,
  galleryBatchSize,
}: ResolveTemplate13SectionsInput): ResolvedTemplate13Sections {
  const byId = new Map<string, PhotoItem>();
  for (const photo of allPhotos) {
    if (photo.id) byId.set(photo.id, photo);
  }

  const customBride = pickPhotosByIds(photoSections?.bride, byId);
  const bridePortraitPhotos =
    customBride.length > 0
      ? customBride.map((p) => p.url)
      : (() => {
          const evenUrls = allPhotos.filter((_, idx) => idx % 2 === 0).map((p) => p.url);
          const extras = [
            ...(usePlaceholders
              ? [
                  "/images/demo/templates/t13-gold-cream/photo-24.webp",
                  "/images/demo/templates/t13-gold-cream/photo-15.webp",
                  "/images/demo/templates/t13-gold-cream/photo-25.webp",
                ]
              : []),
            ...evenUrls,
          ].filter((u) => u && u !== groomAvatar);
          return Array.from(new Set([brideAvatar, ...extras].filter(Boolean))).slice(0, 5);
        })();

  const customGroom = pickPhotosByIds(photoSections?.groom, byId);
  const groomPortraitPhotos =
    customGroom.length > 0
      ? customGroom.map((p) => p.url)
      : (() => {
          const brideSet = new Set(bridePortraitPhotos);
          const oddUrls = allPhotos.filter((_, idx) => idx % 2 === 1).map((p) => p.url);
          const extras = [
            ...(usePlaceholders
              ? [
                  "/images/demo/templates/t13-gold-cream/photo-17.webp",
                  "/images/demo/templates/t13-gold-cream/photo-16.webp",
                  "/images/demo/templates/t13-gold-cream/photo-14.webp",
                ]
              : []),
            ...oddUrls,
          ].filter((u) => u && u !== brideAvatar && !brideSet.has(u));
          return Array.from(new Set([groomAvatar, ...extras].filter(Boolean))).slice(0, 5);
        })();

  const customHero = pickPhotosByIds(photoSections?.heroArch, byId);
  const heroArchPhotos =
    customHero.length > 0
      ? customHero.map((p) => p.url)
      : (() => {
          const pool = [
            coverPhoto,
            ...allPhotos.map((p) => p.url),
            ...(usePlaceholders
              ? [
                  "/images/demo/templates/t13-gold-cream/photo-24.webp",
                  "/images/demo/templates/t13-gold-cream/photo-20.webp",
                  "/images/demo/templates/t13-gold-cream/photo-18.webp",
                  "/images/demo/templates/t13-gold-cream/photo-17.webp",
                  "/images/demo/templates/t13-gold-cream/photo-15.webp",
                  "/images/demo/templates/t13-gold-cream/photo-27.webp",
                ]
              : []),
          ];
          return Array.from(new Set(pool.filter(Boolean))).slice(0, heroArchMaxSlides);
        })();

  const customGallery = pickPhotosByIds(photoSections?.gallery, byId);
  const customAlbum = pickPhotosByIds(photoSections?.album, byId);

  const defaultSplitCount =
    allPhotos.length <= 1 ? allPhotos.length : Math.min(galleryBatchSize, Math.ceil(allPhotos.length / 2));

  const galleryPhotos = customGallery.length > 0 ? customGallery : allPhotos.slice(0, defaultSplitCount);

  const albumPhotos = (() => {
    if (customAlbum.length > 0) return customAlbum;
    if (customGallery.length > 0) {
      const usedGalleryIds = new Set(customGallery.map((p) => p.id).filter(Boolean));
      const usedGalleryUrls = new Set(customGallery.map((p) => p.url));
      return allPhotos.filter((p) => (p.id ? !usedGalleryIds.has(p.id) : !usedGalleryUrls.has(p.url)));
    }
    return allPhotos.slice(defaultSplitCount);
  })();

  return {
    heroArchPhotos,
    bridePortraitPhotos,
    groomPortraitPhotos,
    galleryPhotos,
    albumPhotos,
  };
}
