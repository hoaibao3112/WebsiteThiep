"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Heart,
  Calendar,
  Clock,
  MapPin,
  Camera,
  Gift,
  MessageSquareHeart,
  Send,
  Menu,
  X,
  Check,
  Loader2,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { CardDetail, WeddingDataPayload } from "@/types/card.types";
import { ApiClient } from "@/lib/api";

interface Template13GoldCreamLuxuryProps {
  card: CardDetail;
  data: WeddingDataPayload;
  primaryColor?: string;
  guestName?: string;
  onOpenRsvp: () => void;
  onOpenGift: () => void;
  onSelectPhoto: (url: string) => void;
  isPreview?: boolean;
}

const DEFAULT_TIMELINE = [
  {
    time: "15:30",
    date: "19/12/2026",
    title: "Tiệc Cưới Nhà Gái — Tại Tư Gia",
    desc: "Đón tiếp quan khách và chung vui bữa tiệc thân mật tại Thôn Đồng Phúc, Xã Đồng Việt, TP. Bắc Ninh.",
  },
  {
    time: "07:00",
    date: "20/12/2026",
    title: "Lễ Gia Tiên & Lễ Vu Quy",
    desc: "Nghi thức gia tiên truyền thống và lễ rước dâu tại tư gia nhà gái.",
  },
  {
    time: "09:30",
    date: "20/12/2026",
    title: "Lễ Thành Hôn — Nhà Hàng Rùa Vàng",
    desc: "Nghi thức thành hôn trang trọng tại Số 3, Đường Hùng Vương 1, P. Bắc Giang, TP. Bắc Ninh.",
  },
  {
    time: "10:00",
    date: "20/12/2026",
    title: "Khai Tiệc Mừng Cưới",
    desc: "Chung vui bữa tiệc hỷ cùng gia đình hai họ và bạn bè thân thiết.",
  },
];

const WISH_EMOJIS = ["💍", "🥂", "❤️", "✨", "🕊️", "💐", "🎉"];

function optimizeGalleryThumb(url: string): string {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
  if (url.includes("/image/upload/f_auto") || url.includes("/image/upload/w_")) return url;
  return url.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_800/");
}

function getCalendarGrid(year: number, monthIndex: number): Array<number | null> {
  const firstDay = new Date(year, monthIndex, 1).getDay(); // 0=CN, 1=T2 ... 6=T7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

export const Template13GoldCreamLuxury: React.FC<Template13GoldCreamLuxuryProps> = ({
  card,
  data,
  guestName,
  onOpenRsvp,
  onOpenGift,
  onSelectPhoto,
  isPreview = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [galleryTab, setGalleryTab] = useState<"ALL" | "STUDIO" | "OUTDOOR">("ALL");
  const [visiblePhotoCount, setVisiblePhotoCount] = useState(12);

  // Inline RSVP state
  const [rsvpName, setRsvpName] = useState(guestName || "");
  const [rsvpPhone, setRsvpPhone] = useState("");
  const [rsvpSide, setRsvpSide] = useState<"GROOM" | "BRIDE" | "BOTH">("BOTH");
  const [rsvpStatus, setRsvpStatus] = useState<"ATTENDING" | "DECLINED">("ATTENDING");
  const [rsvpEvent, setRsvpEvent] = useState("Cả Hai Buổi Tiệc");
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Inline Guestbook / Wish state
  const [wishName, setWishName] = useState("");
  const [wishRelation, setWishRelation] = useState("");
  const [wishEmoji, setWishEmoji] = useState("❤️");
  const [wishContent, setWishContent] = useState("");
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishFeedback, setWishFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [wishesList, setWishesList] = useState<Array<{ id?: string; senderName: string; content: string; emoji?: string }>>([
    { id: "w-demo-1", senderName: "Gia đình Bác Hải", content: "Chúc hai cháu trăm năm hạnh phúc, sớm sinh quý tử!", emoji: "🥂" },
    { id: "w-demo-2", senderName: "Hội bạn thân Bắc Ninh", content: "Chúc mừng Văn Thái & Vũ Lành viên mãn trọn đời!", emoji: "💍" },
  ]);

  const groomFull = data.groom?.fullName || "Nguyễn Văn Thái";
  const groomShort = data.groom?.shortName || "Văn Thái";
  const brideFull = data.bride?.fullName || "Vũ Thị Lành";
  const brideShort = data.bride?.shortName || "Thị Lành";

  const groomFather = data.groom?.parents?.fatherName || "Ông: Nguyễn Văn Bình";
  const groomMother = data.groom?.parents?.motherName || "Bà: Nguyễn Thị Hải";
  const groomAddress = data.groom?.parents?.address || data.groom?.address || "Phường Bắc Giang, Thành phố Bắc Ninh";

  const brideFather = data.bride?.parents?.fatherName || "Ông: Vũ Trí Thăng";
  const brideMother = data.bride?.parents?.motherName || "Bà: Nguyễn Thị Vân";
  const brideAddress = data.bride?.parents?.address || data.bride?.address || "Xã Đồng Việt, Thành phố Bắc Ninh";

  const announcementLabel =
    data.ceremonyAnnouncementType === "VU_QUY"
      ? "TRÂN TRỌNG BÁO TIN LỄ VU QUY"
      : data.ceremonyAnnouncementType === "TAN_HON"
      ? "TRÂN TRỌNG BÁO TIN LỄ TÂN HÔN"
      : "TRÂN TRỌNG BÁO TIN LỄ THÀNH HÔN";

  const events = Array.isArray(card.events) && card.events.length > 0 ? card.events : data.events || [];
  const mainEvent = events[0];
  const parsedDate = mainEvent?.eventDate ? new Date(mainEvent.eventDate) : new Date("2026-12-20T09:30:00+07:00");
  const targetTimestamp = isNaN(parsedDate.getTime())
    ? new Date("2026-12-20T09:30:00+07:00").getTime()
    : parsedDate.getTime();
  const targetDate = useMemo(() => new Date(targetTimestamp), [targetTimestamp]);

  // Countdown state
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, targetTimestamp - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [targetTimestamp]);

  // Calendar grid for target month
  const calYear = targetDate.getFullYear();
  const calMonth = targetDate.getMonth();
  const calCells = useMemo(() => getCalendarGrid(calYear, calMonth), [calYear, calMonth]);
  const highlightedDays = useMemo(() => {
    const set = new Set<number>();
    events.forEach((ev) => {
      if (!ev.eventDate) return;
      const d = new Date(ev.eventDate);
      if (!isNaN(d.getTime()) && d.getMonth() === calMonth && d.getFullYear() === calYear) {
        set.add(d.getDate());
      }
    });
    if (set.size === 0) {
      set.add(19);
      set.add(20);
    }
    return set;
  }, [events, calMonth, calYear]);

  const coverPhoto =
    data.coverPhotoUrl ||
    card.photos?.find((p) => p.isCover)?.url ||
    card.photos?.[0]?.url ||
    "/images/demo/templates/t13-gold-cream/photo-25.webp";

  const brideAvatar = data.bride?.avatarUrl || "/images/demo/templates/t13-gold-cream/photo-20.webp";
  const groomAvatar = data.groom?.avatarUrl || "/images/demo/templates/t13-gold-cream/photo-18.webp";

  const allPhotos = useMemo(() => {
    const list = card.photos && card.photos.length > 0 ? card.photos : [];
    if (list.length > 0) return list;
    return [
      { id: "d1", url: "/images/demo/templates/t13-gold-cream/photo-25.webp", caption: "Văn Thái & Thị Lành — Khoảnh khắc ngọt ngào", category: "STUDIO" as const },
      { id: "d2", url: "/images/demo/templates/t13-gold-cream/photo-24.webp", caption: "Nụ cười hạnh phúc", category: "STUDIO" as const },
      { id: "d3", url: "/images/demo/templates/t13-gold-cream/photo-20.webp", caption: "Cô dâu Vũ Thị Lành", category: "STUDIO" as const },
      { id: "d4", url: "/images/demo/templates/t13-gold-cream/photo-18.webp", caption: "Chú rể & Cô dâu", category: "OUTDOOR" as const },
      { id: "d5", url: "/images/demo/templates/t13-gold-cream/photo-17.webp", caption: "Tay trong tay", category: "OUTDOOR" as const },
      { id: "d6", url: "/images/demo/templates/t13-gold-cream/photo-27.webp", caption: "Nét dịu dàng ngày cưới", category: "OUTDOOR" as const },
    ];
  }, [card.photos]);

  const filteredPhotos = useMemo(() => {
    if (galleryTab === "ALL") return allPhotos;
    const matched = allPhotos.filter((p) => p.category === galleryTab);
    return matched.length > 0 ? matched : allPhotos;
  }, [allPhotos, galleryTab]);

  const monogram = `${groomShort.trim().split(/\s+/).pop()?.[0] || "T"} & ${brideShort.trim().split(/\s+/).pop()?.[0] || "L"}`;

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) {
      setRsvpFeedback({ type: "err", text: "Vui lòng nhập họ và tên của bạn." });
      return;
    }
    if (isPreview || card.id?.startsWith("demo-")) {
      setRsvpFeedback({ type: "ok", text: "Đã ghi nhận xác nhận tham dự (Chế độ xem mẫu)." });
      return;
    }
    setRsvpSubmitting(true);
    setRsvpFeedback(null);
    const res = await ApiClient.request("/rsvp", {
      method: "POST",
      body: JSON.stringify({
        cardId: card.id,
        fullName: rsvpName.trim(),
        phone: rsvpPhone.trim() || undefined,
        side: rsvpSide,
        status: rsvpStatus,
        guestCount: rsvpCount,
        note: `Tham dự: ${rsvpEvent}`,
      }),
    });
    setRsvpSubmitting(false);
    if (res.success) {
      setRsvpFeedback({ type: "ok", text: "Cảm ơn bạn đã xác nhận tham dự!" });
    } else {
      setRsvpFeedback({ type: "err", text: res.error || "Không thể gửi xác nhận, vui lòng thử lại." });
    }
  };

  const handleWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim() || !wishContent.trim()) {
      setWishFeedback({ type: "err", text: "Vui lòng nhập tên và nội dung lời chúc." });
      return;
    }
    if (isPreview || card.id?.startsWith("demo-")) {
      setWishesList((prev) => [{ id: `local-${Date.now()}`, senderName: wishName.trim(), content: wishContent.trim(), emoji: wishEmoji }, ...prev]);
      setWishContent("");
      setWishFeedback({ type: "ok", text: "Đã thêm lời chúc (Chế độ xem mẫu)." });
      return;
    }
    setWishSubmitting(true);
    setWishFeedback(null);
    const res = await ApiClient.request("/wishes", {
      method: "POST",
      body: JSON.stringify({
        cardId: card.id,
        senderName: wishName.trim(),
        content: wishRelation.trim() ? `[${wishRelation.trim()}] ${wishContent.trim()}` : wishContent.trim(),
        emoji: wishEmoji,
      }),
    });
    setWishSubmitting(false);
    if (res.success) {
      setWishesList((prev) => [{ id: `new-${Date.now()}`, senderName: wishName.trim(), content: wishContent.trim(), emoji: wishEmoji }, ...prev]);
      setWishContent("");
      setWishFeedback({ type: "ok", text: "Cảm ơn lời chúc phúc ngọt ngào của bạn!" });
    } else {
      setWishFeedback({ type: "err", text: res.error || "Không thể gửi lời chúc, vui lòng thử lại." });
    }
  };

  const timelineItems =
    data.timelineEvents && data.timelineEvents.length > 0
      ? data.timelineEvents.map((t) => ({ time: t.time, date: "", title: t.title, desc: "" }))
      : DEFAULT_TIMELINE;

  const bridePartyEvent = events.find((ev) => ev.eventName?.toLowerCase().includes("nhà gái") || ev.eventName?.toLowerCase().includes("vu quy"));
  const groomPartyEvent = events.find((ev) => ev.eventName?.toLowerCase().includes("nhà trai") || ev.eventName?.toLowerCase().includes("thành hôn") || ev.eventName?.toLowerCase().includes("rùa vàng"));

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#3A2B24] font-sans pb-24">
      <div className="max-w-[440px] mx-auto bg-[#FAF6F0] shadow-xl relative">
        {/* ── 1. STICKY TOP HEADER ── */}
        <header className="sticky top-0 z-30 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#E8DEC8] px-4 py-2.5 flex items-center justify-between">
          <div className="size-9 rounded-full border-2 border-[#B88B36] bg-white flex items-center justify-center text-[11px] font-serif font-bold text-[#8E6721] shadow-2xs">
            {monogram}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (isPreview ? onOpenRsvp() : scrollToSection("t13-rsvp"))}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#B88B36] to-[#D4AF37] text-white text-[11px] font-bold tracking-wide shadow-sm flex items-center gap-1.5 cursor-pointer hover:opacity-95 transition"
            >
              <Heart className="size-3 fill-white" />
              <span>XÁC NHẬN THAM DỰ</span>
            </button>
            <button
              type="button"
              aria-label="Mở menu điều hướng"
              onClick={() => setMenuOpen((v) => !v)}
              className="p-1.5 rounded-lg text-[#5A4638] hover:bg-[#EFE6D5] transition cursor-pointer"
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </header>

        {menuOpen && (
          <nav className="sticky top-[57px] z-20 bg-white/95 backdrop-blur-md border-b border-[#E8DEC8] px-4 py-3 grid grid-cols-2 gap-2 text-xs font-semibold text-[#5A4638] shadow-md">
            {[
              { id: "t13-couple", label: "Cô dâu & Chú rể" },
              { id: "t13-events", label: "Thời gian & Địa điểm" },
              { id: "t13-gallery", label: "Khoảnh khắc kỷ niệm" },
              { id: "t13-rsvp", label: "Xác nhận tham dự" },
              { id: "t13-gift", label: "Hộp mừng cưới" },
              { id: "t13-wishes", label: "Sổ lưu bút" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="text-left px-3 py-2 rounded-xl hover:bg-[#FAF6F0] transition cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}

        {/* ── 2. HERO SAVE THE DATE + LỊCH ĐỎ ĐÔ ── */}
        <section className="px-5 pt-7 pb-6 text-center space-y-4">
          <p
            data-editable-field="hero-subtitle"
            data-editable-type="text"
            className="text-[11px] font-bold tracking-[0.22em] text-[#9E7628] uppercase"
          >
            {data.heroSubtitle || announcementLabel}
          </p>

          <h1 className="text-3xl font-serif font-semibold tracking-[0.18em] text-[#B88B36]">
            SAVE THE DATE
          </h1>

          <div className="flex items-center justify-center gap-2.5 text-3xl font-script text-[#2A1F1A]">
            <span data-editable-field="groom-short" data-editable-type="text">{groomShort}</span>
            <span className="text-[#C89B3C] text-xl">💍</span>
            <span data-editable-field="bride-short" data-editable-type="text">{brideShort}</span>
          </div>

          {guestName && (
            <div className="inline-block px-4 py-1.5 rounded-full bg-white border border-[#E6D7B9] text-xs text-[#6B543D] shadow-2xs">
              Trân trọng kính mời: <strong className="text-[#5A1216]">{guestName}</strong>
            </div>
          )}

          {/* Thẻ Lịch Đỏ Đô Bo Tròn */}
          <div className="relative mt-6 pt-4">
            <div className="absolute left-1/2 -translate-x-1/2 top-0 z-10 size-10 rounded-full bg-white border-2 border-[#C89B3C] shadow-md flex items-center justify-center">
              <Heart className="size-4 fill-[#B88B36] text-[#B88B36]" />
            </div>
            <div className="bg-[#5A1216] text-[#F9EEDB] rounded-3xl px-5 pt-8 pb-5 shadow-xl border border-[#8D2B31]">
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#E7CFA2] mb-1">
                ĐÁM CƯỚI CỦA CHÚNG MÌNH DIỄN RA VÀO
              </p>
              <h2 className="text-xl font-serif tracking-[0.25em] text-[#F4D99E] mb-4">
                THÁNG {calMonth + 1}
              </h2>

              <div className="grid grid-cols-7 gap-y-2 text-[11px] font-semibold">
                {["CN", "T2", "T3", "T4", "T5", "T6", "T7"].map((d) => (
                  <div key={d} className="text-[#E3C17A] pb-1">
                    {d}
                  </div>
                ))}
                {calCells.map((day, idx) => {
                  if (!day) return <div key={`empty-${idx}`} />;
                  const isHighlighted = highlightedDays.has(day);
                  return (
                    <div key={day} className="flex items-center justify-center h-7">
                      {isHighlighted ? (
                        <span className="size-6 rounded-full bg-[#E11D48] text-white font-bold flex items-center justify-center shadow-md ring-2 ring-[#F4D99E]/70">
                          {day}
                        </span>
                      ) : (
                        <span className="text-[#F5E6D3]/90">{day}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 pt-3 border-t border-white/15 text-[11px] italic text-[#E7CFA2]">
                Âm lịch: {mainEvent?.lunarDate || "Ngày 12 Tháng 11 Năm Bính Ngọ"}
              </p>
            </div>
          </div>

          {/* 4 Ô Đếm Ngược */}
          <div className="grid grid-cols-4 gap-2.5 pt-2" suppressHydrationWarning>
            {[
              { val: countdown.days, label: "NGÀY" },
              { val: countdown.hours, label: "GIỜ" },
              { val: countdown.minutes, label: "PHÚT" },
              { val: countdown.seconds, label: "GIÂY" },
            ].map((item) => (
              <div key={item.label} className="bg-white rounded-2xl py-3 border border-[#E8DEC8] shadow-sm">
                <div className="text-xl font-serif font-bold text-[#2A1F1A]">
                  {String(item.val).padStart(2, "0")}
                </div>
                <div className="text-[9px] font-bold tracking-widest text-[#8B735B] mt-0.5">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── 3. HẠNH PHÚC TRĂM NĂM + KHUNG VÒM ẢNH CƯỚI ── */}
        <section className="px-5 pb-6 text-center">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-[#E5D4B3] text-[11px] font-bold tracking-widest text-[#9E7628] shadow-xs -mb-3 relative z-10">
            <Sparkles className="size-3.5 text-[#C89B3C]" />
            <span>HẠNH PHÚC TRĂM NĂM</span>
            <Sparkles className="size-3.5 text-[#C89B3C]" />
          </div>
          <div
            data-editable-field="cover-photo"
            data-editable-type="image"
            onClick={() => onSelectPhoto(coverPhoto)}
            className="rounded-t-[180px] rounded-b-3xl overflow-hidden border-4 border-white shadow-xl bg-stone-100 aspect-[3/4] cursor-pointer"
          >
            <img
              src={coverPhoto}
              alt={`${groomShort} & ${brideShort}`}
              className="w-full h-full object-cover object-top"
            />
          </div>
        </section>

        {/* ── 4. THẺ CÔ DÂU & CHÚ RỂ ── */}
        <section id="t13-couple" className="px-5 pb-6 space-y-4">
          {/* Cô Dâu */}
          <div className="bg-white rounded-3xl p-4 border border-[#EDE3D2] shadow-sm text-center space-y-3">
            <div
              data-editable-field="bride-avatar"
              data-editable-type="image"
              onClick={() => onSelectPhoto(brideAvatar)}
              className="w-full aspect-[3/4] rounded-2xl overflow-hidden bg-stone-100 cursor-pointer"
            >
              <img src={brideAvatar} alt={brideFull} className="w-full h-full object-cover object-top" />
            </div>
            <span className="inline-block px-3 py-0.5 rounded-full bg-[#F7EEDB] text-[#9E7628] text-[10px] font-bold tracking-widest uppercase">
              CÔ DÂU · {data.bride?.birthOrder || "Con út"}
            </span>
            <h3 data-editable-field="bride-name" data-editable-type="text" className="text-3xl font-script text-[#B88B36]">
              {brideFull}
            </h3>
            <p className="text-xs italic text-[#6D5B4E] leading-relaxed px-2">
              “{data.bride?.story || "Từ khoảnh khắc đầu tiên anh trao ánh mắt ấy, em biết trái tim mình đã tìm được bến đỗ bình yên."}”
            </p>
          </div>

          {/* Chú Rể */}
          <div className="bg-white rounded-3xl p-4 border border-[#EDE3D2] shadow-sm text-center space-y-3">
            <div
              data-editable-field="groom-avatar"
              data-editable-type="image"
              onClick={() => onSelectPhoto(groomAvatar)}
              className="w-full aspect-[3/4] rounded-2xl overflow-hidden bg-stone-100 cursor-pointer"
            >
              <img src={groomAvatar} alt={groomFull} className="w-full h-full object-cover object-top" />
            </div>
            <span className="inline-block px-3 py-0.5 rounded-full bg-[#F7EEDB] text-[#9E7628] text-[10px] font-bold tracking-widest uppercase">
              CHÚ RỂ · {data.groom?.birthOrder || "Con trưởng"}
            </span>
            <h3 data-editable-field="groom-name" data-editable-type="text" className="text-3xl font-script text-[#B88B36]">
              {groomFull}
            </h3>
            <p className="text-xs italic text-[#6D5B4E] leading-relaxed px-2">
              “{data.groom?.story || "Cảm ơn em đã đồng hành và nắm tay anh bước vào hành trình hạnh phúc trọn đời."}”
            </p>
          </div>
        </section>

        {/* ── 5. TIỆC CƯỚI NHÀ GÁI & NHÀ TRAI ── */}
        <section id="t13-events" className="px-5 pb-6 space-y-4">
          {/* Nhà Gái */}
          <div className="bg-white rounded-3xl p-5 border border-[#EDE3D2] shadow-sm text-center space-y-3">
            <h3 className="text-sm font-serif font-bold tracking-[0.15em] text-[#B88B36] uppercase">
              TIỆC CƯỚI NHÀ GÁI
            </h3>
            <div className="flex items-center justify-center gap-2 flex-wrap text-[11px] font-semibold text-[#6D5B4E]">
              <span className="px-3 py-1 rounded-full bg-[#FAF5EB] border border-[#E8DEC8] inline-flex items-center gap-1">
                <Calendar className="size-3 text-[#B88B36]" />
                {bridePartyEvent?.eventDate ? new Date(bridePartyEvent.eventDate).toLocaleDateString("vi-VN") : "19/12/2026"}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#FAF5EB] border border-[#E8DEC8] inline-flex items-center gap-1">
                <Clock className="size-3 text-[#B88B36]" />
                {bridePartyEvent?.welcomingTime || "15:30 Chiều (11/11 Bính Ngọ)"}
              </span>
            </div>
            <div className="py-1 space-y-1">
              <p data-editable-field="bride-father" data-editable-type="text" className="text-2xl font-script text-[#2A1F1A]">
                {brideFather}
              </p>
              <p data-editable-field="bride-mother" data-editable-type="text" className="text-2xl font-script text-[#2A1F1A]">
                {brideMother}
              </p>
            </div>
            <div className="pt-2 border-t border-[#F2EAE0] space-y-1">
              <p className="text-[10px] font-bold tracking-widest text-[#8B735B] uppercase">
                {bridePartyEvent?.venueName || "TƯ GIA NHÀ GÁI"}
              </p>
              <p className="text-xs text-[#5A4638]">
                {bridePartyEvent?.address || `Thôn Đồng Phúc, ${brideAddress}`}
              </p>
            </div>
            <a
              href={bridePartyEvent?.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(bridePartyEvent?.address || brideAddress)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#B88B36] to-[#D4AF37] text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 hover:opacity-95 transition"
            >
              <MapPin className="size-3.5" />
              <span>Chỉ Đường</span>
              <ExternalLink className="size-3 opacity-80" />
            </a>
          </div>

          {/* Nhà Trai */}
          <div className="bg-white rounded-3xl p-5 border border-[#EDE3D2] shadow-sm text-center space-y-3">
            <h3 className="text-sm font-serif font-bold tracking-[0.15em] text-[#B88B36] uppercase">
              TIỆC CƯỚI NHÀ TRAI
            </h3>
            <div className="flex items-center justify-center gap-2 flex-wrap text-[11px] font-semibold text-[#6D5B4E]">
              <span className="px-3 py-1 rounded-full bg-[#FAF5EB] border border-[#E8DEC8] inline-flex items-center gap-1">
                <Calendar className="size-3 text-[#B88B36]" />
                {groomPartyEvent?.eventDate ? new Date(groomPartyEvent.eventDate).toLocaleDateString("vi-VN") : "20/12/2026"}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#FAF5EB] border border-[#E8DEC8] inline-flex items-center gap-1">
                <Clock className="size-3 text-[#B88B36]" />
                {groomPartyEvent?.welcomingTime || "09:30 Lễ · 10:00 Tiệc"}
              </span>
            </div>
            <div className="py-1 space-y-1">
              <p data-editable-field="groom-father" data-editable-type="text" className="text-2xl font-script text-[#2A1F1A]">
                {groomFather}
              </p>
              <p data-editable-field="groom-mother" data-editable-type="text" className="text-2xl font-script text-[#2A1F1A]">
                {groomMother}
              </p>
            </div>
            <div className="pt-2 border-t border-[#F2EAE0] space-y-1">
              <p className="text-[10px] font-bold tracking-widest text-[#8B735B] uppercase">
                {groomPartyEvent?.venueName || "NHÀ HÀNG RÙA VÀNG"}
              </p>
              <p className="text-xs text-[#5A4638]">
                {groomPartyEvent?.address || `Số 3, Đường Hùng Vương 1, ${groomAddress}`}
              </p>
            </div>
            <a
              href={groomPartyEvent?.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(groomPartyEvent?.address || "Nhà hàng Rùa Vàng Bắc Ninh")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#B88B36] to-[#D4AF37] text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 hover:opacity-95 transition"
            >
              <MapPin className="size-3.5" />
              <span>Chỉ Đường</span>
              <ExternalLink className="size-3 opacity-80" />
            </a>
          </div>
        </section>

        {/* ── 6. CHƯƠNG TRÌNH TIỆC CƯỚI ── */}
        <section className="px-5 pb-6">
          <div className="bg-white rounded-3xl p-5 border border-[#EDE3D2] shadow-sm space-y-4">
            <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#9E7628] uppercase flex items-center justify-center gap-2">
              <Clock className="size-4 text-[#B88B36]" />
              <span>CHƯƠNG TRÌNH TIỆC CƯỚI</span>
            </h3>
            <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[#E5D4B3]">
              {timelineItems.map((item, i) => (
                <div key={`${item.title}-${i}`} className="relative space-y-1">
                  <span className="absolute -left-[21px] top-1 size-3 rounded-full bg-white border-2 border-[#B88B36]" />
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FAF5EB] border border-[#E8DEC8] text-[10px] font-bold text-[#9E7628]">
                      {item.time}
                    </span>
                    {item.date && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF5EB] border border-[#E8DEC8] text-[10px] font-semibold text-[#6D5B4E]">
                        {item.date}
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-bold text-[#2A1F1A]">{item.title}</h4>
                  {item.desc && <p className="text-[11px] text-[#6D5B4E] leading-relaxed">{item.desc}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 7. KHOẢNH KHẮC KỶ NIỆM (PHOTO GALLERY + FILTER TABS) ── */}
        <section id="t13-gallery" className="px-5 pb-6">
          <div className="bg-white rounded-3xl p-5 border border-[#EDE3D2] shadow-sm space-y-4">
            <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#9E7628] uppercase flex items-center justify-center gap-2">
              <Camera className="size-4 text-[#B88B36]" />
              <span>KHOẢNH KHẮC KỶ NIỆM</span>
            </h3>

            <div className="flex items-center justify-center gap-1.5 bg-[#FAF5EB] p-1 rounded-full border border-[#E8DEC8]">
              {[
                { key: "ALL", label: "Tất Cả" },
                { key: "STUDIO", label: "Ảnh Studio" },
                { key: "OUTDOOR", label: "Ngoại Cảnh" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setGalleryTab(tab.key as "ALL" | "STUDIO" | "OUTDOOR")}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                    galleryTab === tab.key
                      ? "bg-[#C89B3C] text-white shadow-xs"
                      : "text-[#6D5B4E] hover:text-[#2A1F1A]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {filteredPhotos.slice(0, visiblePhotoCount).map((photo, idx) => (
                <button
                  key={photo.id || idx}
                  type="button"
                  onClick={() => onSelectPhoto(photo.url)}
                  className="aspect-[3/4] rounded-2xl overflow-hidden bg-stone-100 border border-[#EDE3D2] shadow-xs cursor-pointer group"
                >
                  <img
                    src={optimizeGalleryThumb(photo.url)}
                    alt={photo.caption || `Ảnh cưới ${idx + 1}`}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                  />
                </button>
              ))}
            </div>

            {filteredPhotos.length > visiblePhotoCount && (
              <button
                type="button"
                onClick={() => setVisiblePhotoCount((c) => c + 16)}
                className="w-full py-2.5 rounded-xl border border-[#E5D4B3] bg-[#FAF5EB] hover:bg-[#F3E8D3] text-[#8E6721] text-xs font-bold transition cursor-pointer"
              >
                Xem thêm ảnh (còn {filteredPhotos.length - visiblePhotoCount} ảnh)
              </button>
            )}
          </div>
        </section>

        {/* ── 8. SỔ XÁC NHẬN (RSVP INLINE) ── */}
        <section id="t13-rsvp" className="px-5 pb-6">
          <form onSubmit={handleRsvpSubmit} className="bg-white rounded-3xl p-5 border border-[#EDE3D2] shadow-sm space-y-3.5">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#9E7628] uppercase flex items-center justify-center gap-1.5">
                <Heart className="size-4 fill-[#B88B36] text-[#B88B36]" />
                <span>SỔ XÁC NHẬN</span>
              </h3>
              <p className="text-[11px] italic text-[#6D5B4E]">
                “Sự hiện diện của bạn là món quà quý nhất! Xác nhận tham dự giúp hai gia đình chuẩn bị chu đáo đón tiếp quý khách.”
              </p>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#6D5B4E] block mb-1">
                Họ và tên khách mời *
              </label>
              <input
                type="text"
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                placeholder="Nhập họ tên của bạn..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D9C3] bg-[#FFFDF9] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#6D5B4E] block mb-1">
                Số điện thoại liên hệ
              </label>
              <input
                type="tel"
                value={rsvpPhone}
                onChange={(e) => setRsvpPhone(e.target.value)}
                placeholder="09xx..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D9C3] bg-[#FFFDF9] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D5B4E] block mb-1.5">
                Bạn là khách mời của ai?
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { key: "GROOM", label: "Nhà Trai" },
                  { key: "BRIDE", label: "Nhà Gái" },
                  { key: "BOTH", label: "Bạn Chung" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setRsvpSide(opt.key as "GROOM" | "BRIDE" | "BOTH")}
                    className={`py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      rsvpSide === opt.key
                        ? "bg-[#C89B3C] text-white border-[#C89B3C]"
                        : "bg-white text-[#5A4638] border-[#E5D9C3]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D5B4E] block mb-1.5">
                Khả năng tham dự *
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRsvpStatus("ATTENDING")}
                  className={`py-2.5 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    rsvpStatus === "ATTENDING"
                      ? "bg-[#C89B3C] text-white border-[#C89B3C]"
                      : "bg-white text-[#5A4638] border-[#E5D9C3]"
                  }`}
                >
                  ✓ Chắc chắn tham dự
                </button>
                <button
                  type="button"
                  onClick={() => setRsvpStatus("DECLINED")}
                  className={`py-2.5 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    rsvpStatus === "DECLINED"
                      ? "bg-[#5A1216] text-white border-[#5A1216]"
                      : "bg-white text-[#5A4638] border-[#E5D9C3]"
                  }`}
                >
                  ✕ Rất tiếc không thể đến
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#6D5B4E] block mb-1">
                Tham dự sự kiện
              </label>
              <select
                value={rsvpEvent}
                onChange={(e) => setRsvpEvent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D9C3] bg-[#FFFDF9] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
              >
                <option value="Cả Hai Buổi Tiệc">Cả Hai Buổi Tiệc</option>
                <option value="Tiệc Cưới Nhà Trai (Nhà hàng Rùa Vàng)">Tiệc Cưới Nhà Trai (Nhà hàng Rùa Vàng)</option>
                <option value="Tiệc Cưới Nhà Gái (Tư gia Thôn Đồng Phúc)">Tiệc Cưới Nhà Gái (Tư gia Thôn Đồng Phúc)</option>
              </select>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D5B4E] block mb-1.5">
                Số lượng người tham dự (kể cả bạn)
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRsvpCount(num)}
                    className={`py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      rsvpCount === num
                        ? "bg-[#B88B36] text-white border-[#B88B36]"
                        : "bg-white text-[#5A4638] border-[#E5D9C3]"
                    }`}
                  >
                    {num} người
                  </button>
                ))}
              </div>
            </div>

            {rsvpFeedback && (
              <div
                className={`text-xs rounded-xl px-3 py-2 flex items-center gap-1.5 ${
                  rsvpFeedback.type === "ok"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {rsvpFeedback.type === "ok" && <Check className="size-3.5 shrink-0" />}
                <span>{rsvpFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={rsvpSubmitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#B88B36] to-[#D4AF37] text-white text-xs font-bold tracking-wider uppercase shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {rsvpSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-3.5" />}
              <span>GỬI XÁC NHẬN THAM DỰ</span>
            </button>
          </form>
        </section>

        {/* ── 9. HỘP MỪNG CƯỚI & SỔ LƯU BÚT ── */}
        <section id="t13-gift" className="px-5 pb-6">
          <div className="bg-white rounded-3xl p-5 border border-[#EDE3D2] shadow-sm text-center space-y-3">
            <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#9E7628] uppercase flex items-center justify-center gap-1.5">
              <Gift className="size-4 text-[#B88B36]" />
              <span>HỘP MỪNG CƯỚI</span>
            </h3>
            <button
              type="button"
              onClick={onOpenGift}
              aria-label="Mở hộp mừng cưới VietQR"
              className="mx-auto size-28 rounded-3xl bg-gradient-to-br from-[#E5C158] to-[#B88B36] border-2 border-[#9E7628] shadow-lg flex items-center justify-center text-[#5A3E0A] hover:scale-105 active:scale-95 transition cursor-pointer"
            >
              <Gift className="size-12 stroke-[1.75]" />
            </button>
            <p className="text-[11px] text-[#8B735B]">Bấm vào hộp quà để xem thông tin mừng cưới</p>
          </div>
        </section>

        <section id="t13-wishes" className="px-5 pb-6">
          <form onSubmit={handleWishSubmit} className="bg-white rounded-3xl p-5 border border-[#EDE3D2] shadow-sm space-y-3">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#9E7628] uppercase flex items-center justify-center gap-1.5">
                <MessageSquareHeart className="size-4 text-[#B88B36]" />
                <span>SỔ LƯU BÚT</span>
              </h3>
              <p className="text-[11px] italic text-[#6D5B4E]">
                “Hãy để lại những lời yêu thương! Từng dòng chữ bạn gửi hôm nay là kỷ niệm quý giá theo chúng tôi suốt cuộc đời.”
              </p>
            </div>

            <input
              type="text"
              value={wishName}
              onChange={(e) => setWishName(e.target.value)}
              placeholder="Tên của bạn *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D9C3] bg-[#FFFDF9] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
            />
            <input
              type="text"
              value={wishRelation}
              onChange={(e) => setWishRelation(e.target.value)}
              placeholder="Mối quan hệ (VD: Bạn đại học, Đồng nghiệp...)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D9C3] bg-[#FFFDF9] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
            />

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D5B4E] block mb-1.5">
                Chọn biểu tượng cảm xúc
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {WISH_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setWishEmoji(em)}
                    className={`size-9 rounded-xl border text-base flex items-center justify-center transition cursor-pointer ${
                      wishEmoji === em
                        ? "bg-[#C89B3C] border-[#B88B36] shadow-xs scale-105"
                        : "bg-white border-[#E5D9C3]"
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={wishContent}
              onChange={(e) => setWishContent(e.target.value)}
              placeholder="Nội dung lời chúc *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5D9C3] bg-[#FFFDF9] text-xs focus:outline-none focus:ring-2 focus:ring-[#C89B3C]"
            />

            {wishFeedback && (
              <div
                className={`text-xs rounded-xl px-3 py-2 ${
                  wishFeedback.type === "ok"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {wishFeedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={wishSubmitting}
              className="w-full py-2.5 rounded-xl bg-[#5A1216] hover:bg-[#73181D] text-white text-xs font-bold tracking-wider uppercase shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {wishSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-3.5" />}
              <span>Gửi Lời Chúc</span>
            </button>

            <div className="pt-2 space-y-2 max-h-56 overflow-y-auto">
              {wishesList.map((w, idx) => (
                <div key={w.id || idx} className="p-3 rounded-2xl bg-[#FAF6F0] border border-[#EDE3D2] text-left space-y-0.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#5A1216]">
                    <span>{w.senderName}</span>
                    <span>{w.emoji || "❤️"}</span>
                  </div>
                  <p className="text-[11px] text-[#5A4638] leading-relaxed">{w.content}</p>
                </div>
              ))}
            </div>
          </form>
        </section>

        <footer className="px-5 pb-6 text-center text-[11px] text-[#8B735B]">
          Trân trọng cảm ơn sự hiện diện của quý khách · {groomShort} &amp; {brideShort}
        </footer>
      </div>
    </div>
  );
};
