"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { CardDetail, WeddingDataPayload } from "@/types/card.types";
import { WeddingCoverOpening } from "./opening/WeddingCoverOpening";
import { UniversalOpeningEffect } from "../shared/OpeningEffect/UniversalOpeningEffect";
import { FallingEffect } from "../shared/FallingEffect";
import { AudioPlayer } from "../shared/AudioPlayer";
import { FloatingCelebrationWidget } from "../shared/FloatingCelebrationWidget";
import { LanguageSwitcher } from "../shared/LanguageSwitcher";
import { getMonogram } from "@/lib/guest/monogram";
import { getTemplateConfig } from "@/lib/editor/template-config";
import { X } from "lucide-react";
import { getWeddingScene } from "@/lib/editor/wedding-scene";
import { LiveEventBanner } from "../shared/LiveEventBanner";
import { Album3DConfig, resolveEffectiveAlbum3DConfig } from "@/types/album-3d.types";
import { DEMO_TEMPLATES_MAP } from "@/app/(public)/thiep/[slug]/demo-templates-data";
import { optimizeImageUrl } from "@/lib/optimize-image-url";

// Tách bundle từng mẫu thiệp & modal để khách chỉ tải đúng mẫu đang xem -> giảm JS và tăng tốc mở thiệp
const GiftQrBoxModal = dynamic(() => import("../shared/GiftQrBoxModal").then((m) => m.GiftQrBoxModal));
const RsvpFormModal = dynamic(() => import("../shared/RsvpFormModal").then((m) => m.RsvpFormModal));
const WeddingSceneRenderer = dynamic(() => import("./WeddingSceneRenderer").then((m) => m.WeddingSceneRenderer));
const Template09ImperialDragon = dynamic(() => import("./templates/Template09ImperialDragon").then((m) => m.Template09ImperialDragon));
const Template10NhaCoHy = dynamic(() => import("./templates/Template10NhaCoHy").then((m) => m.Template10NhaCoHy));
const Template11SageGardenGlass = dynamic(() => import("./templates/Template11SageGardenGlass").then((m) => m.Template11SageGardenGlass));
const Template12RoyalCrimson = dynamic(() => import("./templates/Template12RoyalCrimson").then((m) => m.Template12RoyalCrimson));
const Template13GoldCreamLuxury = dynamic(() => import("./templates/Template13GoldCreamLuxury").then((m) => m.Template13GoldCreamLuxury));
const PhotoWallSection = dynamic(() => import("./photobooth/PhotoWallSection").then((m) => m.PhotoWallSection));
const Wedding3DFlipbook = dynamic(() => import("./Wedding3DFlipbook").then((m) => m.Wedding3DFlipbook));
const WeddingPassSection = dynamic(() => import("./pass/WeddingPassSection").then((m) => m.WeddingPassSection));

interface WeddingViewProps {
  card: CardDetail;
  guestName?: string;
  guestPhone?: string;
  isVipExperience?: boolean;
  guestCode?: string;
  templateSlug?: string;
  isPreview?: boolean;
  isDemo?: boolean;
}

export const WeddingView: React.FC<WeddingViewProps> = ({
  card,
  guestName,
  guestPhone,
  isVipExperience = false,
  guestCode,
  templateSlug,
  isPreview = false,
  isDemo = false,
}) => {
  const [opened, setOpened] = useState(isPreview);
  const [audioStarted, setAudioStarted] = useState(false);
  const [showRsvp, setShowRsvp] = useState(false);
  const [showGift, setShowGift] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const [resolvedGuestName, setResolvedGuestName] = useState<string | undefined>(guestName);
  const [hasGuestQuery, setHasGuestQuery] = useState(false);

  useEffect(() => {
    if (guestName) {
      setResolvedGuestName(guestName);
      return;
    }
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const g = params.get("g");
      const queryGuest = (params.get("moi") || params.get("guest") || params.get("to") || "").trim().slice(0, 100);
      if (g) {
        setHasGuestQuery(true);
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://websitethiep.onrender.com/api";
        fetch(`${apiUrl}/cards/by-slug/${card.slug}?g=${encodeURIComponent(g)}`)
          .then((r) => r.json())
          .then((res) => {
            if (res.success && res.data?.guestInfo) {
              const gInfo = res.data.guestInfo;
              setResolvedGuestName(`${gInfo.salutation || ""} ${gInfo.fullName}`.trim());
            }
          })
          .catch(() => {});
      } else if (queryGuest) {
        setHasGuestQuery(true);
        setResolvedGuestName(queryGuest);
      }
    }
  }, [guestName, card.slug]);

  // Apply customized field positions if saved
  useEffect(() => {
    const pos = (card.categoryData as any)?.fieldPositions;
    if (!pos || typeof pos !== "object") return;
    Object.entries(pos).forEach(([fieldId, offset]: [string, any]) => {
      const el = document.querySelector<HTMLElement>(`[data-editable-field="${fieldId}"]`);
      if (el && offset) {
        el.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
      }
    });
  }, [card]);

  const data = (card.categoryData as WeddingDataPayload) || {};
  const primaryColor = card.primaryColor || "#BE944E";
  const effectiveSlug = templateSlug || card.template?.slug;
  const config = getTemplateConfig(effectiveSlug, "WEDDING");
  const variant = config?.variant || "wedding-heritage-crimson-gold";
  const scene = getWeddingScene(card, effectiveSlug);

  const groomShortName = data.groom?.shortName || data.groom?.fullName || "Chú rể";
  const brideShortName = data.bride?.shortName || data.bride?.fullName || "Cô dâu";
  const isDemoCard = isDemo || Boolean(card.id?.startsWith("demo-")) || Boolean(DEMO_TEMPLATES_MAP[card.slug]);

  const activeGuestName = resolvedGuestName || guestName;
  const envelopeConfig = (data.envelopeConfig || (card.categoryData as any)?.envelopeConfig) as import("@/types/card.types").EnvelopeConfig | undefined;
  const isCoverOpeningExplicitlyDisabled = envelopeConfig?.enabled === false && (!card.openingEffect || card.openingEffect === "NONE");
  const hasOpeningEffect = Boolean(card.openingEffect && card.openingEffect !== "NONE");
  const isOpeningEffectUnset = !card.openingEffect;
  const shouldShowOpening =
    !isPreview &&
    !opened &&
    !isCoverOpeningExplicitlyDisabled &&
    (
      hasOpeningEffect ||
      envelopeConfig?.enabled === true ||
      Boolean(activeGuestName) ||
      hasGuestQuery ||
      (isOpeningEffectUnset && (isDemoCard || Boolean(effectiveSlug)))
    );

  const SCRIPT_FONTS = new Set(["Great Vibes", "Alex Brush", "Dancing Script", "Aquarelle"]);
  const resolvedBodyFont =
    card.fontFamily && !SCRIPT_FONTS.has(card.fontFamily)
      ? card.fontFamily
      : scene?.tokens.bodyFont ||
        (config?.defaultFontFamily && !SCRIPT_FONTS.has(config.defaultFontFamily)
          ? config.defaultFontFamily
          : "Quicksand");

  return (
    <div
      data-template-variant={variant}
      data-scene-template={scene?.templateSlug}
      className={`relative min-h-screen font-sans ${isPreview ? "overflow-hidden" : "overflow-x-hidden"} selection:bg-amber-200`}
      style={{
        fontFamily: resolvedBodyFont,
        backgroundColor: scene?.background.color || "#fffdf8",
        "--wedding-scene-primary": scene?.tokens.primary || primaryColor,
        "--wedding-scene-secondary": scene?.tokens.secondary || "#f4e8d0",
        "--wedding-scene-accent": scene?.tokens.accent || "#c9a45c",
        "--wedding-scene-surface": scene?.tokens.surface || "#fffdf8",
        "--wedding-scene-text": scene?.tokens.text || "#2e1b1b",
      } as React.CSSProperties}
    >
      {/* 1. MÀN HÌNH BÌA MỞ THIỆP CƯỚI CAO CẤP CÓ ÂM THANH & CHUYỂN ĐỘNG (ĐA DẠNG 5 HIỆU ỨNG TƯƠNG TÁC) */}
      {shouldShowOpening && (
        <UniversalOpeningEffect
          effect={hasOpeningEffect ? card.openingEffect : "WAX_SEAL"}
          templateSlug={effectiveSlug}
          envelopeConfig={envelopeConfig}
          weddingData={data}
          guestName={activeGuestName}
          onOpenStart={() => {
            setAudioStarted(true);
            if (typeof window !== "undefined" && (card.isAutoPlay ?? true)) {
              window.dispatchEvent(new CustomEvent("wedding-card-unlock-audio"));
            }
          }}
          onOpened={() => setOpened(true)}
        />
      )}

      {/* 2. HIỆU ỨNG RƠI, NHẠC NỀN & NÚT THẢ TIM CHÚC PHÚC */}
      <FallingEffect effect={card.fallingEffect || "PETAL"} scoped={isPreview} />

      {/* 2.1 LIVE EVENT BANNER — Trạng thái sự kiện realtime (Sắp / Đang / Đã xong) */}
      {!isPreview && !isDemoCard && card.events && card.events.length > 0 && (
        <LiveEventBanner
          events={card.events.map((e) => ({ ...e, eventDate: typeof e.eventDate === "string" ? e.eventDate : new Date(e.eventDate).toISOString() }))}
          primaryColor={primaryColor}
          cardCategory="WEDDING"
          onOpenRsvp={() => setShowRsvp(true)}
          onOpenGift={() => setShowGift(true)}
        />
      )}
      {!isPreview && (
        <>
          <AudioPlayer
            musicUrl={card.musicUrl}
            autoPlay={card.isAutoPlay ?? true}
            startOnGesture={card.isAutoPlay ?? true}
          />
          <FloatingCelebrationWidget primaryColor={primaryColor} />
          {/* 3. NÚT ĐỔI NGÔN NGỮ FLOATING TRÊN ĐẦU THIỆP */}
          <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-40">
            <LanguageSwitcher />
          </div>
        </>
      )}

      {/* 4. RENDER TEMPLATE GIAO DIỆN TƯƠNG ỨNG */}
      <div className="relative">
        {effectiveSlug === "wedding-nha-co-hy" ? (
          <Template10NhaCoHy
            card={card}
            data={data}
            primaryColor={primaryColor}
            guestName={activeGuestName}
            onOpenRsvp={() => setShowRsvp(true)}
            onOpenGift={() => setShowGift(true)}
            onSelectPhoto={(url) => setSelectedPhoto(url)}
            isPreview={isPreview}
          />
        ) : effectiveSlug === "wedding-sage-garden-glass" ? (
          <Template11SageGardenGlass
            card={card}
            data={data}
            primaryColor={primaryColor}
            guestName={activeGuestName}
            onOpenRsvp={() => setShowRsvp(true)}
            onOpenGift={() => setShowGift(true)}
            onSelectPhoto={(url) => setSelectedPhoto(url)}
            isPreview={isPreview}
          />
        ) : effectiveSlug === "wedding-royal-crimson-velvet" ? (
          <Template12RoyalCrimson
            card={card}
            data={data}
            primaryColor={primaryColor}
            guestName={activeGuestName}
            onOpenRsvp={() => setShowRsvp(true)}
            onOpenGift={() => setShowGift(true)}
            onSelectPhoto={(url) => setSelectedPhoto(url)}
            isPreview={isPreview}
          />
        ) : effectiveSlug === "wedding-gold-cream-luxury" ? (
          <Template13GoldCreamLuxury
            card={card}
            data={data}
            primaryColor={primaryColor}
            guestName={activeGuestName}
            guestCode={guestCode}
            onOpenRsvp={() => setShowRsvp(true)}
            onOpenGift={() => setShowGift(true)}
            onSelectPhoto={(url) => setSelectedPhoto(url)}
            isPreview={isPreview}
          />
        ) : effectiveSlug === "wedding-imperial-dragon-crimson" ? (
          <Template09ImperialDragon
            card={card}
            data={data}
            primaryColor={primaryColor}
            guestName={activeGuestName}
            onOpenRsvp={() => setShowRsvp(true)}
            onOpenGift={() => setShowGift(true)}
            onSelectPhoto={(url) => setSelectedPhoto(url)}
            isPreview={isPreview}
          />
        ) : scene ? (
          <WeddingSceneRenderer
            card={card}
            data={data}
            scene={scene}
            guestName={activeGuestName}
            onOpenRsvp={() => setShowRsvp(true)}
            onOpenGift={() => setShowGift(true)}
            onSelectPhoto={(url) => setSelectedPhoto(url)}
            isPreview={isPreview}
          />
        ) : null}

        {/* 4.0 VÉ CƯỚI & THẺ MỜI DANH DỰ (BOARDING PASS / VINTAGE CINEMA TICKET) */}
        {Boolean((card.categoryData as any)?.weddingPass?.enabled) && (
          <WeddingPassSection
            config={(card.categoryData as any)?.weddingPass}
            groomName={groomShortName}
            brideName={brideShortName}
            eventDate={card.events?.[0]?.eventDate}
            venueName={card.events?.[0]?.venueName}
            primaryColor={primaryColor}
            isPreview={isPreview}
          />
        )}

        {/* 4.1 ALBUM ẢNH CƯỚI LẬT TRANG 3D CHÂN THỰC */}
        {(() => {
          const rawAlbum = (card.categoryData as any)?.album3d as Album3DConfig | undefined;
          const firstEventDate = card.events?.[0]?.eventDate;
          const displayWeddingDate = firstEventDate
            ? (typeof firstEventDate === "string" ? firstEventDate.slice(0, 10).split("-").reverse().join("/") : new Date(firstEventDate).toISOString().slice(0, 10).split("-").reverse().join("/"))
            : "2026";

          const albumConfig = resolveEffectiveAlbum3DConfig(rawAlbum, {
            groomName: groomShortName,
            brideName: brideShortName,
            weddingDate: displayWeddingDate,
            fallbackPhotos: card.photos,
            includeDemoIfEmpty: isPreview,
          });

          if (!albumConfig.enabled || albumConfig.pages.length === 0) return null;

          return (
            <Wedding3DFlipbook
              config={albumConfig}
              groomName={groomShortName}
              brideName={brideShortName}
              weddingDate={displayWeddingDate}
              isPreview={isPreview}
            />
          );
        })()}

        {/* 4.2 BỨC TƯỜNG ẢNH KỶ NIỆM & PHOTOBOOTH KHÁCH MỜI: Chỉ hiển thị khi thiệp bật enablePhotoWall (và không phải demo/preview) */}
        {(() => {
          const enablePhotoWall = Boolean((data as unknown as Record<string, unknown> | undefined)?.enablePhotoWall);
          if (isPreview || isDemoCard || !enablePhotoWall) return null;

          return (
            <PhotoWallSection
              slug={card.slug}
              coupleName={`${groomShortName} & ${brideShortName}`}
              weddingDate={card.events?.[0]?.eventDate ? (typeof card.events[0].eventDate === "string" ? card.events[0].eventDate.slice(0, 10).split("-").reverse().join("/") : new Date(card.events[0].eventDate).toISOString().slice(0, 10).split("-").reverse().join("/")) : undefined}
              monogram={getMonogram(data.groom?.fullName, data.bride?.fullName)}
              defaultGuestName={activeGuestName}
              primaryColor={primaryColor}
            />
          );
        })()}
      </div>

      {/* 5. MODAL FORM RSVP XÁC NHẬN THAM DỰ */}
      <RsvpFormModal
        isOpen={showRsvp}
        onClose={() => setShowRsvp(false)}
        cardId={card.id}
        primaryColor={primaryColor}
        defaultGuestName={guestName}
        defaultGuestPhone={guestPhone}
        guestCode={guestCode}
        isDemo={isDemoCard}
      />

      {/* 6. MODAL GỬI QUÀ MỪNG VIETQR */}
      <GiftQrBoxModal
        isOpen={showGift}
        onClose={() => setShowGift(false)}
        bankingPrimary={card.bankingPrimary}
        bankingSecondary={card.bankingSecondary}
        primaryColor={primaryColor}
        isDemo={isDemoCard}
      />

      {/* 7. LIGHTBOX XEM ẢNH FULLSCREEN */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
          >
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              title="Đóng"
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              src={optimizeImageUrl(selectedPhoto, 1600)}
              alt="Ảnh phóng to"
              className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
