"use client";

import React, { useState, Suspense, useCallback, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CardCategory, CardDetail, WeddingDataPayload, BirthdayDataPayload, NewbornDataPayload, PhotoItem, OpeningEffectType } from "@/types/card.types";
import { WeddingView } from "@/components/wedding/WeddingView";
import { BirthdayView } from "@/components/birthday/BirthdayView";
import { NewbornView } from "@/components/newborn/NewbornView";
import { ApiClient } from "@/lib/api";
import { ensureUploadedImagesInPayload } from "@/lib/image-upload";
import { useAuth } from "@/context/AuthContext";
import { VisualCardEditor } from "@/components/editor/VisualCardEditor";
import { QuickFillModal, QuickFillData } from "@/components/card/QuickFillModal";
import { ApplyProfileModal, WeddingSectionKey } from "@/components/card/ApplyProfileModal";
import { WeddingAccordionForm } from "@/components/wedding/form/WeddingAccordionForm";
import type { WeddingSceneDocument } from "@/types/wedding-scene.types";
import { TEMPLATE_CONFIGS, getTemplateConfig } from "@/lib/editor/template-config";
import { DEMO_TEMPLATES_MAP } from "@/app/(public)/thiep/[slug]/demo-templates-data";
import { CreateModeChoiceModal } from "@/components/card/CreateModeChoiceModal";
import { createWeddingSceneFromWeddingData, hydrateWeddingScene } from "@/lib/editor/wedding-scene";
import { LiveCardPreviewModal } from "@/components/editor/LiveCardPreviewModal";
import {
  Heart,
  Cake,
  Baby,
  Sparkles,
  ArrowLeft,
  Save,
  Check,
  Loader2,
  Sparkle,
  LayoutTemplate,
  FilePlus2,
  Eye,
  MoreHorizontal,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";

export default function NewCardBuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-100 flex items-center justify-center p-12 text-center text-sm text-stone-500 font-serif">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
          Đang khởi tạo Visual Studio...
        </div>
      }
    >
      <CardBuilderContent />
    </Suspense>
  );
}

const DEFAULT_WEDDING_DATA: WeddingDataPayload = {
  cardCategory: "WEDDING",
  heroSubtitle: "SAVE OUR SPECIAL DAY",
  invitationTitle: "Thư Mời Thành Hôn",
  coverPhotoUrl: "/images/demo/couple-cover.png",
  groom: {
    fullName: "Nguyễn Hoàng Long",
    shortName: "Hoàng Long",
    avatarUrl: "/images/demo/groom-avatar.png",
    birthOrder: "Trưởng Nam",
    parents: { fatherName: "Nguyễn Văn Hùng", motherName: "Trần Thị Mai" },
  },
  bride: {
    fullName: "Lê Bảo Ngọc",
    shortName: "Bảo Ngọc",
    avatarUrl: "/images/demo/bride-avatar.png",
    birthOrder: "Út Nữ",
    parents: { fatherName: "Lê Quốc Bảo", motherName: "Phạm Thu Cúc" },
  },
  greeting: "Tình yêu là khi hai trái tim cùng chung một nhịp đập. Trân trọng kính mời bạn đến chung vui cùng gia đình chúng tôi!",
  loveStory: [
    { title: "Lần Đầu Gặp Gỡ", date: "14/02/2020", description: "Tại quán cà phê nhỏ vào chiều mưa Hà Nội.", imageUrl: "/images/demo/couple-cover.png" },
    { title: "Lời Cầu Hôn", date: "25/12/2023", description: "Dưới ánh hoàng hôn bên bờ biển, em đã nói đồng ý!", imageUrl: "/images/demo/couple-studio.png" },
  ],
  events: [
    { id: "ev-1", eventName: "Lễ Vu Quy (Nhà Gái)", eventDate: new Date("2026-11-20T09:00:00Z"), venueName: "Tư Gia Nhà Gái", address: "123 Đường Hoa Hồng, Phường Bến Nghé, Quận 1, TP. HCM" },
    { id: "ev-2", eventName: "Tiệc Cưới Chính Thức", eventDate: new Date("2026-11-20T18:00:00Z"), venueName: "White Palace Convention", address: "194 Hoàng Văn Thụ, Phường 9, Phú Nhuận, TP. HCM" },
  ],
};

const DEFAULT_BIRTHDAY_DATA: BirthdayDataPayload = {
  cardCategory: "BIRTHDAY",
  celebrantName: "Khánh Linh",
  age: 18,
  birthDate: new Date("2008-09-15"),
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop",
  greeting: "Hãy cùng đến chung vui và quẩy hết mình trong bữa tiệc sinh nhật đặc biệt này nhé!",
  events: [
    { id: "b-ev-1", eventName: "Đêm Tiệc Glow Party", eventDate: new Date(Date.now() + 7 * 86400000), venueName: "The Rooftop Lounge", address: "Tầng 19, Tòa nhà Bitexco, Q.1, TP. HCM" },
  ],
};

const DEFAULT_NEWBORN_DATA: NewbornDataPayload = {
  cardCategory: "NEWBORN",
  babyName: "Nguyễn Minh Khang",
  nickname: "Bé Bơ",
  gender: "BOY",
  birthDate: new Date(),
  weight: "3.5",
  height: "50",
  ceremonyType: "FULL_MONTH",
  avatarUrl: "https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=500&auto=format&fit=crop",
  events: [
    { id: "nb-ev-1", eventName: "Tiệc Mừng Đầy Tháng", eventDate: new Date(Date.now() + 10 * 86400000), venueName: "Nhà Hàng Cơm Quê", address: "78 Nguyễn Trãi, Quận 5, TP. HCM" },
  ],
};

function CardBuilderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, openAuthModal } = useAuth();

  const initialCategory = (searchParams.get("category")?.toUpperCase() as CardCategory) || "WEDDING";
  const initialTemplate = searchParams.get("template") || "wedding-heritage-crimson-gold";

  // Lấy dữ liệu mẫu khởi tạo dựa theo template được chọn
  const initialDemoCard = DEMO_TEMPLATES_MAP[initialTemplate];
  const initialTemplateConfig = getTemplateConfig(initialTemplate, initialCategory);

  const isInitialComponentTemplate =
    initialCategory === "WEDDING" &&
    (initialTemplate === "wedding-royal-crimson-velvet" ||
      initialTemplate === "wedding-gold-cream-luxury" ||
      initialTemplate === "wedding-nha-co-hy" ||
      initialTemplate === "wedding-sage-garden-glass");

  const initialComponentScene =
    isInitialComponentTemplate && initialDemoCard?.categoryData
      ? createWeddingSceneFromWeddingData(
          initialDemoCard.categoryData as WeddingDataPayload,
          initialTemplate
        )
      : null;

  const [category, setCategory] = useState<CardCategory>(initialCategory);
  const [templateSlug, setTemplateSlug] = useState<string>(initialTemplate);
  const [weddingScene, setWeddingScene] = useState<WeddingSceneDocument | null>(initialComponentScene);
  const [slug, setSlug] = useState(`thiep-${Math.floor(100000 + Math.random() * 900000)}`);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const categoryDataRef = useRef<Record<string, any>>({
    ...(initialDemoCard?.categoryData || {}),
    ...(initialComponentScene
      ? {
          canvasDocument: initialComponentScene,
          canvasHeight: initialComponentScene.height,
        }
      : {}),
  });

  // Smart Auth Gate: flag để tự động tiếp tục xuất bản sau khi đăng nhập thành công
  const pendingPublishRef = useRef(false);

  // State thiệp đồng bộ theo mẫu đã chọn
  const [primaryColor, setPrimaryColor] = useState(
    initialDemoCard?.primaryColor || initialTemplateConfig?.defaultPrimaryColor || "#8B1E2D"
  );
  const [fontFamily, setFontFamily] = useState(
    initialDemoCard?.fontFamily || initialTemplateConfig?.defaultFontFamily || "Playfair Display"
  );
  const [openingEffect, setOpeningEffect] = useState<OpeningEffectType>(
    initialDemoCard?.openingEffect || "WAX_SEAL"
  );
  const [fallingEffect, setFallingEffect] = useState<"NONE" | "PETAL" | "HEART" | "SNOW" | "CONFETTI" | "BALLOON">(
    initialDemoCard?.fallingEffect || "PETAL"
  );
  const [musicUrl, setMusicUrl] = useState(
    initialDemoCard?.musicUrl || "/music/le-duong.mp3"
  );
  const [greetingMessage, setGreetingMessage] = useState(
    initialDemoCard?.greetingMessage ||
      "“Tình yêu không phải là nhìn nhau, mà là cùng nhau nhìn về một hướng.” Trân trọng kính mời bạn đến chung vui cùng gia đình chúng tôi!"
  );

  const [weddingData, setWeddingData] = useState<WeddingDataPayload>(
    initialDemoCard && initialDemoCard.cardCategory === "WEDDING"
      ? (initialDemoCard.categoryData as WeddingDataPayload)
      : DEFAULT_WEDDING_DATA
  );
  const [birthdayData, setBirthdayData] = useState<BirthdayDataPayload>(
    initialDemoCard && initialDemoCard.cardCategory === "BIRTHDAY"
      ? (initialDemoCard.categoryData as BirthdayDataPayload)
      : DEFAULT_BIRTHDAY_DATA
  );
  const [newbornData, setNewbornData] = useState<NewbornDataPayload>(
    initialDemoCard && initialDemoCard.cardCategory === "NEWBORN"
      ? (initialDemoCard.categoryData as NewbornDataPayload)
      : DEFAULT_NEWBORN_DATA
  );

  const [customPhotos, setCustomPhotos] = useState<PhotoItem[]>(
    initialDemoCard?.photos && initialDemoCard.photos.length > 0
      ? initialDemoCard.photos
      : [
          { id: "p-1", url: "/images/demo/couple-cover.png", caption: "Khoảnh khắc hạnh phúc", isCover: true },
          { id: "p-2", url: "/images/demo/couple-studio.png", caption: "Nguyện cùng nhau đi hết thanh xuân" },
          { id: "p-3", url: "/images/demo/couple-aodai.png", caption: "Lễ Gia Tiên truyền thống" },
        ]
  );

  const hasTemplateInQuery = Boolean(searchParams.get("template"));
  const [showChoiceModal, setShowChoiceModal] = useState(!hasTemplateInQuery);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [hasDraftBanner, setHasDraftBanner] = useState(false);
  const draftDataRef = useRef<any>(null);

  // Check saved draft on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("wedding-card-draft");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.savedAt && Date.now() - parsed.savedAt < 7 * 86400000) {
          draftDataRef.current = parsed;
          setHasDraftBanner(true);
        }
      }
    } catch (_) {}
  }, []);

  const restoreDraft = () => {
    if (!draftDataRef.current) return;
    const d = draftDataRef.current;
    if (d.category) setCategory(d.category);
    if (d.templateSlug) setTemplateSlug(d.templateSlug);
    if (d.primaryColor) setPrimaryColor(d.primaryColor);
    if (d.fontFamily) setFontFamily(d.fontFamily);
    if (d.greetingMessage !== undefined) setGreetingMessage(d.greetingMessage);
    if (d.customPhotos) setCustomPhotos(d.customPhotos);
    if (d.weddingData) setWeddingData(d.weddingData);
    if (d.birthdayData) setBirthdayData(d.birthdayData);
    if (d.newbornData) setNewbornData(d.newbornData);
    setHasDraftBanner(false);
    confetti({ particleCount: 35, spread: 55, origin: { y: 0.25 } });
  };

  const dismissDraft = () => {
    setHasDraftBanner(false);
    try {
      localStorage.removeItem("wedding-card-draft");
    } catch (_) {}
  };

  useEffect(() => {
    if (category !== "WEDDING") {
      setWeddingScene(null);
      return;
    }
    if (templateSlug === "wedding-blank") {
      const blankScene = createWeddingSceneFromWeddingData(weddingData, "wedding-blank");
      setWeddingScene(blankScene);
      categoryDataRef.current = {
        ...categoryDataRef.current,
        canvasDocument: blankScene,
      };
      return;
    }
    const isComponentTemplate =
      templateSlug === "wedding-royal-crimson-velvet" ||
      templateSlug === "wedding-gold-cream-luxury" ||
      templateSlug === "wedding-nha-co-hy" ||
      templateSlug === "wedding-sage-garden-glass";

    if (isComponentTemplate) {
      const componentScene = createWeddingSceneFromWeddingData(weddingData, templateSlug);
      setWeddingScene(componentScene);
      categoryDataRef.current = {
        ...categoryDataRef.current,
        canvasDocument: componentScene,
        canvasHeight: componentScene.height,
      };
      return;
    }
    let cancelled = false;
    ApiClient.request<WeddingSceneDocument>(`/templates/${encodeURIComponent(templateSlug)}/wedding-scene`)
      .then((result) => {
        if (!cancelled) {
          if (result.success && result.data) {
            const hydrated = hydrateWeddingScene(result.data, weddingData);
            setWeddingScene(hydrated);
            categoryDataRef.current = {
              ...categoryDataRef.current,
              canvasDocument: hydrated,
            };
          } else {
            const fallbackScene = createWeddingSceneFromWeddingData(weddingData, templateSlug);
            setWeddingScene(fallbackScene);
            categoryDataRef.current = {
              ...categoryDataRef.current,
              canvasDocument: fallbackScene,
            };
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          const fallbackScene = createWeddingSceneFromWeddingData(weddingData, templateSlug);
          setWeddingScene(fallbackScene);
          categoryDataRef.current = {
            ...categoryDataRef.current,
            canvasDocument: fallbackScene,
          };
        }
      });
    return () => { cancelled = true; };
  }, [category, templateSlug]);

  const [showQuickFill, setShowQuickFill] = useState(false);

  const handleApplyQuickFill = useCallback((data: QuickFillData) => {
    setWeddingData((prev) => {
      const next: WeddingDataPayload = {
        ...prev,
        groom: {
          ...prev.groom,
          fullName: data.groomName || prev.groom.fullName,
          parents: {
            fatherName: data.groomFather || prev.groom.parents?.fatherName,
            motherName: data.groomMother || prev.groom.parents?.motherName,
          },
        },
        bride: {
          ...prev.bride,
          fullName: data.brideName || prev.bride.fullName,
          parents: {
            fatherName: data.brideFather || prev.bride.parents?.fatherName,
            motherName: data.brideMother || prev.bride.parents?.motherName,
          },
        },
        coverPhotoUrl: data.photos && data.photos[0] ? data.photos[0].url : prev.coverPhotoUrl,
        events:
          data.events && data.events.length > 0
            ? data.events.map((ev, i) => {
                const hourNum = parseInt(ev.eventHour || "10", 10);
                const militaryHour = ev.eventPeriod === "PM" ? (hourNum % 12) + 12 : hourNum % 12;
                const dateStr = ev.eventDate
                  ? `${ev.eventDate}T${String(militaryHour).padStart(2, "0")}:${String(ev.eventMinute || "00").padStart(2, "0")}:00`
                  : new Date().toISOString();
                return {
                  id: `ev-${i + 1}`,
                  eventName: ev.eventName || (i === 0 ? "Lễ Vu Quy" : "Lễ Thành Hôn"),
                  eventDate: new Date(dateStr),
                  venueName: ev.address || "Tư gia",
                  address: ev.address || "",
                };
              })
            : data.eventDate
            ? [
                {
                  id: "ev-main",
                  eventName: "Lễ Thành Hôn",
                  eventDate: new Date(`${data.eventDate}T${String(data.eventHour || "10").padStart(2, "0")}:${String(data.eventMinute || "0").padStart(2, "0")}`),
                  venueName: "Trung tâm tiệc cưới",
                  address: data.address || "Tư gia",
                },
              ]
            : prev.events,
      };

      setWeddingScene((curr) => {
        if (!curr) return null;
        const hydrated = hydrateWeddingScene(curr, next);
        categoryDataRef.current = { ...categoryDataRef.current, canvasDocument: hydrated };
        return hydrated;
      });

      return next;
    });

    if (data.photos && data.photos.length > 0) {
      setCustomPhotos(
        data.photos.map((p, idx) => ({
          id: p.id || `photo-${idx}`,
          url: p.url,
          caption: p.caption,
          isCover: idx === 0,
        }))
      );
    }
  }, []);

  // ── WEDDING PROFILE INTEGRATION (TÙY CHỌN MỤC ÁP DỤNG) ──
  const [showApplyProfileModal, setShowApplyProfileModal] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveProfileSuccess, setSaveProfileSuccess] = useState(false);

  const handleApplyProfileSections = useCallback((profile: any, selectedKeys: WeddingSectionKey[], skipConfetti = false) => {
    if (!profile) return;

    setWeddingData((prev) => {
      let next: WeddingDataPayload = { ...prev };

      if (selectedKeys.includes("couple")) {
        next = {
          ...next,
          groom: {
            ...next.groom,
            fullName: profile.groomName || next.groom.fullName,
            shortName: profile.groomShort ?? next.groom.shortName,
            birthOrder: profile.groomBirthOrder ?? next.groom.birthOrder,
            phone: profile.groomPhone ?? next.groom.phone,
            address: profile.groomAddress ?? next.groom.address,
          },
          bride: {
            ...next.bride,
            fullName: profile.brideName || next.bride.fullName,
            shortName: profile.brideShort ?? next.bride.shortName,
            birthOrder: profile.brideBirthOrder ?? next.bride.birthOrder,
            phone: profile.bridePhone ?? next.bride.phone,
            address: profile.brideAddress ?? next.bride.address,
          },
          isReverseOrder: profile.isReverseOrder !== undefined ? profile.isReverseOrder : next.isReverseOrder,
        };
      }

      if (selectedKeys.includes("parents")) {
        next = {
          ...next,
          groom: {
            ...next.groom,
            parents: {
              fatherName: profile.groomFather ?? next.groom.parents?.fatherName,
              motherName: profile.groomMother ?? next.groom.parents?.motherName,
            },
          },
          bride: {
            ...next.bride,
            parents: {
              fatherName: profile.brideFather ?? next.bride.parents?.fatherName,
              motherName: profile.brideMother ?? next.bride.parents?.motherName,
            },
          },
        };
      }

      if (selectedKeys.includes("datetime_venue") || selectedKeys.includes("schedule")) {
        if (profile.events && Array.isArray(profile.events) && profile.events.length > 0) {
          next = {
            ...next,
            events: profile.events.map((ev: any, idx: number) => ({
              id: ev.id || `ev-${idx + 1}`,
              eventName: ev.eventName || "Lễ cưới",
              eventDate: ev.eventDate ? new Date(ev.eventDate) : new Date(),
              venueName: ev.venueName || "Tư gia",
              address: ev.address || "",
            })),
          };
        } else if (profile.eventDate) {
          next = {
            ...next,
            events: [
              {
                id: "ev-main",
                eventName: "Lễ Thành Hôn",
                eventDate: new Date(profile.eventDate),
                venueName: "Trung tâm tiệc cưới",
                address: profile.address || "Tư gia",
              },
            ],
          };
        }
      }

      if (selectedKeys.includes("loveStory")) {
        if (profile.loveStory && Array.isArray(profile.loveStory)) {
          next = { ...next, loveStory: profile.loveStory };
        }
      }

      if (selectedKeys.includes("banking")) {
        const gBank = profile.bankCodeGroom || profile.bankGroom?.bankCode;
        const gNum = profile.accNumGroom || profile.bankGroom?.accountNumber;
        const gName = profile.accNameGroom || profile.bankGroom?.accountName;
        const bBank = profile.bankCodeBride || profile.bankBride?.bankCode;
        const bNum = profile.accNumBride || profile.bankBride?.accountNumber;
        const bName = profile.accNameBride || profile.bankBride?.accountName;

        next = {
          ...next,
          bankCodeGroom: gBank ?? (next as any).bankCodeGroom,
          accNumGroom: gNum ?? (next as any).accNumGroom,
          accNameGroom: gName ?? (next as any).accNameGroom,
          bankCodeBride: bBank ?? (next as any).bankCodeBride,
          accNumBride: bNum ?? (next as any).accNumBride,
          accNameBride: bName ?? (next as any).accNameBride,
        } as any;
      }

      if (selectedKeys.includes("music") && profile.videoUrl !== undefined) {
        next = { ...next, videoUrl: profile.videoUrl } as any;
      }

      // Rehydrate canvas scene with new profile data
      setWeddingScene((curr) => {
        if (!curr) return null;
        const hydrated = hydrateWeddingScene(curr, next);
        categoryDataRef.current = { ...categoryDataRef.current, canvasDocument: hydrated };
        return hydrated;
      });

      return next;
    });

    if (selectedKeys.includes("greeting") && profile.greetingMessage) {
      setGreetingMessage(profile.greetingMessage);
    }

    if (selectedKeys.includes("photos") && profile.photos && Array.isArray(profile.photos) && profile.photos.length > 0) {
      setCustomPhotos(
        profile.photos.map((p: any, idx: number) => ({
          id: p.id || `ph-${idx}`,
          url: p.url,
          caption: p.caption,
          isCover: p.isCover || idx === 0,
        }))
      );
    }

    if (selectedKeys.includes("music") && (profile.selectedMusicSrc || profile.musicUrl)) {
      setMusicUrl(profile.selectedMusicSrc || profile.musicUrl);
    }

    if (selectedKeys.includes("theme")) {
      if (profile.templateSlug) setTemplateSlug(profile.templateSlug);
      if (profile.primaryColor) setPrimaryColor(profile.primaryColor);
      if (profile.openingEffect) setOpeningEffect(profile.openingEffect);
    }

    if (!skipConfetti) {
      confetti({ particleCount: 45, spread: 60, origin: { y: 0.3 } });
    }
  }, []);

  // Tự động tải Wedding Profile của người dùng khi tạo thiệp mới (Phương án D)
  useEffect(() => {
    let cancelled = false;
    ApiClient.request<{ weddingProfile?: any }>("/user/wedding-profile")
      .then((res) => {
        if (!cancelled && res.success && res.data) {
          const profile = (res.data as any).weddingProfile || res.data;
          if (profile && (profile.groomName || profile.brideName)) {
            const allKeys: WeddingSectionKey[] = ["couple", "parents", "datetime_venue", "greeting", "loveStory", "photos", "banking", "music"];
            handleApplyProfileSections(profile, allKeys, true);
          }
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [handleApplyProfileSections]);

  const handleSaveToProfile = async () => {
    setSavingProfile(true);
    setSaveProfileSuccess(false);
    try {
      const payload = {
        templateSlug,
        primaryColor,
        openingEffect,
        groomName: weddingData.groom.fullName,
        groomShort: weddingData.groom.shortName,
        groomBirthOrder: weddingData.groom.birthOrder,
        groomFather: weddingData.groom.parents?.fatherName,
        groomMother: weddingData.groom.parents?.motherName,
        groomPhone: weddingData.groom.phone,
        groomAddress: weddingData.groom.address,
        brideName: weddingData.bride.fullName,
        brideShort: weddingData.bride.shortName,
        brideBirthOrder: weddingData.bride.birthOrder,
        brideFather: weddingData.bride.parents?.fatherName,
        brideMother: weddingData.bride.parents?.motherName,
        bridePhone: weddingData.bride.phone,
        brideAddress: weddingData.bride.address,
        isReverseOrder: weddingData.isReverseOrder,
        greetingMessage,
        loveStory: weddingData.loveStory,
        events: weddingData.events,
        photos: customPhotos,
        bankCodeGroom: (weddingData as any).bankCodeGroom,
        accNumGroom: (weddingData as any).accNumGroom,
        accNameGroom: (weddingData as any).accNameGroom,
        bankCodeBride: (weddingData as any).bankCodeBride,
        accNumBride: (weddingData as any).accNumBride,
        accNameBride: (weddingData as any).accNameBride,
        selectedMusicSrc: musicUrl,
        videoUrl: (weddingData as any).videoUrl,
      };

      const res = await ApiClient.request("/user/wedding-profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      if (res.success) {
        setSaveProfileSuccess(true);
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.2 } });
        setTimeout(() => setSaveProfileSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Save profile error:", err);
    } finally {
      setSavingProfile(false);
    }
  };

  // Chuyển Category
  const handleCategoryChange = (newCat: CardCategory) => {
    setCategory(newCat);
    if (newCat === "WEDDING") {
      handleTemplateChange("wedding-heritage-crimson-gold");
    } else if (newCat === "BIRTHDAY") {
      handleTemplateChange("birthday-glow-party");
    } else {
      handleTemplateChange("newborn-little-prince");
    }
  };

  // Chuyển Template Slug: Tự động đổ dữ liệu chữ, ảnh, nhạc, màu sắc của mẫu đó
  const handleTemplateChange = (slugKey: string) => {
    setTemplateSlug(slugKey);
    if (slugKey === "wedding-blank") {
      setPrimaryColor("#2A2A2A");
      setFontFamily("Playfair Display");
      setGreetingMessage("");
      const blankScene = createWeddingSceneFromWeddingData(weddingData, "wedding-blank");
      setWeddingScene(blankScene);
      return;
    }
    const demoCard = DEMO_TEMPLATES_MAP[slugKey];
    if (demoCard) {
      setPrimaryColor(demoCard.primaryColor || "#8B1E2D");
      setFontFamily(demoCard.fontFamily || "Playfair Display");
      setMusicUrl(demoCard.musicUrl || "/music/le-duong.mp3");
      setGreetingMessage(demoCard.greetingMessage || "");
      if (demoCard.fallingEffect) setFallingEffect(demoCard.fallingEffect);
      if (demoCard.cardCategory === "WEDDING") {
        setWeddingData(demoCard.categoryData as WeddingDataPayload);
      } else if (demoCard.cardCategory === "BIRTHDAY") {
        setBirthdayData(demoCard.categoryData as BirthdayDataPayload);
      } else if (demoCard.cardCategory === "NEWBORN") {
        setNewbornData(demoCard.categoryData as NewbornDataPayload);
      }
      if (demoCard.photos && demoCard.photos.length > 0) {
        setCustomPhotos(demoCard.photos);
      }
      const isComponent =
        slugKey === "wedding-royal-crimson-velvet" ||
        slugKey === "wedding-gold-cream-luxury" ||
        slugKey === "wedding-nha-co-hy" ||
        slugKey === "wedding-sage-garden-glass";
      if (isComponent) {
        const compScene = createWeddingSceneFromWeddingData(
          demoCard.categoryData as WeddingDataPayload,
          slugKey
        );
        setWeddingScene(compScene);
        categoryDataRef.current = {
          ...demoCard.categoryData,
          canvasDocument: compScene,
          canvasHeight: compScene.height,
        };
      }
    } else {
      const cfg = TEMPLATE_CONFIGS[slugKey];
      if (cfg) {
        setPrimaryColor(cfg.defaultPrimaryColor);
        setFontFamily(cfg.defaultFontFamily);
      }
    }
  };

  // Construct draft preview object
  const previewCard: CardDetail = {
    id: "draft-new-card",
    slug,
    cardCategory: category,
    template: { slug: templateSlug },
    status: "ACTIVE",
    openingEffect: "NONE", // Tắt mở phong bì trong preview để xem trực tiếp
    fallingEffect,
    isAutoPlay: true,
    primaryColor,
    fontFamily,
    musicUrl,
    greetingMessage,
    events:
      category === "WEDDING"
        ? (weddingData.events || []).map((e) => ({ ...e, eventDate: new Date(e.eventDate) }))
        : category === "BIRTHDAY"
        ? (birthdayData.events || []).map((e) => ({ ...e, eventDate: new Date(e.eventDate) }))
        : (newbornData.events || []).map((e) => ({ ...e, eventDate: new Date(e.eventDate) })),
    photos: customPhotos,
    categoryData: {
      ...categoryDataRef.current,
      ...(category === "WEDDING" ? weddingData : category === "BIRTHDAY" ? birthdayData : newbornData),
      photos: customPhotos,
      coverPhotoUrl: (customPhotos.find((p) => p.isCover)?.url || customPhotos[0]?.url) || categoryDataRef.current?.coverPhotoUrl || (category === "WEDDING" ? weddingData.coverPhotoUrl : undefined),
      album3d: categoryDataRef.current?.album3d || (weddingData as any)?.album3d,
      ...(category === "WEDDING" && weddingScene ? { canvasDocument: weddingScene } : {}),
      canvasWidth: 390,
      canvasHeight:
        categoryDataRef.current?.canvasHeight ??
        (category === "WEDDING"
          ? (weddingScene?.height ? weddingScene.height + 750 : undefined) ||
            (templateSlug === "wedding-royal-crimson-velvet"
              ? 6250
              : templateSlug === "wedding-nha-co-hy"
              ? 5950
              : templateSlug === "wedding-sage-garden-glass"
              ? 5550
              : (weddingData.canvasHeight ?? 5388) + 750)
          : (category === "BIRTHDAY" ? birthdayData : newbornData).canvasHeight ?? 1200),
    } as CardDetail["categoryData"],
  };

  // Xử lý khi người dùng chỉnh sửa trên Visual Card Editor
  const handleVisualDraftChange = (next: CardDetail) => {
    categoryDataRef.current = (next.categoryData as Record<string, any>) || {};

    if (next.primaryColor) setPrimaryColor(next.primaryColor);
    if (next.fontFamily) setFontFamily(next.fontFamily);
    if (next.greetingMessage !== undefined) setGreetingMessage(next.greetingMessage || "");
    if (next.openingEffect) setOpeningEffect(next.openingEffect);
    if (next.fallingEffect) setFallingEffect(next.fallingEffect);
    if (next.musicUrl !== undefined) setMusicUrl(next.musicUrl || "");
    if (next.photos) setCustomPhotos(next.photos);

    const catData = next.categoryData as any;
    if (catData) {
      if (category === "WEDDING") {
        setWeddingData((prev) => ({
          ...prev,
          ...catData,
          groom: { ...prev.groom, ...(catData.groom || {}) },
          bride: { ...prev.bride, ...(catData.bride || {}) },
        }));
        if (catData.canvasDocument) {
          setWeddingScene(catData.canvasDocument);
        }
      } else if (category === "BIRTHDAY") {
        setBirthdayData(catData);
      } else if (category === "NEWBORN") {
        setNewbornData(catData);
      }
    }
  };

  // Lưu và Xuất Bản Thiệp
  const handlePublish = async () => {
    if (!user) {
      // Đánh dấu đang chờ xuất bản, sau khi login sẽ tự động gọi lại
      pendingPublishRef.current = true;
      openAuthModal("login");
      return;
    }

    setSaving(true);
    setErrorMsg("");

    try {
      const activeEvents =
        category === "WEDDING"
          ? (weddingData.events || []).map((e) => ({
              eventName: e.eventName,
              eventDate: new Date(e.eventDate).toISOString(),
              venueName: e.venueName,
              address: e.address,
            }))
          : category === "BIRTHDAY"
          ? (birthdayData.events || []).map((e) => ({
              eventName: e.eventName,
              eventDate: new Date(e.eventDate).toISOString(),
              venueName: e.venueName,
              address: e.address,
            }))
          : (newbornData.events || []).map((e) => ({
              eventName: e.eventName,
              eventDate: new Date(e.eventDate).toISOString(),
              venueName: e.venueName,
              address: e.address,
            }));

      const rawActivePhotos = customPhotos
        .filter((p) => Boolean(p.url && p.url.trim().length > 0))
        .map((p, idx) => ({
          id: p.id?.startsWith("local-") || p.id?.startsWith("photo-") ? undefined : p.id || undefined,
          url: p.url,
          thumbUrl: p.thumbUrl || undefined,
          caption: p.caption?.trim() || undefined,
          isCover: p.isCover ?? idx === 0,
        }));

      const rawPayloadData = {
        ...categoryDataRef.current,
        ...(category === "WEDDING" ? weddingData : category === "BIRTHDAY" ? birthdayData : newbornData),
        album3d: categoryDataRef.current?.album3d || (weddingData as any)?.album3d,
        ...(category === "WEDDING" && weddingScene ? { canvasDocument: weddingScene } : {}),
        canvasWidth: 390,
        canvasHeight: categoryDataRef.current?.canvasHeight ?? (category === "WEDDING" ? weddingData : category === "BIRTHDAY" ? birthdayData : newbornData).canvasHeight ?? 1200,
      };

      // Tự động tải lên máy chủ mọi ảnh cục bộ (data:image/ hoặc blob:) đã thêm/thay trước khi tạo thiệp
      const { photos: activePhotos, data: payloadData } = await ensureUploadedImagesInPayload({
        photos: rawActivePhotos,
        data: rawPayloadData,
      });

      const payload = {
        slug,
        templateSlug,
        openingEffect,
        fallingEffect,
        primaryColor,
        fontFamily,
        musicUrl,
        isAutoPlay: true,
        greetingMessage,
        photos: activePhotos,
        events: activeEvents,
        data: payloadData,
      };

      const res = await ApiClient.request<{ id: string; slug: string }>("/cards", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(payload),
      });

      setSaving(false);

      if (res.success && res.data) {
        // Tự động kích hoạt xuất bản thiệp ngay khi tạo thành công
        await ApiClient.request(`/cards/${res.data.id}/publish`, {
          method: "PATCH",
        });

        setSaveSuccess(true);
        confetti({ particleCount: 80, spread: 80, origin: { y: 0.5 }, colors: ["#BE944E", "#D4AF37", "#FFFFFF"] });
        setTimeout(() => {
          router.push(`/dashboard/cards/${res.data!.id}/guests`);
        }, 1200);
      } else {
        setErrorMsg(res.error || "Không thể khởi tạo thiệp. Vui lòng thử lại!");
      }
    } catch (err: any) {
      setSaving(false);
      setErrorMsg(err.message || "Đã xảy ra lỗi kết nối");
    }
  };

  // Smart Auth Gate: Khi user đăng nhập thành công sau khi đã bấm "Xuất bản",
  // tự động tiếp tục gọi handlePublish mà không mất dữ liệu đang sửa.
  useEffect(() => {
    if (user && pendingPublishRef.current) {
      pendingPublishRef.current = false;
      handlePublish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const templatesForCategory = Object.values(TEMPLATE_CONFIGS).filter(
    (t) => t.category === category && !t.label.includes("(Legacy)")
  );

  return (
    <div className="h-screen w-full bg-stone-100 text-stone-900 flex flex-col overflow-hidden">
      {/* ───────────────────────────────────────────────────────────── */}
      {/* TOP COMPACT HEADER BAR                                        */}
      {/* ───────────────────────────────────────────────────────────── */}
      {/* ───────────────────────────────────────────────────────────── */}
      {/* TOP RESPONSIVE HEADER BAR (OPTIMIZED FOR MOBILE & DESKTOP)   */}
      {/* ───────────────────────────────────────────────────────────── */}
      <header className="bg-white/95 border-b border-stone-200 sticky top-0 z-40 backdrop-blur-md shadow-2xs">
        {/* ROW 1: BRAND TITLE & PRIMARY ACTION */}
        <div className="px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/dashboard/cards"
              className="p-2 -ml-1 rounded-xl text-stone-600 hover:text-stone-950 hover:bg-stone-100 transition cursor-pointer shrink-0"
              title="Quay lại danh sách"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold font-serif text-stone-900 flex items-center gap-1.5 truncate">
                <span className="truncate">Trình Tạo Thiệp</span>
                <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-sans font-bold border border-amber-200/80">
                  Visual Studio
                </span>
              </h1>
            </div>
          </div>

          {category === "WEDDING" && (
            <div className="flex items-center gap-1.5 relative">
              {/* Always visible: Chọn Mẫu */}
              <button
                type="button"
                onClick={() => setShowChoiceModal(true)}
                className="min-h-9 px-2.5 sm:px-4 py-2 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
                title="Chọn mẫu thiết kế"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-amber-600" />
                <span className="hidden sm:inline">Chọn Mẫu</span>
                <span className="sm:hidden">Mẫu</span>
              </button>

              {/* Desktop: show all buttons */}
              <button
                type="button"
                onClick={() => handleTemplateChange("wedding-blank")}
                className={`hidden md:flex min-h-9 px-3 py-2 rounded-xl border text-xs font-semibold transition items-center gap-1.5 cursor-pointer shadow-2xs shrink-0 ${
                  templateSlug === "wedding-blank"
                    ? "bg-stone-900 border-stone-800 text-white font-bold"
                    : "border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                }`}
                title="Mẫu Trắng Sáng Tạo"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Mẫu Trắng</span>
              </button>

              <button
                type="button"
                onClick={() => setShowApplyProfileModal(true)}
                className="hidden md:flex min-h-9 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
                title="Lấy dữ liệu từ Hồ Sơ Cưới"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Từ Hồ Sơ</span>
              </button>

              <button
                type="button"
                onClick={() => setShowQuickFill(true)}
                className="hidden md:flex min-h-9 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
              >
                <span>Điền Nhanh</span>
              </button>

              {/* Mobile: "..." overflow menu */}
              <div className="relative md:hidden">
                <button
                  type="button"
                  onClick={() => setShowMobileMenu(!showMobileMenu)}
                  className="min-h-9 w-9 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 flex items-center justify-center cursor-pointer shadow-2xs"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {showMobileMenu && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowMobileMenu(false)} />
                    <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-2xl border border-stone-200 shadow-xl z-40 overflow-hidden py-1">
                      <button
                        type="button"
                        onClick={() => { handleTemplateChange("wedding-blank"); setShowMobileMenu(false); }}
                        className={`w-full flex items-center gap-2.5 px-4 py-3 text-xs font-semibold text-left transition cursor-pointer ${templateSlug === "wedding-blank" ? "bg-stone-100 text-stone-900 font-bold" : "text-stone-700 hover:bg-stone-50"}`}
                      >
                        <FilePlus2 className="w-4 h-4 text-stone-500" />
                        <span>Mẫu Trắng Sáng Tạo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowApplyProfileModal(true); setShowMobileMenu(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 text-left transition cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-amber-600" />
                        <span>Lấy từ Hồ Sơ Cưới</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowQuickFill(true); setShowMobileMenu(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 text-left transition cursor-pointer"
                      >
                        <span className="w-4 h-4 text-center text-stone-500">⚡</span>
                        <span>Điền Nhanh Thông Tin</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}


          <div className="flex items-center gap-2">
            {/* ACTION 1: XEM TRƯỚC THIỆP THỰC TẾ TRƯỚC KHI XUẤT BẢN */}
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="min-h-10 px-3 sm:px-4 py-2 rounded-xl border border-amber-300 bg-amber-50/90 hover:bg-amber-100 text-amber-950 text-xs font-bold shadow-2xs active:scale-95 transition cursor-pointer flex items-center gap-1.5 shrink-0"
              title="Xem trước thiệp cưới thực tế như khách mời trên điện thoại, máy tính trước khi xuất bản"
            >
              <Eye className="w-4 h-4 text-amber-700" />
              <span className="hidden sm:inline">Xem Trước</span>
              <span className="sm:hidden">Xem</span>
            </button>

            {/* PRIMARY ACTION: XUẤT BẢN THIỆP */}
            <button
              type="button"
              onClick={handlePublish}
              disabled={saving || saveSuccess}
              className="min-h-10 px-3.5 sm:px-5 py-2 rounded-xl bg-gradient-to-r from-[#BE944E] to-[#D4AF37] hover:from-[#A88240] hover:to-[#BE944E] text-white text-xs font-bold shadow-md active:scale-95 transition cursor-pointer flex items-center gap-1.5 shrink-0 disabled:opacity-50"
            >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="hidden xs:inline">Đang Khởi Tạo...</span>
                <span className="xs:hidden">Lưu...</span>
              </>
            ) : saveSuccess ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                <span>Đã Xuất Bản!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Xuất Bản Thiệp</span>
              </>
            )}
          </button>
          </div>
        </div>

        {/* ROW 2: HORIZONTAL SWIPEABLE BAR (CATEGORIES + TEMPLATES) */}
        <div className="relative border-t border-stone-100 bg-stone-50/60">
          <div className="px-3 sm:px-6 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {/* CATEGORY SWITCHER */}
            <div className="flex items-center gap-1 shrink-0 p-0.5 bg-stone-200/70 rounded-xl border border-stone-200/80">
              <button
                type="button"
                onClick={() => handleCategoryChange("WEDDING")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  category === "WEDDING"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-950"
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${category === "WEDDING" ? "text-rose-500 fill-rose-500/20" : "text-stone-400"}`} />
                <span>Thiệp Cưới</span>
              </button>
              <button
                type="button"
                onClick={() => handleCategoryChange("BIRTHDAY")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  category === "BIRTHDAY"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-950"
                }`}
              >
                <Cake className={`w-3.5 h-3.5 ${category === "BIRTHDAY" ? "text-amber-500 fill-amber-500/20" : "text-stone-400"}`} />
                <span>Sinh Nhật</span>
              </button>
              <button
                type="button"
                onClick={() => handleCategoryChange("NEWBORN")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  category === "NEWBORN"
                    ? "bg-white text-stone-900 shadow-xs"
                    : "text-stone-600 hover:text-stone-950"
                }`}
              >
                <Baby className={`w-3.5 h-3.5 ${category === "NEWBORN" ? "text-sky-500 fill-sky-500/20" : "text-stone-400"}`} />
                <span>Đầy Tháng</span>
              </button>
            </div>

            <div className="h-5 w-px bg-stone-300/80 shrink-0" />

            {/* TEMPLATE PRESET SELECTOR (TOUCH HORIZONTAL SCROLL) */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] text-stone-500 font-medium shrink-0">Mẫu:</span>
              {templatesForCategory.map((tpl) => (
                <button
                  key={tpl.slug}
                  type="button"
                  onClick={() => handleTemplateChange(tpl.slug)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer border shrink-0 min-h-[34px] flex items-center ${
                    templateSlug === tpl.slug
                      ? "bg-amber-50 border-amber-400 text-amber-900 font-bold shadow-2xs"
                      : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>
          {/* Subtle gradient right fade to indicate scrollable items */}
          <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-stone-50 to-transparent pointer-events-none md:hidden" />
        </div>
      </header>

      {/* DRAFT RESTORE BANNER */}
      {hasDraftBanner && (
        <div className="bg-amber-50/95 border-b border-amber-200 px-4 py-2 flex items-center justify-between gap-3 text-xs text-amber-950 animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="truncate">
              Bạn có bản thảo thiệp chưa lưu từ phiên làm việc trước.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={restoreDraft}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shadow-xs cursor-pointer transition"
            >
              Khôi Phục
            </button>
            <button
              type="button"
              onClick={dismissDraft}
              className="p-1 rounded-md text-stone-400 hover:text-stone-700 cursor-pointer transition"
              title="Bỏ qua bản thảo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ERROR BANNER */}
      {errorMsg && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 text-center text-xs text-rose-700 font-medium">
          {errorMsg}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MAIN VISUAL CANVAS WORKSPACE (DRAG & DROP, MOVEABLE ELEMENTS) */}
      {/* ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 w-full overflow-hidden">
        <VisualCardEditor
          templateSlug={templateSlug}
          draft={previewCard}
          onDraftChange={handleVisualDraftChange}
          isVip={false}
          showTopBar={false}
        >
          {category === "WEDDING" && (
            <WeddingView card={previewCard} templateSlug={templateSlug} isPreview={true} />
          )}
          {category === "BIRTHDAY" && (
            <BirthdayView card={previewCard} templateSlug={templateSlug} isPreview={true} />
          )}
          {category === "NEWBORN" && (
            <NewbornView card={previewCard} templateSlug={templateSlug} isPreview={true} />
          )}
        </VisualCardEditor>
      </main>

      {/* ── QUICK FILL MODAL ── */}
      <QuickFillModal
        isOpen={showQuickFill}
        onClose={() => setShowQuickFill(false)}
        onApply={handleApplyQuickFill}
        initialData={{
          groomName: weddingData.groom.fullName,
          groomFather: weddingData.groom.parents?.fatherName,
          groomMother: weddingData.groom.parents?.motherName,
          brideName: weddingData.bride.fullName,
          brideFather: weddingData.bride.parents?.fatherName,
          brideMother: weddingData.bride.parents?.motherName,
          eventDate: weddingData.events?.[0]?.eventDate
            ? new Date(weddingData.events[0].eventDate).toISOString().slice(0, 10)
            : "",
          address: weddingData.events?.[0]?.address || "",
          photos: customPhotos.map((p, idx) => ({ id: p.id || `photo-${idx}`, url: p.url, caption: p.caption })),
        }}
      />

      {/* ── SELECTIVE WEDDING PROFILE MODAL (TÙY CHỌN MỤC ÁP DỤNG) ── */}
      <ApplyProfileModal
        isOpen={showApplyProfileModal}
        onClose={() => setShowApplyProfileModal(false)}
        onApply={handleApplyProfileSections}
      />

      {/* ── CREATE MODE CHOICE MODAL (MẪU TRẮNG VS 9 MẪU CÓ SẴN) ── */}
      <CreateModeChoiceModal
        isOpen={showChoiceModal}
        onClose={() => setShowChoiceModal(false)}
        onSelectBlank={() => handleTemplateChange("wedding-blank")}
        onSelectPreset={(slug) => handleTemplateChange(slug)}
        currentTemplateSlug={templateSlug}
      />

      {/* ── MODAL XEM TRƯỚC TRỰC TIẾP TRƯỚC KHI XUẤT BẢN ── */}
      <LiveCardPreviewModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        draft={previewCard}
        templateSlug={templateSlug}
        canvasElements={weddingScene?.elements || categoryDataRef.current?.canvasDocument?.elements || []}
        canvasHeight={categoryDataRef.current?.canvasHeight || 1200}
        canvasBackgroundColor={primaryColor}
        canvasFallingEffect={fallingEffect}
        onSave={handlePublish}
        isSaving={saving}
        saveButtonText="Xuất Bản Thiệp"
      >
        {category === "WEDDING" && (
          <WeddingView card={previewCard} templateSlug={templateSlug} isPreview={true} />
        )}
        {category === "BIRTHDAY" && (
          <BirthdayView card={previewCard} templateSlug={templateSlug} isPreview={true} />
        )}
        {category === "NEWBORN" && (
          <NewbornView card={previewCard} templateSlug={templateSlug} isPreview={true} />
        )}
      </LiveCardPreviewModal>
    </div>
  );
}
