import React, { Suspense } from "react";
import type { Metadata } from "next";
import { QuickInviteLinkForm } from "@/components/guest/QuickInviteLinkForm";

export const metadata: Metadata = {
  title: "Tạo Link Mời Cá Nhân Hóa | CardVite",
  description: "Điền tên khách mời để tạo link thiệp cưới riêng hiển thị tên khách mời ngay trong thiệp.",
};

export default function QuickInviteLinkPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <QuickInviteLinkForm />
    </Suspense>
  );
}
