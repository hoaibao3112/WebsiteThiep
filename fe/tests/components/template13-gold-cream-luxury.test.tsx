import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Template13GoldCreamLuxury } from "@/components/wedding/templates/Template13GoldCreamLuxury";
import { DEMO_TEMPLATES_MAP } from "@/app/(public)/thiep/[slug]/demo-templates-data";
import type { CardDetail, WeddingDataPayload } from "@/types/card.types";

describe("Template13GoldCreamLuxury Suite", () => {
  const demoCard = DEMO_TEMPLATES_MAP["wedding-gold-cream-luxury"] as CardDetail;
  const demoData = demoCard.categoryData as WeddingDataPayload;
  const onOpenRsvpMock = vi.fn();
  const onOpenGiftMock = vi.fn();
  const onSelectPhotoMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Save The Date hero, Burgundy calendar, and Văn Thái & Thị Lành names", () => {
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
    expect(container.textContent).toContain("Nguyễn Văn Thái");
    expect(container.textContent).toContain("Vũ Thị Lành");
    expect(container.textContent).toContain("Nhà Hàng Rùa Vàng");
    expect(container.textContent).toContain("Thôn Đồng Phúc");
  });

  it("filters photo gallery by Studio and Outdoor tabs and opens photo on click", () => {
    render(
      <Template13GoldCreamLuxury
        card={demoCard}
        data={demoData}
        onOpenRsvp={onOpenRsvpMock}
        onOpenGift={onOpenGiftMock}
        onSelectPhoto={onSelectPhotoMock}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Ảnh Studio" }));
    expect(screen.getAllByAltText(/Cô dâu|Chú rể/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Tất Cả" }));
    const coverImg = screen.getByAltText("Văn Thái & Thị Lành");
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
});
