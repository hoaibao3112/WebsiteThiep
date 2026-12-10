import { afterEach, describe, expect, it, vi } from "vitest";
import { compressImage } from "@/lib/image-upload";
import { optimizeImageUrl } from "@/lib/optimize-image-url";

describe("optimizeImageUrl", () => {
  it("adds Cloudinary transforms once and leaves other URLs alone", () => {
    const url = "https://res.cloudinary.com/demo/image/upload/v1/a.jpg";
    const optimized = optimizeImageUrl(url, 1600);
    expect(optimized).toContain("/image/upload/f_auto,q_auto:good,w_1600,c_limit/v1/a.jpg");
    expect(optimizeImageUrl(optimized, 560)).toBe(optimized);
    expect(optimizeImageUrl("/images/demo/a.webp")).toBe("/images/demo/a.webp");
  });
});

describe("compressImage without WebP encoder (Safari/iOS)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function stubSafari() {
    vi.stubGlobal(
      "Image",
      class {
        width = 4000;
        height = 3000;
        onload: (() => void) | null = null;
        set src(_value: string) {
          queueMicrotask(() => this.onload?.());
        }
      }
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: vi.fn() } as never);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation((type?: string) =>
      type === "image/jpeg" ? "data:image/jpeg;base64,AAAA" : "data:image/png;base64,AAAA"
    );
  }

  it("falls back to JPEG for photos", async () => {
    stubSafari();
    const result = await compressImage(new File(["x"], "a.jpg", { type: "image/jpeg" }));
    expect(result.startsWith("data:image/jpeg")).toBe(true);
  });

  it("keeps PNG sources as PNG to preserve transparency", async () => {
    stubSafari();
    const result = await compressImage(new File(["x"], "a.png", { type: "image/png" }));
    expect(result.startsWith("data:image/png")).toBe(true);
  });
});
