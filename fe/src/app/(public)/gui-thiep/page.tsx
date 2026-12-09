import type { Metadata } from "next";
import { GuestLinkGeneratorClient } from "@/components/wedding/GuestLinkGeneratorClient";

export const metadata: Metadata = {
  title: "Tạo Link Mời Khách — Thiệp Cưới Nguyễn Thái & Vũ Lành",
  description: "Công cụ tạo nhanh link thiệp cưới cá nhân hóa cho từng khách mời (Mẫu 13 - Nguyễn Thái & Vũ Lành).",
  robots: {
    index: false,
    follow: false,
  },
};

export default function GuiThiepPage() {
  return <GuestLinkGeneratorClient />;
}
