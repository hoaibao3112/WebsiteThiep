import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { Template13GoldCreamLuxury } from "@/components/wedding/templates/Template13GoldCreamLuxury";
import { CookieConsent } from "@/components/shared/CookieConsent";
import { DEMO_TEMPLATES_MAP } from "@/app/(public)/thiep/[slug]/demo-templates-data";
import type { CardDetail, WeddingDataPayload } from "@/types/card.types";
import { ApiClient } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  ApiClient: {
    request: vi.fn(),
  },
}));

describe("Template13GoldCreamLuxury Suite", () => {
  const demoCard = DEMO_TEMPLATES_MAP["wedding-gold-cream-luxury"] as CardDetail;
  const demoData = demoCard.categoryData as WeddingDataPayload;
  const onOpenRsvpMock = vi.fn();
  const onOpenGiftMock = vi.fn();
  const onSelectPhotoMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Save The Date hero, Burgundy calendar, and Nguyễn Thái & Vũ Lành names", () => {
    const { container } = render(
      <Template13GoldCreamLuxury
        card={demoCard}
        data={demoData}
        onOpenRsvp={onOpenRsvpMock}
        onOpenGift={onOpenGiftMock}
        onSelectPhoto={onSelectPhotoMock}
      />
    );

    expect(container.textContent).toContain("SAVE THE DATE");
    expect(container.textContent).toContain("THÁNG 12");
    expect(container.textContent).toContain("Nguyễn Thái");
    expect(container.textContent).toContain("Vũ Lành");
    expect(container.textContent).toContain("Nhà Hàng Rùa Vàng");
    expect(container.textContent).toContain("Thôn Đồng Phúc");

    const mapLinks = screen.getAllByRole("link", { name: /Chỉ Đường/i });
    expect(mapLinks).toHaveLength(2);
    expect(mapLinks[0]).toHaveAttribute("href", "https://maps.app.goo.gl/YkZyCg9JJxW3v4s38?g_st=iz");
    expect(mapLinks[1]).toHaveAttribute("href", "https://maps.app.goo.gl/gJjHy38T37hYfcpX7?g_st=iz");
    expect(demoCard.photos.length).toBe(83);
  });

  it("renders non-overlapping photos across the two gallery sections without filter tabs and opens photo on click", () => {
    const { container } = render(
      <Template13GoldCreamLuxury
        card={demoCard}
        data={demoData}
        onOpenRsvp={onOpenRsvpMock}
        onOpenGift={onOpenGiftMock}
        onSelectPhoto={onSelectPhotoMock}
      />
    );

    expect(screen.queryByRole("button", { name: "Ảnh Studio" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ngoại Cảnh" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Tất Cả" })).toBeNull();

    const galleryImgs = Array.from(container.querySelectorAll("#t13-gallery img")).map((img) => img.getAttribute("src"));
    const albumImgs = Array.from(container.querySelectorAll("#t13-album img")).map((img) => img.getAttribute("src"));
    expect(galleryImgs.length).toBeGreaterThan(0);
    expect(albumImgs.length).toBeGreaterThan(0);
    const overlap = galleryImgs.filter((src) => albumImgs.includes(src));
    expect(overlap).toEqual([]);

    const coverImg = screen.getByAltText("Nguyễn Thái & Vũ Lành");
    fireEvent.click(coverImg.parentElement!);
    expect(onSelectPhotoMock).toHaveBeenCalled();
  });

  it("triggers onOpenGift when clicking gift box and allows inline wish in preview", () => {
    const { container } = render(
      <Template13GoldCreamLuxury
        card={demoCard}
        data={demoData}
        onOpenRsvp={onOpenRsvpMock}
        onOpenGift={onOpenGiftMock}
        onSelectPhoto={onSelectPhotoMock}
        isPreview={true}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Mở hộp mừng cưới VietQR" }));
    expect(onOpenGiftMock).toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText("Tên của bạn *"), { target: { value: "Bạn Thân" } });
    fireEvent.change(screen.getByPlaceholderText("Nội dung lời chúc *"), { target: { value: "Chúc trăm năm hạnh phúc!" } });
    fireEvent.click(screen.getByRole("button", { name: /Gửi Lời Chúc/i }));

    expect(container.textContent).toContain("Chúc trăm năm hạnh phúc!");
  });

  it("submits real RSVP payload with backend enum side (GROOM_SIDE/BRIDE_SIDE/MUTUAL) to POST /rsvp", async () => {
    vi.mocked(ApiClient.request).mockResolvedValue({ success: true, data: {} });
    const publishedCard = { ...demoCard, id: "card-real-123" };

    render(
      <Template13GoldCreamLuxury
        card={publishedCard}
        data={demoData}
        onOpenRsvp={onOpenRsvpMock}
        onOpenGift={onOpenGiftMock}
        onSelectPhoto={onSelectPhotoMock}
        isPreview={false}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Nhập họ tên của bạn..."), { target: { value: "Nguyễn Minh Tuấn" } });
    fireEvent.click(screen.getByRole("button", { name: "Nhà Trai" }));
    fireEvent.click(screen.getByRole("button", { name: "2 người" }));
    fireEvent.click(screen.getByRole("button", { name: /GỬI XÁC NHẬN THAM DỰ/i }));

      await waitFor(() => {
      expect(ApiClient.request).toHaveBeenCalledWith(
        "/rsvp",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"side":"GROOM_SIDE"'),
        })
      );
    });
  });

  it("renders Hero Arch slider with overlay text and clickable bottom dots to switch slides", () => {
    const { container } = render(
      <Template13GoldCreamLuxury
        card={demoCard}
        data={demoData}
        onOpenRsvp={onOpenRsvpMock}
        onOpenGift={onOpenGiftMock}
        onSelectPhoto={onSelectPhotoMock}
      />
    );

    expect(container.textContent).toContain("Forever Begins Today");
    expect(container.textContent).toContain("HAI TRÁI TIM - MỘT HÀNH TRÌNH HẠNH PHÚC");

    const dotTabs = screen.getAllByRole("tab", { name: /Chọn ảnh bìa/i });
    expect(dotTabs.length).toBeGreaterThan(1);
    expect(dotTabs[0]).toHaveAttribute("aria-selected", "true");

    fireEvent.click(dotTabs[1]);
    expect(dotTabs[1]).toHaveAttribute("aria-selected", "true");
    expect(dotTabs[0]).toHaveAttribute("aria-selected", "false");

    const archContainer = container.querySelector('[data-editable-field="cover-photo"]') as HTMLElement;
    const activeSrc = archContainer.querySelector("img")?.getAttribute("src") || "";
    fireEvent.click(archContainer);
    expect(onSelectPhotoMock).toHaveBeenCalledWith(activeSrc);
  });

  it("suppresses CookieConsent banner when Template13GoldCreamLuxury is rendered", () => {
    vi.useFakeTimers();
    localStorage.clear();

    render(
      <>
        <Template13GoldCreamLuxury
          card={demoCard}
          data={demoData}
          onOpenRsvp={onOpenRsvpMock}
          onOpenGift={onOpenGiftMock}
          onSelectPhoto={onSelectPhotoMock}
        />
        <CookieConsent />
      </>
    );

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(screen.queryByRole("region", { name: "Thông báo sử dụng cookie" })).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
