import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Template13GoldCreamLuxury } from "@/components/wedding/templates/Template13GoldCreamLuxury";
import { AnimatedText } from "@/components/wedding/common/AnimatedText";
import type { CardDetail, WeddingDataPayload } from "@/types/card.types";
import { ApiClient } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  ApiClient: {
    request: vi.fn(),
  },
}));

const DEMO_ASSET_MARKER = "t13-gold-cream";

function buildRealCard(overrides: Record<string, unknown> = {}): CardDetail {
  return {
    id: "card-real-1",
    slug: "an-binh",
    cardCategory: "WEDDING",
    status: "ACTIVE",
    photos: [{ id: "p1", url: "https://example.com/real-1.jpg", category: "STUDIO", isCover: true }],
    events: [],
    ...overrides,
  } as unknown as CardDetail;
}

const realData = {
  groom: { fullName: "Trần Văn An", shortName: "Văn An" },
  bride: { fullName: "Lê Thị Bình", shortName: "Thị Bình" },
} as unknown as WeddingDataPayload;

function renderReal(card: CardDetail) {
  return render(
    <Template13GoldCreamLuxury
      card={card}
      data={realData}
      onOpenRsvp={vi.fn()}
      onOpenGift={vi.fn()}
      onSelectPhoto={vi.fn()}
    />
  );
}

describe("Template13GoldCreamLuxury — thiệp thật không lẫn dữ liệu demo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ApiClient.request).mockResolvedValue({ success: true, data: [] });
  });

  it("không hiện lời chúc, tên, địa điểm của cặp đôi demo", () => {
    const { container } = renderReal(buildRealCard());
    const text = container.textContent ?? "";

    expect(text).toContain("Trần Văn An");
    expect(text).not.toContain("Bác Hải");
    expect(text).not.toContain("Vũ Lành");
    expect(text).not.toContain("Rùa Vàng");
    expect(text).not.toContain("Đồng Phúc");
    expect(text).not.toContain("Hùng Vương");
  });

  it("không bịa ngày cưới: ẩn lịch, đếm ngược và âm lịch khi chưa có sự kiện", () => {
    const { container } = renderReal(buildRealCard());
    const text = container.textContent ?? "";

    expect(text).not.toContain("ĐÁM CƯỚI CỦA CHÚNG MÌNH DIỄN RA VÀO");
    expect(text).not.toContain("Âm lịch");
    expect(text).not.toContain("NGÀY");
  });

  it("không trộn ảnh demo vào thiệp có ảnh thật", () => {
    const { container } = renderReal(buildRealCard());
    const sources = Array.from(container.querySelectorAll("img")).map((img) => img.getAttribute("src") ?? "");

    expect(sources.length).toBeGreaterThan(0);
    sources.forEach((src) => expect(src).not.toContain(DEMO_ASSET_MARKER));
  });

  it("không hiện nút Chỉ Đường khi sự kiện không có link bản đồ", () => {
    renderReal(buildRealCard());
    expect(screen.queryAllByRole("link", { name: /Chỉ Đường/i })).toHaveLength(0);
  });

  it("hiện nút Chỉ Đường khi có mapUrl", () => {
    renderReal(
      buildRealCard({
        events: [
          {
            id: "ev-1",
            eventName: "Tiệc Cưới Nhà Gái",
            eventDate: "2027-03-14T10:00:00+07:00",
            venueName: "Tư gia",
            address: "Quận 1",
            mapUrl: "https://maps.example.com/a",
          },
          {
            id: "ev-2",
            eventName: "Lễ Thành Hôn",
            eventDate: "2027-03-15T10:00:00+07:00",
            venueName: "Nhà hàng X",
            address: "Quận 3",
            mapUrl: "https://maps.example.com/b",
          },
        ],
      })
    );

    const links = screen.getAllByRole("link", { name: /Chỉ Đường/i });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "https://maps.example.com/a");
    expect(links[1]).toHaveAttribute("href", "https://maps.example.com/b");
  });

  it("sự kiện nhà trai không phụ thuộc tên địa điểm cụ thể", () => {
    const { container } = renderReal(
      buildRealCard({
        events: [
          { id: "ev-1", eventName: "Lễ Vu Quy", eventDate: "2027-03-14T10:00:00+07:00", venueName: "Tư gia", address: "A" },
          { id: "ev-2", eventName: "Tiệc Mừng", eventDate: "2027-03-15T10:00:00+07:00", venueName: "Sảnh Hoa Sen", address: "B" },
        ],
      })
    );

    expect(container.textContent).toContain("Sảnh Hoa Sen");
  });
});

describe("AnimatedText", () => {
  it("giữ nguyên nội dung văn bản và không cho ngắt dòng giữa một từ", () => {
    const { container } = render(<AnimatedText text="Nguyễn Văn Thái" />);

    expect(container.textContent).toBe("Nguyễn Văn Thái");
    const wordBlocks = Array.from(container.querySelectorAll("span")).filter(
      (el) => el.style.whiteSpace === "nowrap"
    );
    expect(wordBlocks).toHaveLength(3);
  });
});