import { beforeEach, describe, expect, it, vi } from "vitest";
import { ensureUploadedImagesInPayload, isLocalImageUrl } from "@/lib/image-upload";
import { ApiClient } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  ApiClient: {
    request: vi.fn(),
  },
}));

describe("image-upload payload sanitizer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        blob: async () => new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" }),
      }))
    );
  });

  it("detects blob: and data:image/ URLs accurately", () => {
    expect(isLocalImageUrl("data:image/webp;base64,AAA")).toBe(true);
    expect(isLocalImageUrl("blob:https://example.com/123")).toBe(true);
    expect(isLocalImageUrl("https://res.cloudinary.com/demo/image/upload/a.jpg")).toBe(false);
    expect(isLocalImageUrl("/images/demo/1.jpg")).toBe(false);
  });

  it("uploads nested data:image/ URLs once per unique image and preserves remote URLs", async () => {
    vi.mocked(ApiClient.request).mockResolvedValue({
      success: true,
      data: { url: "https://res.cloudinary.com/demo/image/upload/uploaded-1.jpg" },
    });

    const localDataUrl = "data:image/jpeg;base64,/9j/4AAQ";
    const payload = {
      photos: [
        { url: localDataUrl, isCover: true },
        { url: "https://res.cloudinary.com/demo/existing.jpg", isCover: false },
      ],
      data: {
        coverPhotoUrl: localDataUrl,
        groom: { avatarUrl: localDataUrl },
        canvasDocument: {
          elements: [
            { id: "e1", type: "image", imageUrl: localDataUrl },
            { id: "e2", type: "text", content: "Hello" },
          ],
        },
      },
    };

    const result = await ensureUploadedImagesInPayload(payload);

    // Same localDataUrl appears 4 times -> uploaded only once
    expect(ApiClient.request).toHaveBeenCalledTimes(1);
    expect(result.photos[0].url).toBe("https://res.cloudinary.com/demo/image/upload/uploaded-1.jpg");
    expect(result.photos[1].url).toBe("https://res.cloudinary.com/demo/existing.jpg");
    expect(result.data.coverPhotoUrl).toBe("https://res.cloudinary.com/demo/image/upload/uploaded-1.jpg");
    expect(result.data.groom.avatarUrl).toBe("https://res.cloudinary.com/demo/image/upload/uploaded-1.jpg");
    expect(result.data.canvasDocument.elements[0].imageUrl).toBe(
      "https://res.cloudinary.com/demo/image/upload/uploaded-1.jpg"
    );
  });

  it("throws a clear error instead of leaving data:image/ when upload fails", async () => {
    vi.mocked(ApiClient.request).mockResolvedValue({
      success: false,
      error: "Vui lòng đăng nhập để tải ảnh",
    });

    await expect(
      ensureUploadedImagesInPayload({
        photos: [{ url: "data:image/png;base64,iVBORw0KGgo=" }],
      })
    ).rejects.toThrow("Vui lòng đăng nhập để tải ảnh");
  });

  it("converts data:image/webp;base64 without calling fetch (CSP safe)", async () => {
    vi.mocked(ApiClient.request).mockResolvedValue({
      success: true,
      data: { url: "https://res.cloudinary.com/demo/image/upload/album-cover.webp" },
    });

    const result = await ensureUploadedImagesInPayload({
      frontCover: { photoUrl: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=" },
    });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.frontCover.photoUrl).toBe("https://res.cloudinary.com/demo/image/upload/album-cover.webp");
  });
});
