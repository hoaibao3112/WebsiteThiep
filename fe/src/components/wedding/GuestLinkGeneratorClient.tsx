"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Heart,
  Sparkles,
  UserPlus,
  Users,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  MessageSquareHeart,
  Link2,
  Settings2,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { GuestRsvpPanel } from "@/components/wedding/GuestRsvpPanel";
import { GuestAlbumPanel } from "@/components/wedding/GuestAlbumPanel";
import { fetchAlbum } from "@/lib/album-photo-api";

const SESSION_ACCESS_CODE_KEY = "t13_guest_link_code_v2";
const SAVED_GUESTS_KEY = "t13_guest_link_items_v1";
// Slug thiệp thật của Nguyễn Thái & Vũ Lành (template wedding-gold-cream-luxury) trong DB.
// Cố định trong code, KHÔNG đọc từ biến môi trường để tránh cấu hình sai trên Vercel.
const DEFAULT_CARD_SLUG = "thai-lanh8386";

const SALUTATION_PRESETS = [
  "",
  "Anh",
  "Chị",
  "Em",
  "Bạn",
  "Cô",
  "Chú",
  "Bác",
  "Gia đình",
  "Vợ chồng",
];

interface GeneratedGuestLink {
  id: string;
  name: string;
  url: string;
  createdAt: number;
}

export function GuestLinkGeneratorClient() {
  const [hydrated, setHydrated] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [checkingCode, setCheckingCode] = useState(false);
  const unlocked = Boolean(accessCode);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Mode: "single" (nhập từng người) | "bulk" (nhập nhiều người cùng lúc)
  const [inputMode, setInputMode] = useState<"single" | "bulk">("single");
  const [salutation, setSalutation] = useState("");
  const [singleName, setSingleName] = useState("");
  const [bulkText, setBulkText] = useState("");

  // Card slug & origin
  const [origin, setOrigin] = useState("https://cardvite.vn");
  const [cardSlug, setCardSlug] = useState(DEFAULT_CARD_SLUG);
  const [showSlugConfig, setShowSlugConfig] = useState(false);

  // Generated links
  const [items, setItems] = useState<GeneratedGuestLink[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [activeTab, setActiveTab] = useState<"links" | "rsvp" | "album">("links");

  useEffect(() => {
    setHydrated(true);
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      const savedCode = window.sessionStorage.getItem(SESSION_ACCESS_CODE_KEY);
      if (savedCode) {
        setAccessCode(savedCode);
      }
      try {
        const raw = window.localStorage.getItem(SAVED_GUESTS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as GeneratedGuestLink[];
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        }
      } catch {
        // Bỏ qua lỗi đọc localStorage
      }
    }
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(SAVED_GUESTS_KEY, JSON.stringify(items));
    } catch {
      // Bỏ qua lỗi ghi localStorage
    }
  }, [items, hydrated]);

  const cleanSlug = useMemo(() => {
    const trimmed = cardSlug.trim().replace(/^\/+/, "").replace(/^thiep\//, "");
    return trimmed || DEFAULT_CARD_SLUG;
  }, [cardSlug]);

  const buildGuestUrl = (guestDisplayName: string): string => {
    const cleanName = guestDisplayName.trim().slice(0, 100);
    return `${origin}/thiep/${cleanSlug}?moi=${encodeURIComponent(cleanName)}`;
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = passwordInput.trim().toLowerCase();
    if (!candidate || checkingCode) {
      if (!candidate) setPasswordError("Vui lòng nhập mã truy cập.");
      return;
    }

    setCheckingCode(true);
    setPasswordError("");
    const res = await fetchAlbum(cleanSlug, candidate);
    setCheckingCode(false);

    if (res.success) {
      setAccessCode(candidate);
      setPasswordInput("");
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(SESSION_ACCESS_CODE_KEY, candidate);
      }
      return;
    }

    if (res.status === 429) {
      setPasswordError("Bạn thử quá nhiều lần. Vui lòng thử lại sau ít phút!");
    } else if (res.status === 404) {
      setPasswordError("Không tìm thấy thiệp theo slug này.");
    } else {
      setPasswordError("Mã truy cập chưa đúng. Vui lòng thử lại!");
    }
  };

  const handleLock = () => {
    setAccessCode("");
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(SESSION_ACCESS_CODE_KEY);
    }
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cleanSlug) return;
    const rawName = singleName.trim();
    if (!rawName) return;
    const fullGuestName = salutation ? `${salutation} ${rawName}`.trim() : rawName;
    const newItem: GeneratedGuestLink = {
      id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: fullGuestName,
      url: buildGuestUrl(fullGuestName),
      createdAt: Date.now(),
    };
    setItems((prev) => [newItem, ...prev]);
    setSingleName("");
  };

  const withSalutation = (name: string) => (salutation ? `${salutation} ${name}`.trim() : name);

  const handleAddBulk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cleanSlug) return;
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const now = Date.now();
    const newItems: GeneratedGuestLink[] = lines.map((line, idx) => ({
      id: `g-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: withSalutation(line),
      url: buildGuestUrl(withSalutation(line)),
      createdAt: now + idx,
    }));

    setItems((prev) => [...newItems, ...prev]);
    setBulkText("");
  };

  const copyText = async (text: string, markerId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(markerId);
      setTimeout(() => setCopiedId((curr) => (curr === markerId ? null : curr)), 1800);
    } catch {
      // Fallback
    }
  };

  const copyInviteMessage = async (item: GeneratedGuestLink) => {
    const liveUrl = buildGuestUrl(item.name);
    const msg = `💌 Trân trọng kính mời ${item.name} đến chung vui Lễ Thành Hôn của Nguyễn Thái & Vũ Lành!\nXem thiệp cưới & xác nhận tham dự tại đây nhé: ${liveUrl}`;
    await copyText(msg, `msg-${item.id}`);
  };

  const handleCopyAll = async () => {
    if (items.length === 0) return;
    const content = items
      .map((item, idx) => `${idx + 1}. ${item.name}: ${buildGuestUrl(item.name)}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(content);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // Fallback
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const clearAll = () => {
    setItems([]);
  };

  if (!hydrated) {
    return <div className="min-h-screen bg-[#FFF9FA]" />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF9FA] via-[#FDF4F6] to-[#FAF0F3] text-[#4A3339] px-4 py-8 sm:py-12">
      <div className="max-w-xl mx-auto">
        {/* Header thương hiệu thiệp 13 */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-6 space-y-2"
        >
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-[#F2DCE3] text-[11px] font-bold tracking-[0.18em] text-[#B67283] uppercase shadow-xs">
            <Sparkles className="size-3.5 text-[#D494A3]" />
            <span>Thiệp Mẫu 13 · Gold Cream Luxury</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#4A3339]">
            Nguyễn Thái &amp; Vũ Lành
          </h1>
          <p className="text-xs sm:text-sm text-[#755860]">
            Công cụ tạo nhanh link thiệp cưới cá nhân hóa cho từng khách mời
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {!unlocked ? (
            /* ── MÀN HÌNH NHẬP MẬT KHẨU ── */
            <motion.form
              key="lock-screen"
              onSubmit={handleUnlock}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.35 }}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-[#F2DCE3] shadow-[0_14px_40px_rgba(168,98,116,0.12)] space-y-5"
            >
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="size-14 rounded-2xl bg-[#FDF4F6] border border-[#F2DCE3] flex items-center justify-center text-[#B67283] shadow-xs">
                  <Lock className="size-6" />
                </div>
                <h2 className="text-base font-serif font-bold text-[#4A3339]">
                  Nhập mật khẩu truy cập
                </h2>
                <p className="text-xs text-[#755860]">
                  Vui lòng nhập mật khẩu để mở trang xuất link mời khách cho thiệp cưới.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#755860] block">
                  Mật khẩu
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (passwordError) setPasswordError("");
                    }}
                    placeholder="Nhập mật khẩu..."
                    autoFocus
                    className="w-full pl-4 pr-11 py-3 rounded-2xl border border-[#EFE0E5] bg-[#FFFDFD] text-sm text-[#4A3339] focus:outline-none focus:ring-2 focus:ring-[#D494A3]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#967880] hover:text-[#4A3339] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {passwordError && (
                  <p className="text-xs text-rose-600 font-medium">{passwordError}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#D494A3] to-[#C2788B] text-white text-xs font-bold tracking-wider uppercase shadow-md hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Unlock className="size-4" />
                <span>Mở Khóa Trang Xuất Link</span>
              </button>
            </motion.form>
          ) : (
            /* ── GIAO DIỆN TẠO LINK KHÁCH MỜI ── */
            <motion.div
              key="generator-screen"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-5"
            >
              <div className="flex items-center gap-1.5 bg-white p-1 rounded-full border border-[#EFE0E5] w-fit mx-auto">
                {(["links", "rsvp", "album"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      activeTab === tab ? "bg-[#D494A3] text-white shadow-xs" : "text-[#755860] hover:text-[#4A3339]"
                    }`}
                  >
                    {tab === "links" ? "Tạo link khách" : tab === "rsvp" ? "Đã xác nhận" : "Album ảnh cưới"}
                  </button>
                ))}
              </div>
              {activeTab === "rsvp" ? (
                <GuestRsvpPanel slug={cleanSlug} accessCode={accessCode} />
              ) : activeTab === "album" ? (
                <GuestAlbumPanel slug={cleanSlug} accessCode={accessCode} />
              ) : (
                <>              {!cleanSlug && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
                  Chưa có slug thiệp nên chưa thể tạo link. Hãy nhập slug ở phần cấu hình bên dưới,.
                </div>
              )}
              {/* Card nhập thông tin khách mời */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F2DCE3] shadow-[0_14px_38px_rgba(168,98,116,0.1)] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 bg-[#FDF4F6] p-1 rounded-full border border-[#EFE0E5]">
                    <button
                      type="button"
                      onClick={() => setInputMode("single")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        inputMode === "single"
                          ? "bg-[#D494A3] text-white shadow-xs"
                          : "text-[#755860] hover:text-[#4A3339]"
                      }`}
                    >
                      <UserPlus className="size-3.5" />
                      <span>Từng người</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode("bulk")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        inputMode === "bulk"
                          ? "bg-[#D494A3] text-white shadow-xs"
                          : "text-[#755860] hover:text-[#4A3339]"
                      }`}
                    >
                      <Users className="size-3.5" />
                      <span>Nhiều người (hàng loạt)</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowSlugConfig((v) => !v)}
                      title="Cấu hình slug thiệp"
                      className="p-2 rounded-xl border border-[#EFE0E5] text-[#755860] hover:bg-[#FDF4F6] transition cursor-pointer"
                    >
                      <Settings2 className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleLock}
                      title="Khóa lại"
                      className="p-2 rounded-xl border border-[#EFE0E5] text-[#755860] hover:bg-[#FDF4F6] transition cursor-pointer"
                    >
                      <Lock className="size-4" />
                    </button>
                  </div>
                </div>

                {showSlugConfig && (
                  <div className="p-3.5 rounded-2xl bg-[#FFF9FA] border border-[#F2DCE3] space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block">
                      Đường dẫn thiệp (Slug)
                    </label>
                    <input
                      type="text"
                      value={cardSlug}
                      onChange={(e) => setCardSlug(e.target.value)}
                      placeholder={DEFAULT_CARD_SLUG}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE0E5] bg-white text-xs text-[#4A3339] focus:outline-none focus:ring-2 focus:ring-[#D494A3]"
                    />
                    <p className="text-[10px] text-[#967880]">
                      Mặc định là mẫu 13: <code className="font-mono">{DEFAULT_CARD_SLUG}</code>
                    </p>
                  </div>
                )}

                {inputMode === "single" ? (
                  <form onSubmit={handleAddSingle} className="space-y-3.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1.5">
                        Xưng hô nhanh (tùy chọn)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {SALUTATION_PRESETS.map((preset) => (
                          <button
                            key={preset || "none"}
                            type="button"
                            onClick={() => setSalutation(preset)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                              salutation === preset
                                ? "bg-[#D494A3] text-white border-[#D494A3]"
                                : "bg-white text-[#664B52] border-[#EFE0E5] hover:bg-[#FDF4F6]"
                            }`}
                          >
                            {preset || "Không dùng"}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1">
                        Tên khách mời *
                      </label>
                      <input
                        type="text"
                        value={singleName}
                        onChange={(e) => setSingleName(e.target.value)}
                        placeholder="VD: Minh Tuấn, Lan Anh, Bác Hải..."
                        className="w-full px-4 py-3 rounded-2xl border border-[#EFE0E5] bg-[#FFFDFD] text-sm focus:outline-none focus:ring-2 focus:ring-[#D494A3]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!singleName.trim()}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#D494A3] to-[#C2788B] text-white text-xs font-bold tracking-wider uppercase shadow-md hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Heart className="size-4 fill-white" />
                      <span>Xuất Link Thiệp Ngay</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAddBulk} className="space-y-3.5">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1">
                        Danh sách khách mời (mỗi người 1 dòng)
                      </label>
                      <textarea
                        rows={5}
                        value={bulkText}
                        onChange={(e) => setBulkText(e.target.value)}
                        placeholder={"Anh Minh Tuấn\nChị Ngọc Hà\nGia đình Bác Hải\nBạn Lan Anh\nEm Hoàng Nam"}
                        className="w-full px-4 py-3 rounded-2xl border border-[#EFE0E5] bg-[#FFFDFD] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#D494A3]"
                      />
                      <p className="text-[11px] text-[#967880] mt-1">
                        Nhập bao nhiêu dòng sẽ xuất ra bấy nhiêu link riêng (VD: 5 dòng → 5 link).
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={!bulkText.trim()}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#D494A3] to-[#C2788B] text-white text-xs font-bold tracking-wider uppercase shadow-md hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Link2 className="size-4" />
                      <span>
                        Xuất{" "}
                        {bulkText
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .filter(Boolean).length || ""}{" "}
                        Link Thiệp
                      </span>
                    </button>
                  </form>
                )}
              </div>

              {/* Danh sách link đã xuất */}
              {items.length > 0 && (
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F2DCE3] shadow-[0_14px_38px_rgba(168,98,116,0.08)] space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2 className="text-sm font-serif font-bold text-[#4A3339] flex items-center gap-1.5">
                      <Sparkles className="size-4 text-[#D494A3]" />
                      <span>Danh sách link đã tạo ({items.length})</span>
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyAll}
                        className="px-3 py-1.5 rounded-xl bg-[#FDF4F6] hover:bg-[#F8E6EC] border border-[#F2DCE3] text-[#A36172] text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedAll ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                        <span>{copiedAll ? "Đã copy tất cả" : "Copy tất cả"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={clearAll}
                        className="px-2.5 py-1.5 rounded-xl border border-[#EFE0E5] text-[#967880] hover:text-rose-600 hover:border-rose-200 text-[11px] font-semibold transition cursor-pointer"
                      >
                        Xóa hết
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                    {items.map((item) => {
                      const liveUrl = buildGuestUrl(item.name);
                      const isLinkCopied = copiedId === `link-${item.id}`;
                      const isMsgCopied = copiedId === `msg-${item.id}`;
                      return (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-3.5 rounded-2xl bg-[#FFF9FA] border border-[#F4E4E9] space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#4A3339] truncate">
                                Kính mời: <span className="text-[#B67283]">{item.name}</span>
                              </p>
                              <p className="text-[11px] text-[#755860] truncate mt-0.5 font-mono">
                                {liveUrl}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label="Xóa khách mời"
                              className="p-1.5 text-[#967880] hover:text-rose-600 transition cursor-pointer shrink-0"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => copyText(liveUrl, `link-${item.id}`)}
                              className="flex-1 min-w-[100px] py-1.5 px-2.5 rounded-xl bg-white border border-[#EFE0E5] hover:border-[#D494A3] text-[#4A3339] text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              {isLinkCopied ? (
                                <>
                                  <Check className="size-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">Đã copy link</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="size-3.5 text-[#D494A3]" />
                                  <span>Copy Link</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => copyInviteMessage(item)}
                              className="flex-1 min-w-[120px] py-1.5 px-2.5 rounded-xl bg-[#FDF4F6] border border-[#F2DCE3] hover:bg-[#F8E6EC] text-[#A36172] text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              {isMsgCopied ? (
                                <>
                                  <Check className="size-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">Đã copy lời mời</span>
                                </>
                              ) : (
                                <>
                                  <MessageSquareHeart className="size-3.5" />
                                  <span>Copy Kèm Lời Mời</span>
                                </>
                              )}
                            </button>

                            <a
                              href={liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="py-1.5 px-2.5 rounded-xl bg-white border border-[#EFE0E5] hover:border-[#D494A3] text-[#755860] text-[11px] font-semibold inline-flex items-center gap-1 transition"
                            >
                              <ExternalLink className="size-3.5" />
                              <span>Xem</span>
                            </a>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
