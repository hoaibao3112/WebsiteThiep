import { describe, expect, it } from "vitest";
import { resolveTemplate13PhotoSections } from "@/lib/template13-photo-sections";
import type { PhotoItem } from "@/types/card.types";

function makePhotos(count: number): PhotoItem[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `p-${idx + 1}`,
    url: `https://example.com/photo-${idx + 1}.jpg`,
    caption: `Photo ${idx + 1}`,
  }));
}

describe("resolveTemplate13PhotoSections", () => {
  it("splits gallery and album without overlap and keeps bride/groom distinct when photoSections is empty", () => {
    const allPhotos = makePhotos(10);
    const result = resolveTemplate13PhotoSections({
      allPhotos,
      coverPhoto: allPhotos[0].url,
      brideAvatar: "https://example.com/bride-avatar.jpg",
      groomAvatar: "https://example.com/groom-avatar.jpg",
      usePlaceholders: false,
      heroArchMaxSlides: 14,
      galleryBatchSize: 16,
    });

    const galleryIds = result.galleryPhotos.map((p) => p.id);
    const albumIds = result.albumPhotos.map((p) => p.id);
    expect(galleryIds).toEqual(["p-1", "p-2", "p-3", "p-4", "p-5"]);
    expect(albumIds).toEqual(["p-6", "p-7", "p-8", "p-9", "p-10"]);

    const brideSet = new Set(result.bridePortraitPhotos);
    const groomOverlap = result.groomPortraitPhotos.filter((url) => brideSet.has(url));
    expect(groomOverlap).toEqual([]);
  });

  it("uses exact user-selected photos for each section when photoSections is configured", () => {
    const allPhotos = makePhotos(8);
    const result = resolveTemplate13PhotoSections({
      allPhotos,
      photoSections: {
        heroArch: ["p-8", "p-2"],
        bride: ["p-3", "p-5"],
        groom: ["p-4"],
        gallery: ["p-1", "p-6"],
        album: ["p-7"],
      },
      coverPhoto: allPhotos[0].url,
      brideAvatar: "https://example.com/bride-avatar.jpg",
      groomAvatar: "https://example.com/groom-avatar.jpg",
      usePlaceholders: false,
      heroArchMaxSlides: 14,
      galleryBatchSize: 16,
    });

    expect(result.heroArchPhotos).toEqual(["https://example.com/photo-8.jpg", "https://example.com/photo-2.jpg"]);
    expect(result.bridePortraitPhotos).toEqual(["https://example.com/photo-3.jpg", "https://example.com/photo-5.jpg"]);
    expect(result.groomPortraitPhotos).toEqual(["https://example.com/photo-4.jpg"]);
    expect(result.galleryPhotos.map((p) => p.id)).toEqual(["p-1", "p-6"]);
    expect(result.albumPhotos.map((p) => p.id)).toEqual(["p-7"]);
  });

  it("excludes custom gallery photos from auto-populated album when only gallery is customized", () => {
    const allPhotos = makePhotos(4);
    const result = resolveTemplate13PhotoSections({
      allPhotos,
      photoSections: {
        gallery: ["p-2", "p-4", "deleted-id"],
      },
      coverPhoto: allPhotos[0].url,
      brideAvatar: "",
      groomAvatar: "",
      usePlaceholders: false,
      heroArchMaxSlides: 14,
      galleryBatchSize: 16,
    });

    expect(result.galleryPhotos.map((p) => p.id)).toEqual(["p-2", "p-4"]);
    expect(result.albumPhotos.map((p) => p.id)).toEqual(["p-1", "p-3"]);
  });
});
