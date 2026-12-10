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

const ACCESS_PASSWORD = "damcuoi";
const SESSION_UNLOCK_KEY = "t13_guest_link_unlocked_v1";
const SAVED_GUESTS_KEY = "t13_guest_link_items_v1";
// Slug thiá»‡p tháº­t cá»§a Nguyá»…n ThÃ¡i & VÅ© LÃ nh (template wedding-gold-cream-luxury) trong DB.
// Cá»‘ Ä‘á»‹nh trong code, KHÃ”NG Ä‘á»c tá»« biáº¿n mÃ´i trÆ°á»ng Ä‘á»ƒ trÃ¡nh cáº¥u hÃ¬nh sai trÃªn Vercel.
// LÆ°u Ã½: "damcuoi" chá»‰ lÃ  Máº¬T KHáº¨U má»Ÿ form, KHÃ”NG pháº£i slug thiá»‡p -> gá»i API sáº½ 404.
const DEFAULT_CARD_SLUG = "thiep-549194";

const SALUTATION_PRESETS = [
  "",
  "Anh",
  "Chá»‹",
  "Em",
  "Báº¡n",
  "CÃ´",
  "ChÃº",
  "BÃ¡c",
  "Gia Ä‘Ã¬nh",
  "Vá»£ chá»“ng",
];

interface GeneratedGuestLink {
  id: string;
  name: string;
  url: string;
  createdAt: number;
}

export function GuestLinkGeneratorClient() {
  const [hydrated, setHydrated] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Mode: "single" (nháº­p tá»«ng ngÆ°á»i) | "bulk" (nháº­p nhiá»u ngÆ°á»i cÃ¹ng lÃºc)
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
      if (window.sessionStorage.getItem(SESSION_UNLOCK_KEY) === "1") {
        setUnlocked(true);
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
        // Bá» qua lá»—i Ä‘á»c localStorage
      }
    }
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(SAVED_GUESTS_KEY, JSON.stringify(items));
    } catch {
      // Bá» qua lá»—i ghi localStorage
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

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim().toLowerCase() === ACCESS_PASSWORD) {
      setUnlocked(true);
      setPasswordError("");
      setPasswordInput("");
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
      }
    } else {
      setPasswordError("Máº­t kháº©u chÆ°a Ä‘Ãºng. Vui lÃ²ng thá»­ láº¡i!");
    }
  };

  const handleLock = () => {
    setUnlocked(false);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(SESSION_UNLOCK_KEY);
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
    const msg = `ðŸ’Œ TrÃ¢n trá»ng kÃ­nh má»i ${item.name} Ä‘áº¿n chung vui Lá»… ThÃ nh HÃ´n cá»§a Nguyá»…n ThÃ¡i & VÅ© LÃ nh!\nXem thiá»‡p cÆ°á»›i & xÃ¡c nháº­n tham dá»± táº¡i Ä‘Ã¢y nhÃ©: ${liveUrl}`;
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
        {/* Header thÆ°Æ¡ng hiá»‡u thiá»‡p 13 */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-6 space-y-2"
        >
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-[#F2DCE3] text-[11px] font-bold tracking-[0.18em] text-[#B67283] uppercase shadow-xs">
            <Sparkles className="size-3.5 text-[#D494A3]" />
            <span>Thiá»‡p Máº«u 13 Â· Gold Cream Luxury</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#4A3339]">
            Nguyá»…n ThÃ¡i &amp; VÅ© LÃ nh
          </h1>
          <p className="text-xs sm:text-sm text-[#755860]">
            CÃ´ng cá»¥ táº¡o nhanh link thiá»‡p cÆ°á»›i cÃ¡ nhÃ¢n hÃ³a cho tá»«ng khÃ¡ch má»i
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {!unlocked ? (
            /* â”€â”€ MÃ€N HÃŒNH NHáº¬P Máº¬T KHáº¨U â”€â”€ */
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
                  Nháº­p máº­t kháº©u truy cáº­p
                </h2>
                <p className="text-xs text-[#755860]">
                  Vui lÃ²ng nháº­p máº­t kháº©u Ä‘á»ƒ má»Ÿ trang xuáº¥t link má»i khÃ¡ch cho thiá»‡p cÆ°á»›i.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#755860] block">
                  Máº­t kháº©u
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (passwordError) setPasswordError("");
                    }}
                    placeholder="Nháº­p máº­t kháº©u..."
                    autoFocus
                    className="w-full pl-4 pr-11 py-3 rounded-2xl border border-[#EFE0E5] bg-[#FFFDFD] text-sm text-[#4A3339] focus:outline-none focus:ring-2 focus:ring-[#D494A3]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "áº¨n máº­t kháº©u" : "Hiá»‡n máº­t kháº©u"}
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
                <span>Má»Ÿ KhÃ³a Trang Xuáº¥t Link</span>
              </button>
            </motion.form>
          ) : (
            /* â”€â”€ GIAO DIá»†N Táº O LINK KHÃCH Má»œI â”€â”€ */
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
                    {tab === "links" ? "Táº¡o link khÃ¡ch" : "ÄÃ£ xÃ¡c nháº­n"}
                  </button>
                ))}
              </div>
              {activeTab === "rsvp" ? (
                <GuestRsvpPanel slug={cleanSlug} accessCode={ACCESS_PASSWORD} />
              ) : activeTab === "album" ? (
                <GuestAlbumPanel slug={cleanSlug} accessCode={ACCESS_PASSWORD} />
              ) : (
                <>              {!cleanSlug && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
                  ChÆ°a cÃ³ slug thiá»‡p nÃªn chÆ°a thá»ƒ táº¡o link. HÃ£y nháº­p slug á»Ÿ pháº§n cáº¥u hÃ¬nh bÃªn dÆ°á»›i,.
                </div>
              )}
              {/* Card nháº­p thÃ´ng tin khÃ¡ch má»i */}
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
                      <span>Tá»«ng ngÆ°á»i</span>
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
                      <span>Nhiá»u ngÆ°á»i (hÃ ng loáº¡t)</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowSlugConfig((v) => !v)}
                      title="Cáº¥u hÃ¬nh slug thiá»‡p"
                      className="p-2 rounded-xl border border-[#EFE0E5] text-[#755860] hover:bg-[#FDF4F6] transition cursor-pointer"
                    >
                      <Settings2 className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleLock}
                      title="KhÃ³a láº¡i"
                      className="p-2 rounded-xl border border-[#EFE0E5] text-[#755860] hover:bg-[#FDF4F6] transition cursor-pointer"
                    >
                      <Lock className="size-4" />
                    </button>
                  </div>
                </div>

                {showSlugConfig && (
                  <div className="p-3.5 rounded-2xl bg-[#FFF9FA] border border-[#F2DCE3] space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block">
                      ÄÆ°á»ng dáº«n thiá»‡p (Slug)
                    </label>
                    <input
                      type="text"
                      value={cardSlug}
                      onChange={(e) => setCardSlug(e.target.value)}
                      placeholder={DEFAULT_CARD_SLUG}
                      className="w-full px-3 py-2 rounded-xl border border-[#EFE0E5] bg-white text-xs text-[#4A3339] focus:outline-none focus:ring-2 focus:ring-[#D494A3]"
                    />
                    <p className="text-[10px] text-[#967880]">
                      Máº·c Ä‘á»‹nh lÃ  máº«u 13: <code className="font-mono">{DEFAULT_CARD_SLUG}</code>
                    </p>
                  </div>
                )}

                {inputMode === "single" ? (
                  <form onSubmit={handleAddSingle} className="space-y-3.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1.5">
                        XÆ°ng hÃ´ nhanh (tÃ¹y chá»n)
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
                            {preset || "KhÃ´ng dÃ¹ng"}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1">
                        TÃªn khÃ¡ch má»i *
                      </label>
                      <input
                        type="text"
                        value={singleName}
                        onChange={(e) => setSingleName(e.target.value)}
                        placeholder="VD: Minh Tuáº¥n, Lan Anh, BÃ¡c Háº£i..."
                        className="w-full px-4 py-3 rounded-2xl border border-[#EFE0E5] bg-[#FFFDFD] text-sm focus:outline-none focus:ring-2 focus:ring-[#D494A3]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!singleName.trim()}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#D494A3] to-[#C2788B] text-white text-xs font-bold tracking-wider uppercase shadow-md hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Heart className="size-4 fill-white" />
                      <span>Xuáº¥t Link Thiá»‡p Ngay</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAddBulk} className="space-y-3.5">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1">
                        Danh sÃ¡ch khÃ¡ch má»i (má»—i ngÆ°á»i 1 dÃ²ng)
                      </label>
                      <textarea
                        rows={5}
                        value={bulkText}
                        onChange={(e) => setBulkText(e.target.value)}
                        placeholder={"Anh Minh Tuáº¥n\nChá»‹ Ngá»c HÃ \nGia Ä‘Ã¬nh BÃ¡c Háº£i\nBáº¡n Lan Anh\nEm HoÃ ng Nam"}
                        className="w-full px-4 py-3 rounded-2xl border border-[#EFE0E5] bg-[#FFFDFD] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#D494A3]"
                      />
                      <p className="text-[11px] text-[#967880] mt-1">
                        Nháº­p bao nhiÃªu dÃ²ng sáº½ xuáº¥t ra báº¥y nhiÃªu link riÃªng (VD: 5 dÃ²ng â†’ 5 link).
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={!bulkText.trim()}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#D494A3] to-[#C2788B] text-white text-xs font-bold tracking-wider uppercase shadow-md hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Link2 className="size-4" />
                      <span>
                        Xuáº¥t{" "}
                        {bulkText
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .filter(Boolean).length || ""}{" "}
                        Link Thiá»‡p
                      </span>
                    </button>
                  </form>
                )}
              </div>

              {/* Danh sÃ¡ch link Ä‘Ã£ xuáº¥t */}
              {items.length > 0 && (
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F2DCE3] shadow-[0_14px_38px_rgba(168,98,116,0.08)] space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2 className="text-sm font-serif font-bold text-[#4A3339] flex items-center gap-1.5">
                      <Sparkles className="size-4 text-[#D494A3]" />
                      <span>Danh sÃ¡ch link Ä‘Ã£ táº¡o ({items.length})</span>
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyAll}
                        className="px-3 py-1.5 rounded-xl bg-[#FDF4F6] hover:bg-[#F8E6EC] border border-[#F2DCE3] text-[#A36172] text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedAll ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                        <span>{copiedAll ? "ÄÃ£ copy táº¥t cáº£" : "Copy táº¥t cáº£"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={clearAll}
                        className="px-2.5 py-1.5 rounded-xl border border-[#EFE0E5] text-[#967880] hover:text-rose-600 hover:border-rose-200 text-[11px] font-semibold transition cursor-pointer"
                      >
                        XÃ³a háº¿t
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
                                KÃ­nh má»i: <span className="text-[#B67283]">{item.name}</span>
                              </p>
                              <p className="text-[11px] text-[#755860] truncate mt-0.5 font-mono">
                                {liveUrl}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label="XÃ³a khÃ¡ch má»i"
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
                                  <span className="text-emerald-700">ÄÃ£ copy link</span>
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
                                  <span className="text-emerald-700">ÄÃ£ copy lá»i má»i</span>
                                </>
                              ) : (
                                <>
                                  <MessageSquareHeart className="size-3.5" />
                                  <span>Copy KÃ¨m Lá»i Má»i</span>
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
