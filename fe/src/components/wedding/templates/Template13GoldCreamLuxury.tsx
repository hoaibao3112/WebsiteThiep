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
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from "framer-motion";
import { CardDetail, WeddingDataPayload } from "@/types/card.types";
import { ApiClient } from "@/lib/api";
import { AnimatedText } from "@/components/wedding/common/AnimatedText";

interface Template13GoldCreamLuxuryProps {
  card: CardDetail;
  data: WeddingDataPayload;
  primaryColor?: string;
  guestName?: string;
  guestCode?: string;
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

const DEMO_WISHES: Array<{ id?: string; senderName: string; content: string; emoji?: string }> = [
  { id: "w-demo-1", senderName: "Gia đình Bác Hải", content: "Chúc hai cháu trăm năm hạnh phúc, sớm sinh quý tử!", emoji: "🥂" },
  { id: "w-demo-2", senderName: "Hội bạn thân Bắc Ninh", content: "Chúc mừng Nguyễn Thái & Vũ Lành viên mãn trọn đời!", emoji: "💍" },
];

const WISH_EMOJIS = ["💍", "🥂", "❤️", "✨", "🕊️", "💐", "🎉"];

const HERO_ARCH_MAX_SLIDES = 14;
const GALLERY_BATCH_SIZE = 16;
const MOBILE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SECTION_VIEWPORT = { once: true, amount: 0.08 as const };
const preloadedUrlSet = new Set<string>();

function optimizeGalleryThumb(url: string, width = 800): string {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
  if (url.includes("/image/upload/f_auto") || url.includes("/image/upload/w_")) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto:good,w_${width},c_limit/`);
}

function preloadImageUrls(urls: Array<string | undefined>, width = 800): void {
  if (typeof window === "undefined" || typeof window.Image === "undefined") return;
  for (const rawUrl of urls) {
    if (!rawUrl) continue;
    const optimized = optimizeGalleryThumb(rawUrl, width);
    if (preloadedUrlSet.has(optimized)) continue;
    preloadedUrlSet.add(optimized);
    const img = new window.Image();
    img.decoding = "async";
    img.src = optimized;
    if (typeof img.decode === "function") {
      void img.decode().catch(() => {});
    }
  }
}

export const CALENDAR_DAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

/**
 * Sinh ma trận lịch theo tuần bắt đầu từ Thứ Hai (getDay() trả 0 cho Chủ nhật nên +6 % 7).
 * Mỗi hàng luôn đủ 7 ô, ô trống cuối tháng được điền null.
 */
export function buildCalendarGrid(year: number, month: number): Array<Array<number | null>> {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: Array<number | null> = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const weeks: Array<Array<number | null>> = [];
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7);
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  return weeks;
}

/**
 * Hook điều khiển trình chiếu ảnh dùng chung (tự chuyển, vuốt cảm ứng, preload ảnh kế tiếp).
 */
function usePhotoSlider(photos: string[], intervalMs = 4200, preloadWidth = 800) {
  const total = photos.length;
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = React.useRef<number | null>(null);

  const safeIndex = total > 0 ? index % total : 0;

  // Tải trước & giải mã sẵn 2 ảnh kế tiếp và 1 ảnh trước đó để lướt không bị giật/chớp
  useEffect(() => {
    if (total <= 1) return;
    preloadImageUrls(
      [
        photos[safeIndex],
        photos[(safeIndex + 1) % total],
        photos[(safeIndex + 2) % total],
        photos[(safeIndex - 1 + total) % total],
      ],
      preloadWidth
    );
  }, [photos, total, safeIndex, preloadWidth]);

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setDirection(1);
      setIndex((prev) => (prev + 1) % total);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [total, isPaused, intervalMs]);

  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (total <= 1) return;
    setDirection(-1);
    setIndex((prev) => (prev - 1 + total) % total);
  };

  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (total <= 1) return;
    setDirection(1);
    setIndex((prev) => (prev + 1) % total);
  };

  const goTo = (targetIdx: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (total <= 1) return;
    setDirection(targetIdx >= safeIndex ? 1 : -1);
    setIndex(targetIdx);
  };

  const interactionHandlers = {
    onMouseEnter: () => setIsPaused(true),
    onMouseLeave: () => setIsPaused(false),
    onTouchStart: (e: React.TouchEvent) => {
      setIsPaused(true);
      touchStartXRef.current = e.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      setIsPaused(false);
      const startX = touchStartXRef.current;
      const endX = e.changedTouches[0]?.clientX ?? null;
      touchStartXRef.current = null;
      if (startX !== null && endX !== null) {
        const diff = endX - startX;
        if (Math.abs(diff) > 36) {
          if (diff < 0) goNext();
          else goPrev();
        }
      }
    },
  };

  return { safeIndex, direction, goPrev, goNext, goTo, interactionHandlers };
}

interface HeroArchCarouselProps {
  photos: string[];
  alt: string;
  onSelectPhoto: (url: string) => void;
}

const HeroArchCarousel: React.FC<HeroArchCarouselProps> = ({
  photos,
  alt,
  onSelectPhoto,
}) => {
  const total = photos.length;
  const { safeIndex, direction, goTo, interactionHandlers } = usePhotoSlider(photos, 4500, 900);
  const rawCurrentUrl = photos[safeIndex] || "";
  const currentUrl = optimizeGalleryThumb(rawCurrentUrl, 900);

  if (total === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={SECTION_VIEWPORT}
      transition={{ duration: 0.45, ease: MOBILE_EASE }}
      className="px-5 pb-6 text-center"
    >
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={SECTION_VIEWPORT}
        transition={{ duration: 0.4, ease: MOBILE_EASE }}
        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-[#F2DCE3] text-[11px] font-bold tracking-widest text-[#B67283] shadow-xs -mb-3 relative z-10"
      >
        <motion.span
          animate={{ opacity: [0.6, 1, 0.6], scale: [0.95, 1.08, 0.95] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          className="inline-flex"
        >
          <Sparkles className="size-3.5 text-[#DC9FAE]" />
        </motion.span>
        <span>HẠNH PHÚC TRĂM NĂM</span>
        <motion.span
          animate={{ opacity: [0.6, 1, 0.6], scale: [0.95, 1.08, 0.95] }}
          transition={{ duration: 2.8, delay: 1.4, repeat: Infinity, ease: "easeInOut" }}
          className="inline-flex"
        >
          <Sparkles className="size-3.5 text-[#DC9FAE]" />
        </motion.span>
      </motion.div>

      <div className="relative isolate bg-white rounded-[28px] p-3 pb-3.5 border border-[#F4E4E9] shadow-[0_14px_34px_rgba(168,98,116,0.12)]">
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.35, 0.8, 0.35], scale: [0.98, 1.02, 0.98] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -inset-2 -z-10 rounded-[38px] bg-[radial-gradient(ellipse_at_center,rgba(220,159,174,0.45),transparent_70%)] blur-xl"
        />
        <motion.div
          whileTap={{ scale: 0.99 }}
          data-editable-field="cover-photo"
          data-editable-type="image"
          onClick={() => rawCurrentUrl && onSelectPhoto(rawCurrentUrl)}
          {...interactionHandlers}
          className="relative rounded-t-[180px] rounded-b-2xl overflow-hidden bg-[#FBF4F6] aspect-[3/4] cursor-pointer group select-none touch-pan-y will-change-transform"
        >
          <AnimatePresence initial={false} custom={direction} mode="sync">
            <motion.img
              key={`${rawCurrentUrl}-${safeIndex}`}
              src={currentUrl}
              alt={alt}
              loading="eager"
              decoding="async"
              fetchPriority={safeIndex === 0 ? "high" : "auto"}
              custom={direction}
              initial={{ opacity: 0, x: direction * 20, scale: 1 }}
              animate={{ opacity: 1, x: 0, scale: 1.05 }}
              exit={{ opacity: 0, x: direction * -20 }}
              transition={{
                opacity: { duration: 0.36, ease: MOBILE_EASE },
                x: { duration: 0.36, ease: MOBILE_EASE },
                scale: { duration: 5.2, ease: "linear" },
              }}
              className="absolute inset-0 w-full h-full object-cover object-top will-change-transform"
            />
          </AnimatePresence>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          <div className="pointer-events-none absolute inset-x-3 bottom-4 text-center space-y-1">
            <p className="font-script text-[26px] leading-none text-[#FCE7B2] drop-shadow-md">
              <AnimatedText text="Forever Begins Today" delay={0.4} />
            </p>
            <p className="text-[9.5px] font-semibold tracking-[0.18em] text-white/95 uppercase drop-shadow-xs">
              HAI TRÁI TIM - MỘT HÀNH TRÌNH HẠNH PHÚC
            </p>
          </div>
        </motion.div>

        {/* Hàng dấu chấm tròn chuyển ảnh bên dưới khung vòm */}
        {total > 1 && (
          <div
            role="tablist"
            aria-label="Chọn ảnh nổi bật"
            className="pt-3 pb-0.5 px-2 flex items-center justify-center gap-1.5 flex-wrap"
          >
            {photos.map((_, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Chọn ảnh bìa ${idx + 1}`}
                  onClick={(e) => goTo(idx, e)}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer touch-manipulation ${
                    isActive
                      ? "w-6 bg-[#B67283] shadow-2xs"
                      : "w-1.5 bg-[#E9D2DA] hover:bg-[#D494A3]"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </motion.section>
  );
};

interface PortraitCarouselProps {
  photos: string[];
  alt: string;
  editableField: string;
  onSelectPhoto: (url: string) => void;
}

const PortraitCarousel: React.FC<PortraitCarouselProps> = ({
  photos,
  alt,
  editableField,
  onSelectPhoto,
}) => {
  const total = photos.length;
  const { safeIndex, direction, goPrev, goNext, goTo, interactionHandlers } = usePhotoSlider(photos, 4200, 720);
  const rawCurrentUrl = photos[safeIndex] || "";
  const currentUrl = optimizeGalleryThumb(rawCurrentUrl, 720);

  if (total === 0) return null;

  return (
    <motion.div
      data-editable-field={editableField}
      data-editable-type="image"
      onClick={() => rawCurrentUrl && onSelectPhoto(rawCurrentUrl)}
      {...interactionHandlers}
      initial={{ clipPath: "inset(10% 6% 10% 6% round 16px)", opacity: 0.4 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0% round 16px)", opacity: 1 }}
      viewport={SECTION_VIEWPORT}
      transition={{ duration: 1.1, ease: MOBILE_EASE }}
      className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden bg-[#FBF4F6] ring-1 ring-[#F2DCE3] cursor-pointer group select-none touch-pan-y will-change-transform"
    >
      <AnimatePresence initial={false} custom={direction} mode="sync">
        <motion.img
          key={`${rawCurrentUrl}-${safeIndex}`}
          src={currentUrl}
          alt={alt}
          loading="eager"
          decoding="async"
          custom={direction}
          initial={{ opacity: 0, x: direction * 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -20 }}
          transition={{ duration: 0.36, ease: MOBILE_EASE }}
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
      </AnimatePresence>

      {/* Viền ánh sáng nhẹ phía dưới để nổi nút điều hướng */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 via-black/10 to-transparent" />

      {total > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Ảnh trước"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 size-8 rounded-full bg-white/90 hover:bg-white text-[#A86274] shadow-md flex items-center justify-center transition-opacity opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
          >
            <ChevronLeft className="size-4" />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Ảnh tiếp theo"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 size-8 rounded-full bg-white/90 hover:bg-white text-[#A86274] shadow-md flex items-center justify-center transition-opacity opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
          >
            <ChevronRight className="size-4" />
          </button>

          {/* Chấm chỉ báo & số thứ tự ảnh */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-2.5 inset-x-3 flex items-center justify-between"
          >
            <span className="px-2 py-0.5 rounded-full bg-black/50 text-[10px] font-semibold text-white">
              {safeIndex + 1}/{total}
            </span>
            <div className="flex items-center gap-1.5">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Xem ảnh ${idx + 1}`}
                  onClick={(e) => goTo(idx, e)}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer touch-manipulation ${
                    idx === safeIndex
                      ? "w-5 bg-white shadow-sm"
                      : "w-1.5 bg-white/55 hover:bg-white/85"
                  }`}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
};

interface GalleryPhotoTileProps {
  url: string;
  caption?: string;
  index: number;
  onSelect: (url: string) => void;
}

const GalleryPhotoTile = React.memo<GalleryPhotoTileProps>(({ url, caption, index, onSelect }) => {
  const [loaded, setLoaded] = useState(false);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [url]);

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(url)}
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.38, delay: Math.min((index % 6) * 0.04, 0.2), ease: MOBILE_EASE }}
      whileTap={{ scale: 0.96 }}
      style={{ contentVisibility: "auto", containIntrinsicSize: "180px 240px" }}
      className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#FBF4F6] border border-[#F4E4E9] shadow-xs cursor-pointer group touch-manipulation will-change-transform"
    >
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#FBF4F6] via-[#F7EAEE] to-[#FBF4F6] animate-pulse"
        />
      )}
      <img
        ref={imgRef}
        src={optimizeGalleryThumb(url, 560)}
        alt={caption || `Ảnh cưới ${index + 1}`}
        onLoad={() => setLoaded(true)}
        className={`w-full h-full object-cover object-top group-hover:scale-105 transition-[transform,opacity] duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
        loading={index < 4 ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={index < 2 ? "high" : "low"}
      />
    </motion.button>
  );
});
GalleryPhotoTile.displayName = "GalleryPhotoTile";

export const Template13GoldCreamLuxury: React.FC<Template13GoldCreamLuxuryProps> = ({
  card,
  data,
  guestName,
  guestCode,
  onOpenRsvp,
  onOpenGift,
  onSelectPhoto,
  isPreview = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  // Thanh tiến độ cuộn mượt trên mobile
  const { scrollYProgress } = useScroll();
  const scrollProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  // Ẩn thông báo Cookie ngay khi Mẫu 13 hiển thị (kể cả chế độ xem trước modal)
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("cardvite:hide-cookie-consent"));
    return () => {
      window.dispatchEvent(new CustomEvent("cardvite:hide-cookie-consent"));
    };
  }, []);

  // Inline RSVP state (khớp chính xác enum Backend RsvpSubmitSchema)
  const [rsvpName, setRsvpName] = useState(guestName || "");

  useEffect(() => {
    if (guestName) {
      setRsvpName((prev) => prev || guestName);
    }
  }, [guestName]);
  const [rsvpPhone, setRsvpPhone] = useState("");
  const [rsvpSide, setRsvpSide] = useState<"GROOM_SIDE" | "BRIDE_SIDE" | "MUTUAL">("MUTUAL");
  const [rsvpStatus, setRsvpStatus] = useState<"ATTENDING" | "DECLINED">("ATTENDING");
  const [rsvpEvent, setRsvpEvent] = useState("Cả Hai Buổi Tiệc");
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Tải danh sách lời chúc thật từ DB khi mở thiệp đã xuất bản
  useEffect(() => {
    if (isPreview || !card.id || card.id.startsWith("demo-")) return;
    let active = true;
    ApiClient.request<Array<{ id?: string; senderName: string; content: string; emoji?: string }>>(
      `/wishes/${encodeURIComponent(card.id)}`
    )
      .then((res) => {
        if (active && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setWishesList(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [card.id, isPreview]);

  // Inline Guestbook / Wish state
  const [wishName, setWishName] = useState("");
  const [wishRelation, setWishRelation] = useState("");
  const [wishEmoji, setWishEmoji] = useState("❤️");
  const [wishContent, setWishContent] = useState("");
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishFeedback, setWishFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [wishesList, setWishesList] = useState<Array<{ id?: string; senderName: string; content: string; emoji?: string }>>(() =>
    isPreview || card.id?.startsWith("demo-") ? DEMO_WISHES : []
  );

  const groomFull = data.groom?.fullName || "Chú rể";
  const groomShort = data.groom?.shortName || "Chú rể";
  const brideFull = data.bride?.fullName || "Cô dâu";
  const brideShort = data.bride?.shortName || "Cô dâu";

  const groomFather = data.groom?.parents?.fatherName || "Đang cập nhật";
  const groomMother = data.groom?.parents?.motherName || "Đang cập nhật";
  const groomAddress = data.groom?.parents?.address || data.groom?.address || "Đang cập nhật";

  const brideFather = data.bride?.parents?.fatherName || "Đang cập nhật";
  const brideMother = data.bride?.parents?.motherName || "Đang cập nhật";
  const brideAddress = data.bride?.parents?.address || data.bride?.address || "Đang cập nhật";

  const announcementLabel =
    data.ceremonyAnnouncementType === "VU_QUY"
      ? "TRÂN TRỌNG BÁO TIN LỄ VU QUY"
      : data.ceremonyAnnouncementType === "TAN_HON"
      ? "TRÂN TRỌNG BÁO TIN LỄ TÂN HÔN"
      : "TRÂN TRỌNG BÁO TIN LỄ THÀNH HÔN";

  const events = Array.isArray(card.events) && card.events.length > 0 ? card.events : data.events || [];
  const mainEvent = events[0];
  const parsedDate = mainEvent?.eventDate ? new Date(mainEvent.eventDate) : null;
  const hasEventDate = parsedDate !== null && !isNaN(parsedDate.getTime());
  const targetTimestamp = hasEventDate && parsedDate ? parsedDate.getTime() : 0;
  const targetDate = useMemo(
    () => (hasEventDate ? new Date(targetTimestamp) : new Date()),
    [hasEventDate, targetTimestamp]
  );

  // Countdown state
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    if (!hasEventDate) return;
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
  }, [hasEventDate, targetTimestamp]);

  // Calendar grid for target month
  const calYear = targetDate.getFullYear();
  const calMonth = targetDate.getMonth();
  const calCells = useMemo(() => buildCalendarGrid(calYear, calMonth).flat(), [calYear, calMonth]);
  const highlightedDays = useMemo(() => {
    const set = new Set<number>();
    events.forEach((ev) => {
      if (!ev.eventDate) return;
      const d = new Date(ev.eventDate);
      if (!isNaN(d.getTime()) && d.getMonth() === calMonth && d.getFullYear() === calYear) {
        set.add(d.getDate());
      }
    });
    return set;
  }, [events, calMonth, calYear]);

  // Ảnh mẫu chỉ dùng cho thiệp demo / chế độ xem trước, không bao giờ trộn vào thiệp thật
  const usePlaceholders = isPreview || Boolean(card.id?.startsWith("demo-"));

  const coverPhoto =
    data.coverPhotoUrl ||
    card.photos?.find((p) => p.isCover)?.url ||
    card.photos?.[0]?.url ||
    (usePlaceholders ? "/images/demo/templates/t13-gold-cream/photo-25.webp" : "");

  const brideAvatar =
    data.bride?.avatarUrl ||
    (usePlaceholders ? "/images/demo/templates/t13-gold-cream/photo-20.webp" : card.photos?.[0]?.url || "");
  const groomAvatar =
    data.groom?.avatarUrl ||
    (usePlaceholders ? "/images/demo/templates/t13-gold-cream/photo-18.webp" : card.photos?.[0]?.url || "");

  const allPhotos = useMemo(() => {
    const list = card.photos && card.photos.length > 0 ? card.photos : [];
    if (list.length > 0) return list;
    if (!usePlaceholders) return [];
    return [
      { id: "p61", url: "/images/demo/templates/t13-gold-cream/photo-61.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p62", url: "/images/demo/templates/t13-gold-cream/photo-62.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p63", url: "/images/demo/templates/t13-gold-cream/photo-63.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p64", url: "/images/demo/templates/t13-gold-cream/photo-64.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p65", url: "/images/demo/templates/t13-gold-cream/photo-65.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p66", url: "/images/demo/templates/t13-gold-cream/photo-66.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p67", url: "/images/demo/templates/t13-gold-cream/photo-67.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p68", url: "/images/demo/templates/t13-gold-cream/photo-68.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p69", url: "/images/demo/templates/t13-gold-cream/photo-69.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p70", url: "/images/demo/templates/t13-gold-cream/photo-70.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p71", url: "/images/demo/templates/t13-gold-cream/photo-71.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p72", url: "/images/demo/templates/t13-gold-cream/photo-72.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p73", url: "/images/demo/templates/t13-gold-cream/photo-73.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p74", url: "/images/demo/templates/t13-gold-cream/photo-74.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p75", url: "/images/demo/templates/t13-gold-cream/photo-75.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p76", url: "/images/demo/templates/t13-gold-cream/photo-76.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p77", url: "/images/demo/templates/t13-gold-cream/photo-77.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p78", url: "/images/demo/templates/t13-gold-cream/photo-78.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p79", url: "/images/demo/templates/t13-gold-cream/photo-79.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p80", url: "/images/demo/templates/t13-gold-cream/photo-80.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "p81", url: "/images/demo/templates/t13-gold-cream/photo-81.webp", caption: "Khoảnh khắc ngày cưới", category: "STUDIO" as const },
      { id: "d1", url: "/images/demo/templates/t13-gold-cream/photo-25.webp", caption: "Nguyễn Thái & Vũ Lành — Khoảnh khắc ngọt ngào", category: "STUDIO" as const },
      { id: "d2", url: "/images/demo/templates/t13-gold-cream/photo-24.webp", caption: "Nụ cười hạnh phúc", category: "STUDIO" as const },
      { id: "d3", url: "/images/demo/templates/t13-gold-cream/photo-20.webp", caption: "Cô dâu Vũ Lành", category: "STUDIO" as const },
      { id: "d4", url: "/images/demo/templates/t13-gold-cream/photo-18.webp", caption: "Chú rể & Cô dâu", category: "OUTDOOR" as const },
      { id: "d5", url: "/images/demo/templates/t13-gold-cream/photo-17.webp", caption: "Tay trong tay", category: "OUTDOOR" as const },
      { id: "d6", url: "/images/demo/templates/t13-gold-cream/photo-27.webp", caption: "Nét dịu dàng ngày cưới", category: "OUTDOOR" as const },
    ];
  }, [card.photos, usePlaceholders]);

  const bridePortraitPhotos = useMemo(() => {
    const evenUrls = allPhotos.filter((_, idx) => idx % 2 === 0).map((p) => p.url);
    const extras = [
      ...(usePlaceholders
        ? [
            "/images/demo/templates/t13-gold-cream/photo-24.webp",
            "/images/demo/templates/t13-gold-cream/photo-15.webp",
            "/images/demo/templates/t13-gold-cream/photo-25.webp",
          ]
        : []),
      ...evenUrls,
    ].filter((u) => u && u !== groomAvatar);
    return Array.from(new Set([brideAvatar, ...extras].filter(Boolean))).slice(0, 5);
  }, [brideAvatar, groomAvatar, allPhotos, usePlaceholders]);

  const groomPortraitPhotos = useMemo(() => {
    const brideSet = new Set(bridePortraitPhotos);
    const oddUrls = allPhotos.filter((_, idx) => idx % 2 === 1).map((p) => p.url);
    const extras = [
      ...(usePlaceholders
        ? [
            "/images/demo/templates/t13-gold-cream/photo-17.webp",
            "/images/demo/templates/t13-gold-cream/photo-16.webp",
            "/images/demo/templates/t13-gold-cream/photo-14.webp",
          ]
        : []),
      ...oddUrls,
    ].filter((u) => u && u !== brideAvatar && !brideSet.has(u));
    return Array.from(new Set([groomAvatar, ...extras].filter(Boolean))).slice(0, 5);
  }, [groomAvatar, brideAvatar, bridePortraitPhotos, allPhotos, usePlaceholders]);

  const heroArchPhotos = useMemo(() => {
    const pool = [
      coverPhoto,
      ...allPhotos.map((p) => p.url),
      ...(usePlaceholders
        ? [
            "/images/demo/templates/t13-gold-cream/photo-24.webp",
            "/images/demo/templates/t13-gold-cream/photo-20.webp",
            "/images/demo/templates/t13-gold-cream/photo-18.webp",
            "/images/demo/templates/t13-gold-cream/photo-17.webp",
            "/images/demo/templates/t13-gold-cream/photo-15.webp",
            "/images/demo/templates/t13-gold-cream/photo-27.webp",
          ]
        : []),
    ];
    return Array.from(new Set(pool.filter(Boolean))).slice(0, HERO_ARCH_MAX_SLIDES);
  }, [coverPhoto, allPhotos, usePlaceholders]);

  // Chia đôi tập ảnh: phần 1 (#t13-gallery) và phần 2 (#t13-album) không trùng nhau
  const gallerySplitCount = useMemo(() => {
    if (allPhotos.length <= 1) return allPhotos.length;
    return Math.min(GALLERY_BATCH_SIZE, Math.ceil(allPhotos.length / 2));
  }, [allPhotos.length]);

  const galleryPhotos = useMemo(
    () => allPhotos.slice(0, gallerySplitCount),
    [allPhotos, gallerySplitCount]
  );

  const albumPhotos = useMemo(
    () => allPhotos.slice(gallerySplitCount),
    [allPhotos, gallerySplitCount]
  );

  // Ưu tiên tải trước ảnh bìa + slide kế tiếp; trì hoãn preload ảnh phía dưới để không tranh băng thông lúc mới mở trang
  useEffect(() => {
    preloadImageUrls([coverPhoto, heroArchPhotos[1]], 900);
    const timer = window.setTimeout(() => {
      preloadImageUrls(heroArchPhotos.slice(2, 4), 900);
      preloadImageUrls([brideAvatar, groomAvatar], 720);
      preloadImageUrls(galleryPhotos.slice(0, 4).map((p) => p.url), 560);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [coverPhoto, heroArchPhotos, brideAvatar, groomAvatar, galleryPhotos]);

  const initialOf = (name: string, fallback: string) =>
    (name.trim().split(/\s+/).pop()?.[0] || fallback).toLocaleUpperCase("vi");
  const monogram = `${initialOf(groomShort, "C")} & ${initialOf(brideShort, "D")}`;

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
    const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const resolvedGuestCode = guestCode || searchParams?.get("g") || undefined;
    const resolvedGuestToken = searchParams?.get("token") || searchParams?.get("t") || undefined;

    const res = await ApiClient.request("/rsvp", {
      method: "POST",
      body: JSON.stringify({
        cardId: card.id,
        ...(resolvedGuestCode ? { guestCode: resolvedGuestCode } : {}),
        ...(resolvedGuestToken ? { guestToken: resolvedGuestToken } : {}),
        fullName: rsvpName.trim(),
        phone: rsvpPhone.replace(/[\s.-]/g, "") || undefined,
        side: rsvpSide,
        status: rsvpStatus,
        guestCount: rsvpStatus === "DECLINED" ? 0 : rsvpCount,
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
      setWishesList((prev) => [
        {
          id: `new-${Date.now()}`,
          senderName: wishName.trim(),
          content: wishRelation.trim() ? `[${wishRelation.trim()}] ${wishContent.trim()}` : wishContent.trim(),
          emoji: wishEmoji,
        },
        ...prev,
      ]);
      setWishContent("");
      setWishFeedback({ type: "ok", text: "Cảm ơn lời chúc phúc ngọt ngào của bạn!" });
    } else {
      setWishFeedback({ type: "err", text: res.error || "Không thể gửi lời chúc, vui lòng thử lại." });
    }
  };

  const timelineItems =
    data.timelineEvents && data.timelineEvents.length > 0
      ? data.timelineEvents.map((t) => ({ time: t.time, date: "", title: t.title, desc: "" }))
      : [];

  const bridePartyEvent = events.find((ev) => ev.eventName?.toLowerCase().includes("nhà gái") || ev.eventName?.toLowerCase().includes("vu quy"));
  const groomPartyEvent =
    events.find((ev) => {
      const name = ev.eventName?.toLowerCase() ?? "";
      return name.includes("nhà trai") || name.includes("thành hôn") || name.includes("tân hôn");
    }) ?? events.find((ev) => ev !== bridePartyEvent);

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-template-slug="wedding-gold-cream-luxury"
        data-hide-cookie-consent="true"
        className="min-h-screen bg-white text-[#4A3339] font-sans pb-24 overflow-x-hidden scroll-smooth"
      >
        <div className="max-w-[440px] mx-auto bg-white shadow-xl relative">
          {/* ── 1. STICKY TOP HEADER + SCROLL PROGRESS BAR ── */}
          <header className="sticky top-0 z-30 bg-white/96 border-b border-[#EFE0E5] px-4 py-2.5 flex items-center justify-between">
            <motion.button
              type="button"
              aria-label="Lên đầu trang"
              whileTap={{ scale: 0.92 }}
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="size-9 rounded-full border-2 border-[#D494A3] bg-white flex items-center justify-center text-[11px] font-serif font-bold text-[#A36172] shadow-2xs cursor-pointer touch-manipulation"
            >
              {monogram}
            </motion.button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (isPreview ? onOpenRsvp() : scrollToSection("t13-rsvp"))}
                className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#D494A3] to-[#E5B0BD] text-white text-[11px] font-bold tracking-wide shadow-sm flex items-center gap-1.5 cursor-pointer hover:opacity-95 active:scale-95 transition-transform touch-manipulation"
              >
                <Heart className="size-3 fill-white" />
                <span>XÁC NHẬN THAM DỰ</span>
              </button>
              <button
                type="button"
                aria-label="Mở menu điều hướng"
                onClick={() => setMenuOpen((v) => !v)}
                className="p-1.5 rounded-lg text-[#664B52] hover:bg-[#F9EBEF] active:scale-95 transition cursor-pointer touch-manipulation"
              >
                {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
              </button>
            </div>
            <motion.div
              aria-hidden="true"
              style={{ scaleX: scrollProgress }}
              className="absolute left-0 right-0 bottom-0 h-[2.5px] origin-left bg-gradient-to-r from-[#D494A3] via-[#E5B0BD] to-[#A86274] pointer-events-none will-change-transform"
            />
          </header>

          <AnimatePresence>
            {menuOpen && (
              <motion.nav
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: MOBILE_EASE }}
                className="sticky top-[57px] z-20 bg-white/98 border-b border-[#EFE0E5] px-4 py-3 grid grid-cols-2 gap-2 text-xs font-semibold text-[#664B52] shadow-md"
              >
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
                    className="text-left px-3 py-2 rounded-xl hover:bg-[#FFF9FA] active:scale-[0.98] transition cursor-pointer touch-manipulation"
                  >
                    {item.label}
                  </button>
                ))}
              </motion.nav>
            )}
          </AnimatePresence>

          {/* ── 2. HERO SAVE THE DATE + LỊCH BERRY ── */}
          <section className="px-5 pt-7 pb-6 text-center space-y-4">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: MOBILE_EASE }}
              data-editable-field="hero-subtitle"
              data-editable-type="text"
              className="text-[11px] font-bold tracking-[0.22em] text-[#B67283] uppercase"
            >
              {data.heroSubtitle || announcementLabel}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: MOBILE_EASE }}
              className="text-3xl font-serif font-semibold tracking-[0.18em] text-[#D494A3]"
            >
              SAVE THE DATE
            </motion.h1>

            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.12, ease: MOBILE_EASE }}
              className="mx-auto w-20 h-px bg-gradient-to-r from-transparent via-[#DC9FAE] to-transparent origin-center"
            />

            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.14, ease: MOBILE_EASE }}
              className="flex items-center justify-center gap-2.5 text-3xl font-script text-[#4A3339]"
            >
              <AnimatedText text={groomShort} float wrapperProps={{ "data-editable-field": "groom-short", "data-editable-type": "text" }} />
              <motion.span
                animate={{ scale: [1, 1.12, 1] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                className="text-[#DC9FAE] text-xl inline-block"
              >
                💍
              </motion.span>
              <AnimatedText text={brideShort} float wrapperProps={{ "data-editable-field": "bride-short", "data-editable-type": "text" }} />
            </motion.div>

            {hasEventDate && (
            <>
            {/* Thẻ Lịch Hồng Berry Bo Tròn */}
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.94 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={SECTION_VIEWPORT}
              transition={{ duration: 0.7, delay: 0.1, ease: MOBILE_EASE }}
              className="relative mt-6 pt-4"
            >
              <motion.div
                animate={{
                  scale: [1, 1.1, 1],
                  boxShadow: [
                    "0 0 0 0 rgba(220,159,174,0.55)",
                    "0 0 0 12px rgba(220,159,174,0)",
                    "0 0 0 0 rgba(220,159,174,0)",
                  ],
                }}
                transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute left-1/2 -translate-x-1/2 top-0 z-10 size-10 rounded-full bg-white border-2 border-[#DC9FAE] shadow-md flex items-center justify-center"
              >
                <Heart className="size-4 fill-[#D494A3] text-[#D494A3]" />
              </motion.div>
              <div className="bg-[#A86274] text-[#FDF4F6] rounded-3xl px-5 pt-8 pb-5 shadow-xl border border-[#C68495]">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#F8E6EC] mb-1">
                  ĐÁM CƯỚI CỦA CHÚNG MÌNH DIỄN RA VÀO
                </p>
                <motion.h2
                  initial={{ opacity: 0, letterSpacing: "0.6em" }}
                  whileInView={{ opacity: 1, letterSpacing: "0.25em" }}
                  viewport={SECTION_VIEWPORT}
                  transition={{ duration: 1, delay: 0.25, ease: MOBILE_EASE }}
                  className="text-xl font-serif text-[#FFF5F8] mb-4"
                >
                  THÁNG {calMonth + 1}
                </motion.h2>

                <div className="grid grid-cols-7 gap-y-2 text-[11px] font-semibold">
                  {CALENDAR_DAY_HEADERS.map((d) => (
                    <div key={d} className="text-[#F6D5DF] pb-1">
                      {d}
                    </div>
                  ))}
                  {calCells.map((day, idx) => {
                    if (!day) return <div key={`empty-${idx}`} />;
                    const isHighlighted = highlightedDays.has(day);
                    return (
                      <motion.div
                        key={day}
                        initial={{ opacity: 0, scale: 0.4 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={SECTION_VIEWPORT}
                        transition={{ duration: 0.35, delay: 0.3 + Math.min(idx * 0.018, 0.6), ease: MOBILE_EASE }}
                        className="flex items-center justify-center h-7"
                      >
                        {isHighlighted ? (
                          <motion.span
                            animate={{
                              scale: [1, 1.12, 1],
                              boxShadow: [
                                "0 0 0 0 rgba(255,245,248,0.65)",
                                "0 0 0 8px rgba(255,245,248,0)",
                                "0 0 0 0 rgba(255,245,248,0)",
                              ],
                            }}
                            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                            className="size-6 rounded-full bg-[#DF6E88] text-white font-bold flex items-center justify-center shadow-md ring-2 ring-[#FFF5F8]/70"
                          >
                            {day}
                          </motion.span>
                        ) : (
                          <span className="text-[#FDF5F7]/90">{day}</span>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                {mainEvent?.lunarDate && (
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={SECTION_VIEWPORT}
                    transition={{ duration: 0.6, delay: 0.9, ease: MOBILE_EASE }}
                    className="mt-4 pt-3 border-t border-white/15 text-[11px] italic text-[#F8E6EC]"
                  >
                    Âm lịch: {mainEvent.lunarDate}
                  </motion.p>
                )}
              </div>
            </motion.div>

            {/* 4 Ô Đếm Ngược */}
            <div className="grid grid-cols-4 gap-2.5 pt-2" suppressHydrationWarning>
              {[
                { val: countdown.days, label: "NGÀY" },
                { val: countdown.hours, label: "GIỜ" },
                { val: countdown.minutes, label: "PHÚT" },
                { val: countdown.seconds, label: "GIÂY" },
              ].map((item, idx) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 18, scale: 0.95 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={SECTION_VIEWPORT}
                  transition={{ duration: 0.45, delay: idx * 0.07, ease: MOBILE_EASE }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.96 }}
                  className="bg-white rounded-2xl py-3 border border-[#EFE0E5] shadow-sm"
                >
                  <motion.div
                    key={item.val}
                    initial={{ opacity: 0, y: -10, rotateX: -70 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    transition={{ duration: 0.3, ease: MOBILE_EASE }}
                    style={{ transformPerspective: 400 }}
                    className="text-xl font-serif font-bold text-[#4A3339]"
                  >
                    {String(item.val).padStart(2, "0")}
                  </motion.div>
                  <div className="text-[9px] font-bold tracking-widest text-[#967880] mt-0.5">
                    {item.label}
                  </div>
                </motion.div>
              ))}
            </div>

            </>
            )}

            {/* Thẻ Trân Trọng Kính Mời (ngay dưới đồng hồ đếm ngược, trên khung ảnh Hạnh Phúc Trăm Năm) */}
            {guestName && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={SECTION_VIEWPORT}
                transition={{ duration: 0.45, ease: MOBILE_EASE }}
                className="mt-3 bg-white rounded-3xl px-5 py-4 border border-[#EFE0E5] shadow-sm text-center space-y-1.5"
              >
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#755860] uppercase">
                  TRÂN TRỌNG KÍNH MỜI
                </p>
                <motion.p
                  initial={{ opacity: 0, y: 10, letterSpacing: "0.45em" }}
                  whileInView={{ opacity: 1, y: 0, letterSpacing: "0.12em" }}
                  viewport={SECTION_VIEWPORT}
                  transition={{ duration: 1.1, delay: 0.2, ease: MOBILE_EASE }}
                  className="text-xl font-serif font-bold uppercase"
                >
                  <motion.span
                    animate={{ backgroundPosition: ["0% 50%", "200% 50%"] }}
                    transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
                    className="inline-block bg-[length:200%_auto] bg-gradient-to-r from-[#B67283] via-[#E7C58F] to-[#B67283] bg-clip-text text-transparent"
                  >
                    {guestName}
                  </motion.span>
                </motion.p>
                <p className="text-[11px] text-[#755860] leading-relaxed">
                  Sự hiện diện của quý khách là niềm vinh hạnh của gia đình. Xin trân trọng cảm ơn!
                </p>
              </motion.div>
            )}
          </section>

          {/* ── 3. HẠNH PHÚC TRĂM NĂM + KHUNG VÒM SLIDER & DẤU TRÒN ── */}
          <HeroArchCarousel
            photos={heroArchPhotos}
            alt={`${groomShort} & ${brideShort}`}
            onSelectPhoto={onSelectPhoto}
          />

          {/* ── 4. THẺ CÔ DÂU & CHÚ RỂ ── */}
          <section id="t13-couple" className="px-5 pb-6 space-y-4">
            {/* Cô Dâu */}
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SECTION_VIEWPORT}
              transition={{ duration: 0.55, ease: MOBILE_EASE }}
              className="bg-white rounded-3xl p-4 border border-[#F4E4E9] shadow-sm text-center space-y-3"
            >
              <PortraitCarousel
                photos={bridePortraitPhotos}
                alt={brideFull}
                editableField="bride-avatar"
                onSelectPhoto={onSelectPhoto}
              />
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#FBF0F3] text-[#B67283] text-[10px] font-bold tracking-widest uppercase">
                CÔ DÂU{data.bride?.birthOrder ? ` · ${data.bride.birthOrder}` : ""}
              </span>
              <h3 data-editable-field="bride-name" data-editable-type="text" className="text-3xl font-script text-[#D494A3]">
                <AnimatedText text={brideFull} mode="view" />
              </h3>
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={SECTION_VIEWPORT}
                transition={{ duration: 0.45, ease: MOBILE_EASE }}
                className="mx-auto w-14 h-px bg-gradient-to-r from-transparent via-[#E5B0BD] to-transparent origin-center"
              />
              <p className="text-xs italic text-[#755860] leading-relaxed px-2">
                “{data.bride?.story || "Từ khoảnh khắc đầu tiên anh trao ánh mắt ấy, em biết trái tim mình đã tìm được bến đỗ bình yên."}”
              </p>
            </motion.div>

            {/* Chú Rể */}
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SECTION_VIEWPORT}
              transition={{ duration: 0.55, ease: MOBILE_EASE }}
              className="bg-white rounded-3xl p-4 border border-[#F4E4E9] shadow-sm text-center space-y-3"
            >
              <PortraitCarousel
                photos={groomPortraitPhotos}
                alt={groomFull}
                editableField="groom-avatar"
                onSelectPhoto={onSelectPhoto}
              />
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#FBF0F3] text-[#B67283] text-[10px] font-bold tracking-widest uppercase">
                CHÚ RỂ{data.groom?.birthOrder ? ` · ${data.groom.birthOrder}` : ""}
              </span>
              <h3 data-editable-field="groom-name" data-editable-type="text" className="text-3xl font-script text-[#D494A3]">
                <AnimatedText text={groomFull} mode="view" />
              </h3>
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={SECTION_VIEWPORT}
                transition={{ duration: 0.45, ease: MOBILE_EASE }}
                className="mx-auto w-14 h-px bg-gradient-to-r from-transparent via-[#E5B0BD] to-transparent origin-center"
              />
              <p className="text-xs italic text-[#755860] leading-relaxed px-2">
                “{data.groom?.story || "Cảm ơn em đã đồng hành và nắm tay anh bước vào hành trình hạnh phúc trọn đời."}”
              </p>
            </motion.div>
          </section>

          {/* ── 5. TIỆC CƯỚI NHÀ GÁI & NHÀ TRAI ── */}
          <section id="t13-events" className="px-5 pb-6 space-y-4">
            {/* Nhà Gái */}
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SECTION_VIEWPORT}
              transition={{ duration: 0.55, ease: MOBILE_EASE }}
              whileHover={{ y: -4, boxShadow: "0 14px 30px -12px rgba(212,148,163,0.45)" }}
              className="bg-white rounded-3xl p-5 border border-[#F4E4E9] shadow-sm text-center space-y-3"
            >
              <h3 className="text-sm font-serif font-bold tracking-[0.15em] text-[#D494A3] uppercase">
                TIỆC CƯỚI NHÀ GÁI
              </h3>
              <div className="flex items-center justify-center gap-2 flex-wrap text-[11px] font-semibold text-[#755860]">
                <motion.span
                  initial={{ opacity: 0, scale: 0.7 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={SECTION_VIEWPORT}
                  transition={{ duration: 0.4, delay: 0.2, ease: MOBILE_EASE }}
                  className="px-3 py-1 rounded-full bg-[#FDF4F6] border border-[#EFE0E5] inline-flex items-center gap-1"
                >
                  <Calendar className="size-3 text-[#D494A3]" />
                  {bridePartyEvent?.eventDate ? new Date(bridePartyEvent.eventDate).toLocaleDateString("vi-VN") : "Đang cập nhật"}
                </motion.span>
                <motion.span
                  initial={{ opacity: 0, scale: 0.7 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={SECTION_VIEWPORT}
                  transition={{ duration: 0.4, delay: 0.30000000000000004, ease: MOBILE_EASE }}
                  className="px-3 py-1 rounded-full bg-[#FDF4F6] border border-[#EFE0E5] inline-flex items-center gap-1"
                >
                  <Clock className="size-3 text-[#D494A3]" />
                  {bridePartyEvent?.welcomingTime || "Đang cập nhật"}
                </motion.span>
              </div>
              <div className="py-1 space-y-1">
                <p data-editable-field="bride-father" data-editable-type="text" className="text-2xl font-script text-[#4A3339]">
                  {brideFather}
                </p>
                <p data-editable-field="bride-mother" data-editable-type="text" className="text-2xl font-script text-[#4A3339]">
                  {brideMother}
                </p>
              </div>
              <div className="pt-2 border-t border-[#FDF5F7] space-y-1">
                <p className="text-[10px] font-bold tracking-widest text-[#967880] uppercase">
                  {bridePartyEvent?.venueName || "Đang cập nhật"}
                </p>
                <p className="text-xs text-[#664B52]">
                  {bridePartyEvent?.address || brideAddress}
                </p>
              </div>
              {bridePartyEvent?.mapUrl && (
              <a
                href={bridePartyEvent.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D494A3] to-[#E5B0BD] text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 hover:opacity-95 active:scale-[0.98] transition"
              >
                <motion.span
                  aria-hidden="true"
                  animate={{ y: [0, -3, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                  className="inline-flex"
                >
                  <MapPin className="size-3.5" />
                </motion.span>
                <span>Chỉ Đường</span>
                <ExternalLink className="size-3 opacity-80" />
              </a>
              )}
            </motion.div>

            {/* Nhà Trai */}
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={SECTION_VIEWPORT}
              transition={{ duration: 0.55, delay: 0.08, ease: MOBILE_EASE }}
              whileHover={{ y: -4, boxShadow: "0 14px 30px -12px rgba(212,148,163,0.45)" }}
              className="bg-white rounded-3xl p-5 border border-[#F4E4E9] shadow-sm text-center space-y-3"
            >
              <h3 className="text-sm font-serif font-bold tracking-[0.15em] text-[#D494A3] uppercase">
                TIỆC CƯỚI NHÀ TRAI
              </h3>
              <div className="flex items-center justify-center gap-2 flex-wrap text-[11px] font-semibold text-[#755860]">
                <motion.span
                  initial={{ opacity: 0, scale: 0.7 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={SECTION_VIEWPORT}
                  transition={{ duration: 0.4, delay: 0.2, ease: MOBILE_EASE }}
                  className="px-3 py-1 rounded-full bg-[#FDF4F6] border border-[#EFE0E5] inline-flex items-center gap-1"
                >
                  <Calendar className="size-3 text-[#D494A3]" />
                  {groomPartyEvent?.eventDate ? new Date(groomPartyEvent.eventDate).toLocaleDateString("vi-VN") : "Đang cập nhật"}
                </motion.span>
                <motion.span
                  initial={{ opacity: 0, scale: 0.7 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={SECTION_VIEWPORT}
                  transition={{ duration: 0.4, delay: 0.30000000000000004, ease: MOBILE_EASE }}
                  className="px-3 py-1 rounded-full bg-[#FDF4F6] border border-[#EFE0E5] inline-flex items-center gap-1"
                >
                  <Clock className="size-3 text-[#D494A3]" />
                  {groomPartyEvent?.welcomingTime || "Đang cập nhật"}
                </motion.span>
              </div>
              <div className="py-1 space-y-1">
                <p data-editable-field="groom-father" data-editable-type="text" className="text-2xl font-script text-[#4A3339]">
                  {groomFather}
                </p>
                <p data-editable-field="groom-mother" data-editable-type="text" className="text-2xl font-script text-[#4A3339]">
                  {groomMother}
                </p>
              </div>
              <div className="pt-2 border-t border-[#FDF5F7] space-y-1">
                <p className="text-[10px] font-bold tracking-widest text-[#967880] uppercase">
                  {groomPartyEvent?.venueName || "Đang cập nhật"}
                </p>
                <p className="text-xs text-[#664B52]">
                  {groomPartyEvent?.address || groomAddress}
                </p>
              </div>
              {groomPartyEvent?.mapUrl && (
              <a
                href={groomPartyEvent.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D494A3] to-[#E5B0BD] text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 hover:opacity-95 active:scale-[0.98] transition"
              >
                <motion.span
                  aria-hidden="true"
                  animate={{ y: [0, -3, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                  className="inline-flex"
                >
                  <MapPin className="size-3.5" />
                </motion.span>
                <span>Chỉ Đường</span>
                <ExternalLink className="size-3 opacity-80" />
              </a>
              )}
            </motion.div>
          </section>

          {/* ── 6. CHƯƠNG TRÌNH TIỆC CƯỚI ── */}
          <motion.section
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={SECTION_VIEWPORT}
            transition={{ duration: 0.55, ease: MOBILE_EASE }}
            className="px-5 pb-6"
          >
            <div className="bg-white rounded-3xl p-5 border border-[#F4E4E9] shadow-sm space-y-4">
              <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#B67283] uppercase flex items-center justify-center gap-2">
                <Clock className="size-4 text-[#D494A3]" />
                <span>CHƯƠNG TRÌNH TIỆC CƯỚI</span>
              </h3>
              <div className="relative pl-6 space-y-4">
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={SECTION_VIEWPORT}
                  transition={{ duration: 0.65, ease: MOBILE_EASE }}
                  className="absolute left-2 top-2 bottom-2 w-px bg-[#F2DCE3] origin-top"
                />
                {timelineItems.map((item, i) => (
                  <motion.div
                    key={`${item.title}-${i}`}
                    initial={{ opacity: 0, x: -14 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={SECTION_VIEWPORT}
                    transition={{ duration: 0.45, delay: Math.min(i * 0.08, 0.32), ease: MOBILE_EASE }}
                    className="relative space-y-1"
                  >
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0 }}
                      whileInView={{ scale: 1, opacity: 1 }}
                      viewport={SECTION_VIEWPORT}
                      transition={{ duration: 0.35, delay: Math.min(i * 0.08, 0.32), ease: MOBILE_EASE }}
                      className="absolute -left-[21px] top-1 size-3 rounded-full bg-white border-2 border-[#D494A3]"
                    />
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FDF4F6] border border-[#EFE0E5] text-[10px] font-bold text-[#B67283]">
                        {item.time}
                      </span>
                      {item.date && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FDF4F6] border border-[#EFE0E5] text-[10px] font-semibold text-[#755860]">
                          {item.date}
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-[#4A3339]">{item.title}</h4>
                    {item.desc && <p className="text-[11px] text-[#755860] leading-relaxed">{item.desc}</p>}
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.section>

          {/* ── 7. KHOẢNH KHẮC KỶ NIỆM (KHÔNG TAB, KHÔNG TRÙNG VỚI ALBUM BÊN DƯỚI) ── */}
          {galleryPhotos.length > 0 && (
          <motion.section
            id="t13-gallery"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.04 }}
            transition={{ duration: 0.5, ease: MOBILE_EASE }}
            className="px-5 pb-6"
          >
            <div className="bg-white rounded-3xl p-5 border border-[#F4E4E9] shadow-sm space-y-4">
              <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#B67283] uppercase flex items-center justify-center gap-2">
                <Camera className="size-4 text-[#D494A3]" />
                <span>KHOẢNH KHẮC KỶ NIỆM</span>
              </h3>

              <div className="grid grid-cols-2 gap-2.5">
                {galleryPhotos.map((photo, idx) => (
                  <GalleryPhotoTile
                    key={photo.id || `${photo.url}-${idx}`}
                    url={photo.url}
                    caption={photo.caption}
                    index={idx}
                    onSelect={onSelectPhoto}
                  />
                ))}
              </div>

            </div>
          </motion.section>

          )}

          {/* ── 8. SỔ XÁC NHẬN (RSVP INLINE) ── */}
          <motion.section
            id="t13-rsvp"
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={SECTION_VIEWPORT}
            transition={{ duration: 0.55, ease: MOBILE_EASE }}
            className="px-5 pb-6"
          >
          <form onSubmit={handleRsvpSubmit} className="bg-white rounded-3xl p-5 border border-[#F4E4E9] shadow-sm space-y-3.5">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#B67283] uppercase flex items-center justify-center gap-1.5">
                <Heart className="size-4 fill-[#D494A3] text-[#D494A3]" />
                <span>SỔ XÁC NHẬN</span>
              </h3>
              <p className="text-[11px] italic text-[#755860]">
                “Sự hiện diện của bạn là món quà quý nhất! Xác nhận tham dự giúp hai gia đình chuẩn bị chu đáo đón tiếp quý khách.”
              </p>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1">
                Họ và tên khách mời *
              </label>
              <input
                type="text"
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                placeholder="Nhập họ tên của bạn..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE0E5] bg-[#FFFFFF] text-xs focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1">
                Số điện thoại liên hệ
              </label>
              <input
                type="tel"
                value={rsvpPhone}
                onChange={(e) => setRsvpPhone(e.target.value)}
                placeholder="09xx..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE0E5] bg-[#FFFFFF] text-xs focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1.5">
                Bạn là khách mời của ai?
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { key: "GROOM_SIDE", label: "Nhà Trai" },
                  { key: "BRIDE_SIDE", label: "Nhà Gái" },
                  { key: "MUTUAL", label: "Bạn Chung" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setRsvpSide(opt.key as "GROOM_SIDE" | "BRIDE_SIDE" | "MUTUAL")}
                    className={`py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      rsvpSide === opt.key
                        ? "bg-[#DC9FAE] text-white border-[#DC9FAE]"
                        : "bg-white text-[#664B52] border-[#EFE0E5]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1.5">
                Khả năng tham dự *
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRsvpStatus("ATTENDING")}
                  className={`py-2.5 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    rsvpStatus === "ATTENDING"
                      ? "bg-[#DC9FAE] text-white border-[#DC9FAE]"
                      : "bg-white text-[#664B52] border-[#EFE0E5]"
                  }`}
                >
                  ✓ Chắc chắn tham dự
                </button>
                <button
                  type="button"
                  onClick={() => setRsvpStatus("DECLINED")}
                  className={`py-2.5 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    rsvpStatus === "DECLINED"
                      ? "bg-[#A86274] text-white border-[#A86274]"
                      : "bg-white text-[#664B52] border-[#EFE0E5]"
                  }`}
                >
                  ✕ Rất tiếc không thể đến
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1">
                Tham dự sự kiện
              </label>
              <select
                value={rsvpEvent}
                onChange={(e) => setRsvpEvent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE0E5] bg-[#FFFFFF] text-xs focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
              >
                <option value="Cả Hai Buổi Tiệc">Cả Hai Buổi Tiệc</option>
                <option value="Tiệc Cưới Nhà Trai">Tiệc Cưới Nhà Trai</option>
                <option value="Tiệc Cưới Nhà Gái">Tiệc Cưới Nhà Gái</option>
              </select>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1.5">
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
                        ? "bg-[#D494A3] text-white border-[#D494A3]"
                        : "bg-white text-[#664B52] border-[#EFE0E5]"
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
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D494A3] to-[#E5B0BD] text-white text-xs font-bold tracking-wider uppercase shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {rsvpSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-3.5" />}
              <span>GỬI XÁC NHẬN THAM DỰ</span>
            </button>
          </form>
        </motion.section>

        {/* ── 9. HỘP MỪNG CƯỚI & SỔ LƯU BÚT ── */}
        <motion.section
          id="t13-gift"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={SECTION_VIEWPORT}
          transition={{ duration: 0.55, ease: MOBILE_EASE }}
          className="px-5 pb-6"
        >
          <div className="bg-white rounded-3xl p-5 border border-[#F4E4E9] shadow-sm text-center space-y-3">
            <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#B67283] uppercase flex items-center justify-center gap-1.5">
              <Gift className="size-4 text-[#D494A3]" />
              <span>HỘP MỪNG CƯỚI</span>
            </h3>
            <div className="relative mx-auto w-fit py-1">
              {/* Vòng sáng lan tỏa phía sau hộp quà */}
              <motion.span
                aria-hidden="true"
                animate={{ scale: [0.95, 1.28], opacity: [0.55, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                className="pointer-events-none absolute inset-0 m-auto size-28 rounded-3xl bg-[#EABEC9]/60"
              />
              <motion.button
                type="button"
                onClick={onOpenGift}
                aria-label="Mở hộp mừng cưới VietQR"
                animate={{
                  y: [0, -5, -2, -5, 0],
                  rotate: [0, -6, 6, -5, 5, -2, 0],
                  scale: [1, 1.04, 1.03, 1.04, 1],
                }}
                transition={{
                  duration: 1.15,
                  repeat: Infinity,
                  repeatDelay: 1.1,
                  ease: "easeInOut",
                }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                className="relative mx-auto size-28 rounded-3xl bg-gradient-to-br from-[#F3CFD8] via-[#EABEC9] to-[#D494A3] border-2 border-[#B67283] shadow-[0_12px_28px_-6px_rgba(182,114,131,0.55)] flex items-center justify-center text-[#7A3E4E] cursor-pointer touch-manipulation"
              >
                <motion.span
                  aria-hidden="true"
                  animate={{ opacity: [0.4, 1, 0.4], scale: [0.85, 1.15, 0.85] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -top-2 -right-2 size-6 rounded-full bg-white border border-[#F0D5DD] shadow-xs flex items-center justify-center text-[#B67283]"
                >
                  <Sparkles className="size-3.5" />
                </motion.span>
                <Gift className="size-12 stroke-[1.75]" />
              </motion.button>
            </div>
            <p className="text-[11px] text-[#967880]">Bấm vào hộp quà để xem thông tin mừng cưới</p>
          </div>
        </motion.section>

        <motion.section
          id="t13-wishes"
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={SECTION_VIEWPORT}
          transition={{ duration: 0.55, ease: MOBILE_EASE }}
          className="px-5 pb-6"
        >
          <form onSubmit={handleWishSubmit} className="bg-white rounded-3xl p-5 border border-[#F4E4E9] shadow-sm space-y-3">
            <div className="text-center space-y-1">
              <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#B67283] uppercase flex items-center justify-center gap-1.5">
                <MessageSquareHeart className="size-4 text-[#D494A3]" />
                <span>SỔ LƯU BÚT</span>
              </h3>
              <p className="text-[11px] italic text-[#755860]">
                “Hãy để lại những lời yêu thương! Từng dòng chữ bạn gửi hôm nay là kỷ niệm quý giá theo chúng tôi suốt cuộc đời.”
              </p>
            </div>

            <input
              type="text"
              value={wishName}
              onChange={(e) => setWishName(e.target.value)}
              placeholder="Tên của bạn *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE0E5] bg-[#FFFFFF] text-xs focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
            />
            <input
              type="text"
              value={wishRelation}
              onChange={(e) => setWishRelation(e.target.value)}
              placeholder="Mối quan hệ (VD: Bạn đại học, Đồng nghiệp...)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE0E5] bg-[#FFFFFF] text-xs focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
            />

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#755860] block mb-1.5">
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
                        ? "bg-[#DC9FAE] border-[#D494A3] shadow-xs scale-105"
                        : "bg-white border-[#EFE0E5]"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE0E5] bg-[#FFFFFF] text-xs focus:outline-none focus:ring-2 focus:ring-[#DC9FAE]"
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
              className="w-full py-2.5 rounded-xl bg-[#A86274] hover:bg-[#B97385] text-white text-xs font-bold tracking-wider uppercase shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {wishSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-3.5" />}
              <span>Gửi Lời Chúc</span>
            </button>

            <div className="pt-2 space-y-2 max-h-56 overflow-y-auto">
              {wishesList.map((w, idx) => (
                <div key={w.id || idx} className="p-3 rounded-2xl bg-[#FFF9FA] border border-[#F4E4E9] text-left space-y-0.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#A86274]">
                    <span>{w.senderName}</span>
                    <span>{w.emoji || "❤️"}</span>
                  </div>
                  <p className="text-[11px] text-[#664B52] leading-relaxed">{w.content}</p>
                </div>
              ))}
            </div>
          </form>
        </motion.section>

        {albumPhotos.length > 0 && (
          <motion.section
            id="t13-album"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.04 }}
            transition={{ duration: 0.5, ease: MOBILE_EASE }}
            className="px-5 pb-6"
          >
            <div className="bg-white rounded-3xl p-5 border border-[#F4E4E9] shadow-sm space-y-4">
              <h3 className="text-sm font-serif font-bold tracking-[0.14em] text-[#B67283] uppercase flex items-center justify-center gap-2">
                <Camera className="size-4 text-[#D494A3]" />
                <span>ALBUM ẢNH CƯỚI</span>
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {albumPhotos.map((photo, idx) => (
                  <GalleryPhotoTile
                    key={`album-${photo.id || photo.url}-${idx}`}
                    url={photo.url}
                    caption={photo.caption}
                    index={idx}
                    onSelect={onSelectPhoto}
                  />
                ))}
              </div>
            </div>
          </motion.section>
        )}
        <footer className="px-5 pb-6 text-center text-[11px] text-[#967880]">
          Trân trọng cảm ơn sự hiện diện của quý khách · {groomShort} &amp; {brideShort}
        </footer>
        </div>
      </div>
    </MotionConfig>
  );
};
