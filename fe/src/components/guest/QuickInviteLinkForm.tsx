"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  Link2,
  Lock,
  LogOut,
  MessageSquareHeart,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";

const SALUTATIONS = [
  { label: "Không có", value: "" },
  { label: "Anh", value: "Anh" },
  { label: "Chị", value: "Chị" },
  { label: "Bạn", value: "Bạn" },
  { label: "Em", value: "Em" },
  { label: "Cô", value: "Cô" },
  { label: "Chú", value: "Chú" },
  { label: "Bác", value: "Bác" },
  { label: "Gia đình", value: "Gia đình" },
];

const DEFAULT_SLUG = "wedding-gold-cream-luxury";
const INVITE_PASSCODE = process.env.NEXT_PUBLIC_INVITE_PASSCODE || "damcuoi";
const UNLOCK_STORAGE_KEY = "cardvite_invite_form_unlocked";

interface GeneratedInviteItem {
  id: string;
  displayName: string;
  url: string;
  message: string;
}

function extractSlugFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_SLUG;
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const parsed = new URL(trimmed);
      const match = parsed.pathname.match(/\/thiep\/([^/?#]+)/);
      if (match?.[1]) return decodeURIComponent(match[1]);
    }
  } catch {
    // Fallback to raw slug handling
  }
  const pathMatch = trimmed.match(/\/thiep\/([^/?#]+)/);
  if (pathMatch?.[1]) return pathMatch[1];
  return trimmed.replace(/^\/+|\/+$/g, "");
}

export function QuickInviteLinkForm() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams?.get("slug") || DEFAULT_SLUG;

  const [cardInput, setCardInput] = useState(initialSlug);
  const [salutation, setSalutation] = useState("Bạn");
  const [guestNameInput, setGuestNameInput] = useState("");
  const [origin, setOrigin] = useState("https://website-thiep.vercel.app");
  const [copiedType, setCopiedType] = useState<"link" | "msg" | string | null>(null);
  const [historyList, setHistoryList] = useState<GeneratedInviteItem[]>([]);

  // Password gate state
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [passcodeError, setPasscodeError] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      if (window.sessionStorage.getItem(UNLOCK_STORAGE_KEY) === "1") {
        setIsUnlocked(true);
      }
    }
  }, []);

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.trim() === INVITE_PASSCODE) {
      setIsUnlocked(true);
      setPasscodeError("");
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(UNLOCK_STORAGE_KEY, "1");
      }
    } else {
      setPasscodeError("Mật khẩu không đúng, vui lòng thử lại.");
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    setPasscodeInput("");
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
    }
  };

  useEffect(() => {
    const paramSlug = searchParams?.get("slug");
    if (paramSlug) {
      setCardInput(paramSlug);
    }
  }, [searchParams]);

  const resolvedSlug = useMemo(() => extractSlugFromInput(cardInput), [cardInput]);

  const displayGuestName = useMemo(() => {
    const name = guestNameInput.trim();
    if (!name) return "";
    return salutation ? `${salutation} ${name}`.trim() : name;
  }, [salutation, guestNameInput]);

  const inviteUrl = useMemo(() => {
    if (!displayGuestName) return "";
    return `${origin}/thiep/${encodeURIComponent(resolvedSlug)}?moi=${encodeURIComponent(displayGuestName)}`;
  }, [origin, resolvedSlug, displayGuestName]);

  const inviteMessage = useMemo(() => {
    if (!displayGuestName || !inviteUrl) return "";
    return `Trân trọng kính mời ${displayGuestName} đến chung vui trong ngày trọng đại của chúng mình! 🌸\nXem thiệp mời và xác nhận tham dự tại đây nhé:\n${inviteUrl}`;
  }, [displayGuestName, inviteUrl]);

  const handleCopy = async (text: string, id: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(id);
      setTimeout(() => setCopiedType((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleSaveAndNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayGuestName || !inviteUrl) return;
    setHistoryList((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        displayName: displayGuestName,
        url: inviteUrl,
        message: inviteMessage,
      },
      ...prev,
    ]);
    setGuestNameInput("");
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-white text-[#4A3339] flex items-center justify-center px-4 py-12">
        <form
          onSubmit={handleUnlockSubmit}
          className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-[#EFE0E5] shadow-[0_14px_36px_rgba(168,98,116,0.1)] space-y-5 text-center"
        >
          <div className="mx-auto size-12 rounded-2xl bg-[#FDF4F6] border border-[#F2DCE3] flex items-center justify-center text-[#B67283]">
            <Lock className="size-5" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#4A3339]">
              Nhập Mật Khẩu Tạo Link Mời
            </h1>
            <p className="text-xs text-[#755860] leading-relaxed">
              Vui lòng nhập mật khẩu được cấp để mở form điền tên khách mời và xuất link thiệp cưới.
            </p>
          </div>

          <div className="text-left space-y-1.5">
            <label
              htmlFor="invite-passcode-input"
              className="text-[11px] font-bold uppercase tracking-wider text-[#755860] block"
            >
              Mật khẩu truy cập
            </label>
            <div className="relative">
              <input
                id="invite-passcode-input"
                type={showPasscode ? "text" : "password"}
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  if (passcodeError) setPasscodeError("");
                }}
                placeholder="Nhập mật khẩu..."
                autoFocus
                className="w-full pl-4 pr-11 py-3 rounded-xl border border-[#EFE0E5] bg-white text-sm text-[#4A3339] focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((v) => !v)}
                aria-label={showPasscode ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#967880] hover:text-[#4A3339] cursor-pointer"
              >
                {showPasscode ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {passcodeError && (
              <p className="text-xs text-rose-600 font-medium pt-0.5">{passcodeError}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D494A3] to-[#E5B0BD] text-white text-xs font-bold tracking-wider uppercase shadow-md hover:opacity-95 active:scale-[0.99] transition cursor-pointer"
          >
            Mở Form Tạo Link Mời
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#4A3339] py-8 px-4 sm:py-12">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2 relative">
          <button
            type="button"
            onClick={handleLock}
            title="Khóa lại form"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#EFE0E5] text-[11px] font-semibold text-[#967880] hover:text-[#4A3339] cursor-pointer mb-1"
          >
            <LogOut className="size-3" />
            <span>Khóa lại</span>
          </button>
          <div className="block" />
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FDF4F6] border border-[#EFE0E5] text-[11px] font-bold tracking-wider text-[#B67283] uppercase">
            <Sparkles className="size-3.5 text-[#D494A3]" />
            <span>Tạo Link Mời Nhanh</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#4A3339]">
            Điền Tên Khách Mời &amp; Lấy Link Thiệp
          </h1>
          <p className="text-xs sm:text-sm text-[#755860] max-w-md mx-auto leading-relaxed">
            Nhập tên người bạn muốn mời, hệ thống sẽ tạo ngay đường link thiệp riêng. Khi khách mở link, tên khách mời sẽ hiển thị trang trọng ngay trong thiệp.
          </p>
        </div>

        {/* Main Form */}
        <form
          onSubmit={handleSaveAndNext}
          className="bg-white rounded-3xl p-5 sm:p-6 border border-[#EFE0E5] shadow-[0_10px_30px_rgba(168,98,116,0.08)] space-y-5"
        >
          {/* Card Slug / URL */}
          <div className="space-y-1.5">
            <label
              htmlFor="card-slug-input"
              className="text-xs font-bold uppercase tracking-wider text-[#755860] flex items-center gap-1.5"
            >
              <Link2 className="size-3.5 text-[#D494A3]" />
              <span>Mã thiệp hoặc Link thiệp của bạn</span>
            </label>
            <input
              id="card-slug-input"
              type="text"
              value={cardInput}
              onChange={(e) => setCardInput(e.target.value)}
              placeholder="VD: wedding-gold-cream-luxury hoặc dán link thiệp..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE0E5] bg-white text-sm text-[#4A3339] focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
            />
            <div className="flex items-center justify-between text-[11px] text-[#967880] pt-0.5">
              <span>
                Đang áp dụng cho: <strong className="text-[#A86274]">/thiep/{resolvedSlug}</strong>
              </span>
              {resolvedSlug !== DEFAULT_SLUG && (
                <button
                  type="button"
                  onClick={() => setCardInput(DEFAULT_SLUG)}
                  className="text-[#B67283] hover:underline cursor-pointer"
                >
                  Dùng Mẫu 13
                </button>
              )}
            </div>
          </div>

          {/* Salutation */}
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#755860] block">
              Xưng hô (tùy chọn)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SALUTATIONS.map((item) => {
                const active = salutation === item.value;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setSalutation(item.value)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? "bg-[#D494A3] text-white border-[#D494A3] shadow-2xs"
                        : "bg-white text-[#664B52] border-[#EFE0E5] hover:bg-[#FDF4F6]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Guest Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="guest-name-input"
              className="text-xs font-bold uppercase tracking-wider text-[#755860] flex items-center gap-1.5"
            >
              <UserPlus className="size-3.5 text-[#D494A3]" />
              <span>Tên người được mời *</span>
            </label>
            <input
              id="guest-name-input"
              type="text"
              value={guestNameInput}
              onChange={(e) => setGuestNameInput(e.target.value)}
              placeholder="VD: Minh Tuấn, Lan Anh, Vợ chồng Hùng..."
              className="w-full px-4 py-3 rounded-xl border border-[#EFE0E5] bg-white text-sm text-[#4A3339] focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
              autoFocus
            />
          </div>

          {/* Live Preview Badge */}
          {displayGuestName && (
            <div className="rounded-2xl bg-[#FDF4F6]/70 border border-[#F2DCE3] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-[#755860]">
                  Hiển thị trong thiệp:
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-[#F2DCE3] text-xs text-[#74565E] shadow-2xs">
                  <Heart className="size-3 fill-[#D494A3] text-[#D494A3]" />
                  Trân trọng kính mời: <strong className="text-[#A86274]">{displayGuestName}</strong>
                </span>
              </div>

              {/* Generated Link Box */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#755860] block">
                  Link mời riêng cho {displayGuestName}:
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    aria-label="Link mời cá nhân hóa"
                    className="flex-1 px-3 py-2 rounded-xl border border-[#EFE0E5] bg-white text-xs text-[#4A3339] select-all focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(inviteUrl, "link")}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-[#A86274] hover:bg-[#B97385] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    {copiedType === "link" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    <span>{copiedType === "link" ? "Đã chép" : "Chép link"}</span>
                  </button>
                </div>
              </div>

              {/* Action buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopy(inviteMessage, "msg")}
                  className="py-2.5 px-3 rounded-xl bg-white border border-[#EFE0E5] hover:bg-[#FFF9FA] text-[#664B52] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  {copiedType === "msg" ? <Check className="size-3.5 text-emerald-600" /> : <MessageSquareHeart className="size-3.5 text-[#D494A3]" />}
                  <span>{copiedType === "msg" ? "Đã chép lời mời" : "Chép lời mời"}</span>
                </button>

                <a
                  href={inviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-white border border-[#EFE0E5] hover:bg-[#FFF9FA] text-[#A86274] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <ExternalLink className="size-3.5" />
                  <span>Xem thử thiệp</span>
                </a>

                <button
                  type="submit"
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#D494A3] to-[#E5B0BD] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 cursor-pointer transition"
                >
                  <Plus className="size-3.5" />
                  <span>Lưu &amp; Tạo tiếp</span>
                </button>
              </div>
            </div>
          )}
        </form>

        {/* History list of generated links in current session */}
        {historyList.length > 0 && (
          <div className="bg-white rounded-3xl p-5 border border-[#EFE0E5] shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#B67283]">
                Danh sách link vừa tạo ({historyList.length})
              </h2>
              <button
                type="button"
                onClick={() => setHistoryList([])}
                className="text-[11px] text-[#967880] hover:text-rose-600 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="size-3" />
                <span>Xóa danh sách</span>
              </button>
            </div>
            <div className="space-y-2">
              {historyList.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl border border-[#F4E4E9] bg-[#FDF4F6]/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#4A3339] truncate">{item.displayName}</p>
                    <p className="text-[11px] text-[#967880] truncate">{item.url}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.url, item.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#EFE0E5] text-[11px] font-semibold text-[#664B52] hover:bg-[#FDF4F6] cursor-pointer flex items-center gap-1"
                    >
                      {copiedType === item.id ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                      <span>{copiedType === item.id ? "Đã chép" : "Chép"}</span>
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg bg-white border border-[#EFE0E5] text-[#A86274] hover:bg-[#FDF4F6]"
                      title="Mở thiệp"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-center">
          <Link
            href={`/thiep/${encodeURIComponent(resolvedSlug)}`}
            className="text-xs font-semibold text-[#B67283] hover:underline"
          >
            ← Quay lại xem thiệp gốc
          </Link>
        </div>
      </div>
    </div>
  );
}
