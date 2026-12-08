"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { CardCategory, CardDetail, EventItem, PhotoItem, WeddingDataPayload, CardElementAnimationsConfig, OpeningEffectType } from "@/types/card.types";
import { WeddingView } from "@/components/wedding/WeddingView";
import { BirthdayView } from "@/components/birthday/BirthdayView";
import { NewbornView } from "@/components/newborn/NewbornView";
import { VisualCardEditor } from "@/components/editor/VisualCardEditor";
import { ApiClient } from "@/lib/api";
import { uploadSingleImage, ensureUploadedImagesInPayload } from "@/lib/image-upload";
import { QuickFillModal, QuickFillData } from "@/components/card/QuickFillModal";
import { ApplyProfileModal, WeddingSectionKey } from "@/components/card/ApplyProfileModal";
import { WeddingAccordionForm } from "@/components/wedding/form/WeddingAccordionForm";
import { ElementAnimationsStudio } from "@/components/card/ElementAnimationsStudio";
import { LiveCardPreviewModal } from "@/components/editor/LiveCardPreviewModal";
import { Album3DManagerModal } from "@/components/card/Album3DManagerModal";
import { useAuth } from "@/context/AuthContext";
import {
  Heart,
  Cake,
  Baby,
  Sparkles,
  Smartphone,
  Tablet,
  Laptop,
  Save,
  Check,
  Plus,
  Trash2,
  Calendar,
  MapPin,
  Music,
  Play,
  Pause,
  Image as ImageIcon,
  Gift,
  Users,
  Palette,
  ArrowLeft,
  BookOpen,
  QrCode,
  Sparkle,
  Upload,
  X,
  Star,
  Eye,
  FileMusic,
  Volume2,
  RefreshCw,
  Loader2,
  Pencil,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Clock,
  Ticket,
  Plane,
  Stamp,
  Film,
} from "lucide-react";
import confetti from "canvas-confetti";

export default function EditCardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-[#BE944E] animate-spin" />
            <p className="text-sm text-stone-500 font-serif">Đang tải thiệp...</p>
          </div>
        </div>
      }
    >
      <EditCardContent />
    </Suspense>
  );
}

// ────────────────────────────────────────────────────────────────
// CONSTANTS
// ────────────────────────────────────────────────────────────────

const TEMPLATE_PRESETS = [
  {
    id: "wedding-blank",
    name: "Mẫu Trắng Sáng Tạo",
    category: "WEDDING",
    tag: "BLANK",
    color: "#2A2A2A",
    font: "Playfair Display",
    bg: "",
  },
  {
    id: "wedding-heritage-crimson-gold",
    name: "Á Đông Cung Đình",
    category: "WEDDING",
    tag: "TRADITION",
    color: "#8B1E2D",
    font: "Playfair Display",
    bg: "/images/demo/couple-cover.png",
  },
  {
    id: "wedding-modern-editorial-magazine",
    name: "Tạp Chí Hàn Quốc",
    category: "WEDDING",
    tag: "EDITORIAL",
    color: "#543A2C",
    font: "Inter",
    bg: "https://images.unsplash.com/photo-1519741497674-611481863552?w=600&auto=format&fit=crop",
  },
  {
    id: "wedding-sweet-editorial-romance",
    name: "Sweet Pink Lãng Mạn",
    category: "WEDDING",
    tag: "ROMANCE",
    color: "#B84A39",
    font: "Great Vibes",
    bg: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&auto=format&fit=crop",
  },
  {
    id: "wedding-crimson-wine-marsala",
    name: "Đỏ Rượu Marsala",
    category: "WEDDING",
    tag: "CLASSIC",
    color: "#6B1724",
    font: "Playfair Display",
    bg: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&auto=format&fit=crop",
  },
  {
    id: "wedding-forest-green-botanical",
    name: "Rustic Xanh Rêu",
    category: "WEDDING",
    tag: "BOTANICAL",
    color: "#3D4A34",
    font: "Outfit",
    bg: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&auto=format&fit=crop",
  },
  {
    id: "wedding-pure-lotus-heritage",
    name: "Hoa Sen Báo Hỷ",
    category: "WEDDING",
    tag: "HERITAGE",
    color: "#3B5E43",
    font: "Playfair Display",
    bg: "https://images.unsplash.com/photo-1537633552985-df8429e8048b?w=600&auto=format&fit=crop",
  },
  {
    id: "wedding-cinematic-editorial",
    name: "Điện Ảnh Lookbook",
    category: "WEDDING",
    tag: "CINEMATIC",
    color: "#1C1C1C",
    font: "Cinzel",
    bg: "https://images.unsplash.com/photo-1519741497674-611481863552?w=600&auto=format&fit=crop",
  },
  {
    id: "wedding-alpine-lake-romance",
    name: "Suối Nguồn Hồ Ngọc",
    category: "WEDDING",
    tag: "ALPINE",
    color: "#2B6B6D",
    font: "Playfair Display",
    bg: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&auto=format&fit=crop",
  },
  {
    id: "wedding-imperial-dragon-crimson",
    name: "Long Phụng Đỏ Đô",
    category: "WEDDING",
    tag: "ROYAL",
    color: "#6E1719",
    font: "Playfair Display",
    bg: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&auto=format&fit=crop",
  },
  {
    id: "wedding-nha-co-hy",
    name: "Nhà Có Hỷ (Cổ Phục)",
    category: "WEDDING",
    tag: "HERITAGE",
    color: "#B22222",
    font: "Playfair Display",
    bg: "/images/templates/cover-10-nha-co-hy.webp",
  },
  {
    id: "wedding-sage-garden-glass",
    name: "Vườn Bạch Hoa Kính Mờ",
    category: "WEDDING",
    tag: "BOTANICAL",
    color: "#3B523B",
    font: "Playfair Display",
    bg: "/images/templates/cover-11-sage-garden.webp",
  },
  {
    id: "wedding-royal-crimson-velvet",
    name: "Nhung Đỏ Hoàng Gia",
    category: "WEDDING",
    tag: "ROYAL",
    color: "#4A121A",
    font: "Playfair Display",
    bg: "/images/demo/templates/t12-royal-crimson/cover.jpg",
  },
  {
    id: "wedding-gold-cream-luxury",
    name: "Hoàng Kim Kem",
    category: "WEDDING",
    tag: "NEW",
    color: "#B88B36",
    font: "Quicksand",
    bg: "/images/demo/templates/t13-gold-cream/photo-25.webp",
  },
];

const MUSIC_OPTIONS = [
  // NHẠC CƯỚI VIỆT NAM
  { title: "Ngày Đầu Tiên", artist: "Đức Phúc", duration: "3:40", category: "VN", badge: "Hot Nhất", src: "/music/ngay-dau-tien.mp3" },
  { title: "Cưới Nhau Đi (Yes I Do)", artist: "Bùi Anh Tuấn & Hiền Hồ", duration: "3:58", category: "VN", badge: "Thánh Đường", src: "/music/cuoi-nhau-di.mp3" },
  { title: "Hơn Cả Yêu", artist: "Đức Phúc", duration: "4:05", category: "VN", badge: "Ngọt Ngào", src: "/music/hon-ca-yeu.mp3" },
  { title: "Ta Là Của Nhau", artist: "Đông Nhi & Ông Cao Thắng", duration: "3:48", category: "VN", badge: "Hạnh Phúc", src: "/music/ta-la-cua-nhau.mp3" },
  { title: "Bản Tình Ca Đầu Tiên", artist: "Duy Khoa", duration: "4:20", category: "VN", badge: "Kinh Điển", src: "/music/ban-tinh-ca-dau-tien.mp3" },
  { title: "Cơn Mưa Tình Yêu", artist: "Hà Anh Tuấn & Phương Linh", duration: "4:40", category: "VN", badge: "Song Ca", src: "/music/con-mua-tinh-yeu.mp3" },
  { title: "Nơi Này Có Anh", artist: "Sơn Tùng M-TP", duration: "4:20", category: "VN", badge: "Tươi Vui", src: "/music/noi-nay-co-anh.mp3" },
  { title: "Một Nhà", artist: "Da LAB", duration: "3:18", category: "VN", badge: "Vui Tươi", src: "/music/mot-nha.mp3" },
  { title: "Yêu Là Cưới", artist: "Phát Hồ", duration: "3:10", category: "VN", badge: "Sôi Động", src: "/music/yeu-la-cuoi.mp3" },
  { title: "Cưới Thôi", artist: "Masew x Masiu x B Ray", duration: "3:02", category: "VN", badge: "Trending", src: "/music/cuoi-thoi.mp3" },
  { title: "Xin Má Rước Dâu", artist: "Diệu Kiên", duration: "3:16", category: "VN", badge: "Rộn Ràng", src: "/music/xin-ma-ruoc-dau.mp3" },
  { title: "Chỉ Cần Có Nhau", artist: "Vũ Duy Khánh", duration: "3:50", category: "VN", badge: "Ý Nghĩa", src: "/music/chi-can-co-nhau.mp3" },
  { title: "Hôm Nay Tôi Dự Đám Cưới Cô Ấy", artist: "Khải Đăng", duration: "4:35", category: "VN", badge: "Cảm Xúc", src: "/music/hom-nay-toi-cuoi-em.mp3" },
  { title: "Người Đầu Tiên", artist: "Vũ", duration: "3:55", category: "VN", badge: "Lắng Đọng", src: "/music/nguoi-dau-tien.mp3" },
  { title: "Lễ Đường (Wedding Anthem)", artist: "Nhạc Cưới Tình Yêu", duration: "3:45", category: "VN", badge: "Yêu Thích", src: "/music/le-duong.mp3" },

  // NHẠC CƯỚI QUỐC TẾ
  { title: "Beautiful In White", artist: "Shane Filan (Westlife)", duration: "3:30", category: "INT", badge: "Hoàng Gia", src: "/music/beautiful-in-white.mp3" },
  { title: "Die With A Smile", artist: "Lady Gaga & Bruno Mars", duration: "4:11", category: "INT", badge: "Siêu Hit", src: "/music/die-with-a-smile.mp3" },
  { title: "Until I Found You", artist: "Stephen Sanchez", duration: "2:57", category: "INT", badge: "Trending", src: "/music/until-i-found-you.mp3" },
  { title: "I Do", artist: "911 Band", duration: "3:24", category: "INT", badge: "Kinh Điển", src: "/music/i-do.mp3" },
  { title: "A Thousand Years", artist: "Christina Perri", duration: "4:45", category: "INT", badge: "Bất Hủ", src: "/music/a-thousand-years.mp3" },
  { title: "Perfect", artist: "Ed Sheeran", duration: "4:23", category: "INT", badge: "Du Dương", src: "/music/perfect.mp3" },
  { title: "Marry You", artist: "Bruno Mars", duration: "3:50", category: "INT", badge: "Rộn Ràng", src: "/music/marry-you.mp3" },
  { title: "Everytime We Touch (Slow Acoustic)", artist: "Cascada Acoustic", duration: "3:16", category: "INT", badge: "Lãng Mạn", src: "/music/everytime-we-touch.mp3" },
  { title: "Like My Father", artist: "Jax", duration: "3:02", category: "INT", badge: "Ý Nghĩa", src: "/music/like-my-father.mp3" },
];

const COLOR_PRESETS = [
  { name: "Gold Hoàng Gia", hex: "#BE944E" },
  { name: "Emerald Xanh Rêu", hex: "#2D5A3B" },
  { name: "Ruby Đỏ Rượu", hex: "#8B1E2F" },
  { name: "Midnight Xanh Đêm", hex: "#1A2E40" },
  { name: "Rose Gold Hồng Cam", hex: "#D48B77" },
  { name: "Plum Tím Quý Phái", hex: "#6B3074" },
];

const EDIT_TABS = [
  { key: "theme", label: "Giao Diện", icon: Palette },
  { key: "animations", label: "Hoạt Ảnh", icon: Sparkles },
  { key: "tickets", label: "Vé Cưới & Con Dấu", icon: Ticket },
  { key: "couple", label: "Cặp Đôi", icon: Heart },
  { key: "story", label: "Câu Chuyện", icon: BookOpen },
  { key: "events", label: "Lịch Trình", icon: Calendar },
  { key: "gallery", label: "Album Ảnh", icon: ImageIcon },
  { key: "album3d", label: "Album 3D & Bìa", icon: BookOpen },
  { key: "music", label: "Nhạc Nền", icon: Music },
  { key: "banking", label: "Mừng Cưới", icon: Gift },
  { key: "rsvp", label: "RSVP", icon: Users },
] as const;

// ────────────────────────────────────────────────────────────────
// DEMO FALLBACK DATA
// ────────────────────────────────────────────────────────────────

const DEMO_CARD: CardDetail = {
  id: "demo-card-1",
  slug: "quan-va-ha-wedding",
  cardCategory: "WEDDING",
  status: "ACTIVE",
  openingEffect: "WAX_SEAL",
  fallingEffect: "PETAL",
  musicUrl: "/music/a-thousand-years.mp3",
  isAutoPlay: true,
  primaryColor: "#BE944E",
  fontFamily: "Playfair Display",
  greetingMessage:
    "Tình yêu không phải là nhìn nhau, mà là cùng nhìn về một hướng. Trân trọng kính mời bạn đến chung vui cùng chúng tôi.",
  categoryData: {
    cardCategory: "WEDDING",
    groom: {
      fullName: "Trần Minh Quân",
      shortName: "Minh Quân",
      birthOrder: "Trưởng Nam",
      parents: { fatherName: "Trần Văn Hùng", motherName: "Lê Thị Mai" },
    },
    bride: {
      fullName: "Nguyễn Thu Hà",
      shortName: "Thu Hà",
      birthOrder: "Út Nữ",
      parents: { fatherName: "Nguyễn Văn Dũng", motherName: "Phạm Thu Cúc" },
    },
    loveStory: [
      {
        title: "Lần Đầu Gặp Gỡ",
        date: "14 . 02 . 2022",
        description: "Một chiều mưa cà phê tại góc phố quen, ánh mắt chạm nhau mở đầu cho bản tình ca.",
        imageUrl: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&auto=format&fit=crop",
      },
      {
        title: "Lời Hẹn Ước Dưới Hoàng Hôn",
        date: "24 . 12 . 2024",
        description: "Chuyến đi Đà Lạt mộng mơ và chiếc nhẫn cầu hôn đong đầy lời hứa trăm năm.",
        imageUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?w=600&auto=format&fit=crop",
      },
    ],
    events: [],
  },
  bankingPrimary: { bankCode: "MB", accountNumber: "0988888888", accountName: "TRAN MINH QUAN" },
  bankingSecondary: { bankCode: "VCB", accountNumber: "9988776655", accountName: "NGUYEN THU HA" },
  events: [
    {
      id: "event-1",
      eventName: "Lễ Vu Quy (Nhà Gái)",
      eventDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      lunarDate: "Ngày 15 Tháng 09 Năm Bính Ngọ",
      venueName: "Tư Gia Nhà Gái",
      address: "123 Điện Biên Phủ, Phường Đa Kao, Quận 1, TP. Hồ Chí Minh",
      mapUrl: "https://maps.google.com",
    },
    {
      id: "event-2",
      eventName: "Lễ Thành Hôn & Tiệc Cưới",
      eventDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      lunarDate: "Ngày 16 Tháng 09 Năm Bính Ngọ",
      venueName: "GEM Center - Sảnh Grand Ballroom",
      address: "Số 8 Nguyễn Bỉnh Khiêm, Đa Kao, Quận 1, TP. Hồ Chí Minh",
      mapUrl: "https://maps.google.com",
    },
  ],
  photos: [
    { id: "p-1", url: "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&auto=format&fit=crop", caption: "Khoảnh khắc lãng mạn", isCover: true },
    { id: "p-2", url: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&auto=format&fit=crop", caption: "Nụ cười hạnh phúc" },
    { id: "p-3", url: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=800&auto=format&fit=crop", caption: "Ánh nhìn yêu thương" },
  ],
};

// ────────────────────────────────────────────────────────────────
// TYPES
// ────────────────────────────────────────────────────────────────

interface UploadedMusic {
  name: string;
  src: string; // objectURL or real URL
  duration?: string;
  isLocal?: boolean; // true = objectURL, not yet saved to server
}

// ────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ────────────────────────────────────────────────────────────────

function EditCardContent() {
  const params = useParams();
  const router = useRouter();
  const cardId = params.cardId as string;

  // Loading state
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  // Active tab & device preview
  const [activeTab, setActiveTab] = useState<(typeof EDIT_TABS)[number]["key"]>("theme");
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");
  const [mobileViewMode, setMobileViewMode] = useState<"edit" | "preview">("edit");
  const [showFullscreenPreviewModal, setShowFullscreenPreviewModal] = useState(false);
  const [showFormAlbum3DModal, setShowFormAlbum3DModal] = useState(false);
  const [formAlbum3DTab, setFormAlbum3DTab] = useState<"frontCover" | "backCover" | "drive">("backCover");
  const [album3DUpdateTick, setAlbum3DUpdateTick] = useState(0);
  const currentTabIndex = EDIT_TABS.findIndex((t) => t.key === activeTab);

  const editorModeRef = useRef<"canvas" | "form">("canvas");

  // Lắng nghe sự kiện mở modal Album 3D từ các thành phần con khi ở chế độ biểu mẫu
  useEffect(() => {
    const handleOpen = (e: Event) => {
      // Khi ở chế độ Canvas WYSIWYG, VisualCardEditor sẽ xử lý modal riêng để tránh mở đúp 2 modal
      if (editorModeRef.current === "canvas") return;
      const ce = e as CustomEvent<{ tab?: "frontCover" | "backCover" | "drive" }>;
      if (ce.detail?.tab) {
        setFormAlbum3DTab(ce.detail.tab);
      } else {
        setFormAlbum3DTab("backCover");
      }
      setShowFormAlbum3DModal(true);
    };
    window.addEventListener("open-album-3d-editor", handleOpen);
    return () => window.removeEventListener("open-album-3d-editor", handleOpen);
  }, []);

  // ── Base config ──
  const [category, setCategory] = useState<CardCategory>("WEDDING");
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATE_PRESETS[0].id);
  const [slug, setSlug] = useState("");
  const [templateSlug, setTemplateSlug] = useState("wedding-minimalist-gold");
  const [isVipExperience, setIsVipExperience] = useState(false);
  const [allowMusicUpload, setAllowMusicUpload] = useState(true);
  const [primaryColor, setPrimaryColor] = useState("#BE944E");
  const [fontFamily, setFontFamily] = useState("Playfair Display");
  const [openingEffect, setOpeningEffect] = useState<OpeningEffectType>("WAX_SEAL");
  const [fallingEffect, setFallingEffect] = useState<"PETAL" | "HEART" | "SNOW" | "CONFETTI" | "BALLOON" | "NONE">(
    "PETAL"
  );
  const [greetingMessage, setGreetingMessage] = useState("");
  const [elementAnimations, setElementAnimations] = useState<CardElementAnimationsConfig>({
    headerTitleMotion: "shimmer",
    photoMotion: "living-kenburns",
    scrollRevealStyle: "staggered-fade-up",
    quoteBoxStyle: "floating-glow",
    reduceMotionOnMobile: true,
  });

  // ── Wedding couple ──
  const [groomName, setGroomName] = useState("");
  const [groomShort, setGroomShort] = useState("");
  const [groomFather, setGroomFather] = useState("");
  const [groomMother, setGroomMother] = useState("");
  const [groomBirthOrder, setGroomBirthOrder] = useState("");
  const [groomAvatar, setGroomAvatar] = useState("");
  const [brideName, setBrideName] = useState("");
  const [brideShort, setBrideShort] = useState("");
  const [brideFather, setBrideFather] = useState("");
  const [brideMother, setBrideMother] = useState("");
  const [brideBirthOrder, setBrideBirthOrder] = useState("");
  const [brideAvatar, setBrideAvatar] = useState("");
  const [bridePhone, setBridePhone] = useState("");
  const [brideAddress, setBrideAddress] = useState("");
  const [groomPhone, setGroomPhone] = useState("");
  const [groomAddress, setGroomAddress] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [headerSubtitle, setHeaderSubtitle] = useState("");
  const [headerDate, setHeaderDate] = useState("");
  const [isReverseOrder, setIsReverseOrder] = useState(false);
  const [coverPhotoUrl, setCoverPhotoUrl] = useState("");
  const [showQuickFill, setShowQuickFill] = useState(false);

  // ── Editor Mode ("canvas" = WYSIWYG Visual Studio mặc định, "form" = Biểu Mẫu 2 cột) ──
  const [editorMode, setEditorMode] = useState<"canvas" | "form">("canvas");
  useEffect(() => {
    editorModeRef.current = editorMode;
  }, [editorMode]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // ── Timeline events (Lịch trình tiệc cưới chi tiết) ──
  const [timelineEvents, setTimelineEvents] = useState<
    Array<{ time: string; title: string; icon?: string }>
  >([
    { time: "17:30", title: "Đón khách", icon: "welcome" },
    { time: "18:30", title: "Khai tiệc", icon: "cake" },
    { time: "18:45", title: "Rót rượu, cắt bánh", icon: "champagne" },
    { time: "19:00", title: "Phục vụ món chính", icon: "dinner" },
    { time: "21:00", title: "Kết thúc tiệc", icon: "farewell" },
  ]);

  // ── Love story ──
  const [loveStory, setLoveStory] = useState<
    { title: string; date: string; description?: string; imageUrl?: string }[]
  >([]);

  // ── Birthday / Newborn ──
  const [celebrantName, setCelebrantName] = useState("");
  const [age, setAge] = useState(25);
  const [babyName, setBabyName] = useState("");
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState<"BOY" | "GIRL" | "OTHER">("OTHER");
  const [ceremonyType, setCeremonyType] = useState<"ANNOUNCEMENT_ONLY" | "FULL_MONTH" | "ONE_YEAR">("FULL_MONTH");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");

  // ── Events ──
  const [events, setEvents] = useState<EventItem[]>([]);

  // ── Gallery ──
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [editingCaption, setEditingCaption] = useState<string | null>(null); // photo id being edited

  // ── Music ──
  const [musicTab, setMusicTab] = useState<"library" | "upload">("library");
  const [selectedMusicSrc, setSelectedMusicSrc] = useState(MUSIC_OPTIONS[0].src);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [testPlayingSrc, setTestPlayingSrc] = useState<string | null>(null);
  const [uploadedMusic, setUploadedMusic] = useState<UploadedMusic | null>(null);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [musicUploadError, setMusicUploadError] = useState<string | null>(null);
  const [musicTouched, setMusicTouched] = useState(false);
  const musicInputRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // ── Banking ──
  const [bankCodeGroom, setBankCodeGroom] = useState("MB");
  const [accNumGroom, setAccNumGroom] = useState("");
  const [accNameGroom, setAccNameGroom] = useState("");
  const [bankCodeBride, setBankCodeBride] = useState("VCB");
  const [accNumBride, setAccNumBride] = useState("");
  const [accNameBride, setAccNameBride] = useState("");
  const [bankGroomTouched, setBankGroomTouched] = useState(false);
  const [bankBrideTouched, setBankBrideTouched] = useState(false);

  // ── Dress Code (Trang Phục Dự Tiệc) ──
  const [dressCodeTitle, setDressCodeTitle] = useState("DRESS CODE");
  const [dressCodeDescription, setDressCodeDescription] = useState("Trang phục dự tiệc");
  const [dressCodeColors, setDressCodeColors] = useState<string[]>([
    "#4A121A",
    "#8F3B44",
    "#CCA24C",
    "#EFE8DE",
  ]);
  const [dressCodeNote, setDressCodeNote] = useState("");

  // ── RSVP ──
  const [isRsvpEnabled, setIsRsvpEnabled] = useState(true);
  const [rsvpDeadline, setRsvpDeadline] = useState("");
  const [rsvpCustomNote, setRsvpCustomNote] = useState("");

  // ── Wedding Pass (Vé Cưới & Con Dấu) ──
  const [weddingPassEnabled, setWeddingPassEnabled] = useState(false);
  const [passType, setPassType] = useState<"boarding-pass" | "cinema-ticket" | "vintage-stamp">("boarding-pass");
  const [passTitle, setPassTitle] = useState("Boarding Pass to Happily Ever After");
  const [passDeparting, setPassDeparting] = useState("Single Life");
  const [passArriving, setPassArriving] = useState("Marriage");
  const [passGate, setPassGate] = useState("GATE 126");
  const [passSeat, setPassSeat] = useState("SEAT 01A & 01B");
  const [passBoardingTime, setPassBoardingTime] = useState("");
  const [passWaxSealStyle, setPassWaxSealStyle] = useState<"dove-rose-gold" | "song-hy-red" | "gold-royal" | "none">("dove-rose-gold");
  const [passRibbonStyle, setPassRibbonStyle] = useState<"silk-champagne" | "none">("silk-champagne");
  const [passFlowerStyle, setPassFlowerStyle] = useState<"peony-blush" | "olive-gold" | "none">("peony-blush");
  const [passNote, setPassNote] = useState("Vé mời danh dự dành riêng cho quý khách tham dự ngày hạnh phúc viên mãn.");

  // ── Slug & Concurrency State ──
  const [cardStatus, setCardStatus] = useState<string>("DRAFT");
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState<string | null>(null);
  const expectedUpdatedAtRef = React.useRef<string | null>(null);
  useEffect(() => {
    expectedUpdatedAtRef.current = expectedUpdatedAt;
  }, [expectedUpdatedAt]);

  const isSavingInFlightRef = React.useRef(false);
  const pendingSaveArgsRef = React.useRef<{
    draftSnapshot?: CardDetail;
    navigate: boolean;
    forceOverwrite: boolean;
  } | null>(null);

  const [conflictModalOpen, setConflictModalOpen] = useState(false);

  // ── Save state ──
  const [saving, setSaving] = useState(false);
  const [successToast, setSuccessToast] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const categoryDataRef = React.useRef<CardDetail["categoryData"]>(DEMO_CARD.categoryData);
  const initialSlugRef = React.useRef<string>("");
  const draftRevisionRef = React.useRef(0);

  // ────────────────────────────────────────────────────────────────
  // LOAD DATA FROM API
  // ────────────────────────────────────────────────────────────────

  const populateFromCard = useCallback((card: CardDetail) => {
    categoryDataRef.current = card.categoryData;
    initialSlugRef.current = card.slug;
    setCategory(card.cardCategory);
    setSlug(card.slug);
    setCardStatus(card.status || "DRAFT");
    if (card.updatedAt) {
      const iso = new Date(card.updatedAt).toISOString();
      expectedUpdatedAtRef.current = iso;
      setExpectedUpdatedAt(iso);
    }
    setBankGroomTouched(false);
    setBankBrideTouched(false);
    setMusicTouched(false);
    if (card.template?.slug) setTemplateSlug(card.template.slug);
    const cardPlan = (card as any).plan;
    setIsVipExperience(Boolean(cardPlan?.code === "VIP"));
    setAllowMusicUpload(Boolean(cardPlan?.allowMusicUpload ?? (cardPlan?.code === "VIP" || cardPlan?.code === "BASIC")));
    setPrimaryColor(card.primaryColor);
    setFontFamily(card.fontFamily);
    setOpeningEffect((card.openingEffect as OpeningEffectType) || "WAX_SEAL");
    setFallingEffect(
      (card.fallingEffect as "PETAL" | "HEART" | "SNOW" | "CONFETTI" | "BALLOON" | "NONE") || "PETAL"
    );
    setGreetingMessage(card.greetingMessage || "");
    const catDataRecord = (card.categoryData as any) || {};
    if (catDataRecord.elementAnimations) {
      setElementAnimations({
        headerTitleMotion: catDataRecord.elementAnimations.headerTitleMotion || "shimmer",
        photoMotion: catDataRecord.elementAnimations.photoMotion || "living-kenburns",
        scrollRevealStyle: catDataRecord.elementAnimations.scrollRevealStyle || "staggered-fade-up",
        quoteBoxStyle: catDataRecord.elementAnimations.quoteBoxStyle || "floating-glow",
        reduceMotionOnMobile: catDataRecord.elementAnimations.reduceMotionOnMobile ?? true,
      });
    }
    setIsAutoPlay(card.isAutoPlay);
    setSelectedMusicSrc(card.musicUrl || MUSIC_OPTIONS[0].src);
    setEvents(
      (card.events || []).map((e) => ({
        ...e,
        eventDate: typeof e.eventDate === "string" ? e.eventDate : new Date(e.eventDate).toISOString().slice(0, 16),
      }))
    );
    setPhotos(card.photos || []);

    if (card.bankingPrimary) {
      setBankCodeGroom(card.bankingPrimary.bankCode);
      setAccNumGroom(card.bankingPrimary.accountNumber);
      setAccNameGroom(card.bankingPrimary.accountName);
    }
    if (card.bankingSecondary) {
      setBankCodeBride(card.bankingSecondary.bankCode);
      setAccNumBride(card.bankingSecondary.accountNumber);
      setAccNameBride(card.bankingSecondary.accountName);
    }

    if (card.cardCategory === "WEDDING" && card.categoryData.cardCategory === "WEDDING") {
      const { groom, bride, loveStory: ls } = card.categoryData;
      setGroomName(groom.fullName);
      setGroomShort(groom.shortName || "");
      setGroomBirthOrder(groom.birthOrder || "");
      setGroomAvatar(groom.avatarUrl || "");
      setGroomFather(groom.parents?.fatherName || "");
      setGroomMother(groom.parents?.motherName || "");
      if ((groom as any).phone) setGroomPhone((groom as any).phone);
      setGroomAddress((groom as any).address || groom.parents?.address || "");
      setBrideName(bride.fullName);
      setBrideShort(bride.shortName || "");
      setBrideBirthOrder(bride.birthOrder || "");
      setBrideAvatar(bride.avatarUrl || "");
      setBrideFather(bride.parents?.fatherName || "");
      setBrideMother(bride.parents?.motherName || "");
      if ((bride as any).phone) setBridePhone((bride as any).phone);
      setBrideAddress((bride as any).address || bride.parents?.address || "");
      setCoverPhotoUrl((card.categoryData as any).coverPhotoUrl || "");
      setLoveStory(ls || []);
      if ((card.categoryData as any).videoUrl) setVideoUrl((card.categoryData as any).videoUrl);
      if ((card.categoryData as any).headerSubtitle) setHeaderSubtitle((card.categoryData as any).headerSubtitle);
      if ((card.categoryData as any).headerDate) setHeaderDate((card.categoryData as any).headerDate);
      if ((card.categoryData as any).isReverseOrder !== undefined) setIsReverseOrder((card.categoryData as any).isReverseOrder);
      if (Array.isArray((card.categoryData as any).timelineEvents) && (card.categoryData as any).timelineEvents.length > 0) {
        setTimelineEvents((card.categoryData as any).timelineEvents);
      }
      if ((card.categoryData as any).dressCode) {
        const dc = (card.categoryData as any).dressCode;
        if (dc.title) setDressCodeTitle(dc.title);
        if (dc.description) setDressCodeDescription(dc.description);
        if (Array.isArray(dc.colors)) setDressCodeColors(dc.colors);
        if (dc.note) setDressCodeNote(dc.note);
      }
      if ((card.categoryData as any).weddingPass) {
        const wp = (card.categoryData as any).weddingPass;
        setWeddingPassEnabled(Boolean(wp.enabled));
        if (wp.passType) setPassType(wp.passType);
        if (wp.title) setPassTitle(wp.title);
        if (wp.departing) setPassDeparting(wp.departing);
        if (wp.arriving) setPassArriving(wp.arriving);
        if (wp.gate) setPassGate(wp.gate);
        if (wp.seat) setPassSeat(wp.seat);
        if (wp.boardingTime) setPassBoardingTime(wp.boardingTime);
        if (wp.waxSealStyle) setPassWaxSealStyle(wp.waxSealStyle);
        if (wp.ribbonStyle) setPassRibbonStyle(wp.ribbonStyle);
        if (wp.flowerCornerStyle) setPassFlowerStyle(wp.flowerCornerStyle);
        if (wp.note) setPassNote(wp.note);
      }
      // Mặc định luôn ở chế độ Visual Studio trực quan (canvas) cho tất cả các mẫu thiệp
    } else if (card.cardCategory === "BIRTHDAY" && card.categoryData.cardCategory === "BIRTHDAY") {
      setCelebrantName(card.categoryData.celebrantName);
      setAge(card.categoryData.age || 25);
    } else if (card.cardCategory === "NEWBORN" && card.categoryData.cardCategory === "NEWBORN") {
      setBabyName(card.categoryData.babyName);
      setNickname(card.categoryData.nickname || "");
      if ((card.categoryData as any).gender) {
        setGender((card.categoryData as any).gender);
      }
      setWeight(card.categoryData.weight || "");
      setHeight(card.categoryData.height || "");
      setCeremonyType(card.categoryData.ceremonyType);
    }
  }, []);

  const handleApplyQuickFill = useCallback((data: QuickFillData) => {
    const extractShortName = (full: string) => {
      const parts = full.trim().split(/\s+/);
      return parts.length >= 2 ? parts.slice(-2).join(" ") : parts[0] || "";
    };

    if (data.groomName) {
      setGroomName(data.groomName);
      setGroomShort(extractShortName(data.groomName));
    }
    if (data.groomFather) setGroomFather(data.groomFather);
    if (data.groomMother) setGroomMother(data.groomMother);
    if (data.brideName) {
      setBrideName(data.brideName);
      setBrideShort(extractShortName(data.brideName));
    }
    if (data.brideFather) setBrideFather(data.brideFather);
    if (data.brideMother) setBrideMother(data.brideMother);

    // Đồng bộ trực tiếp vào categoryDataRef.current để persistCard và VisualCardEditor nhận tên mới ngay lập tức
    const prevCat = (categoryDataRef.current || {}) as Record<string, any>;
    categoryDataRef.current = {
      ...prevCat,
      cardCategory: prevCat.cardCategory || category,
      groom: {
        ...(prevCat.groom || {}),
        ...(data.groomName ? { fullName: data.groomName, shortName: extractShortName(data.groomName) } : {}),
        parents: {
          ...(prevCat.groom?.parents || {}),
          ...(data.groomFather ? { fatherName: data.groomFather } : {}),
          ...(data.groomMother ? { motherName: data.groomMother } : {}),
        },
      },
      bride: {
        ...(prevCat.bride || {}),
        ...(data.brideName ? { fullName: data.brideName, shortName: extractShortName(data.brideName) } : {}),
        parents: {
          ...(prevCat.bride?.parents || {}),
          ...(data.brideFather ? { fatherName: data.brideFather } : {}),
          ...(data.brideMother ? { motherName: data.brideMother } : {}),
        },
      },
    } as CardDetail["categoryData"];

    if (data.eventDate) {
      const hour = parseInt(data.eventHour || "10", 10);
      const minute = parseInt(data.eventMinute || "0", 10);
      const dateStr = `${data.eventDate}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      setEvents((prev) => {
        if (prev.length > 0) {
          return [
            {
              ...prev[0],
              eventDate: dateStr,
              address: data.address || prev[0].address,
            },
            ...prev.slice(1),
          ];
        }
        return [
          {
            id: "event-main",
            eventName: "Lễ Thành Hôn",
            eventDate: dateStr,
            address: data.address || "Tư gia",
            venueName: "Trung tâm tiệc cưới",
          },
        ];
      });
    }

    if (data.photos && data.photos.length > 0) {
      setPhotos(
        data.photos.map((p, idx) => ({
          id: p.id || `photo-${idx}`,
          url: p.url,
          caption: p.caption,
          isCover: idx === 0,
        }))
      );
      if (data.photos[0]?.url) {
        setCoverPhotoUrl(data.photos[0].url);
      }
    }
  }, []);

  // ── WEDDING PROFILE INTEGRATION (TÙY CHỌN MỤC ÁP DỤNG) ──
  const [showApplyProfileModal, setShowApplyProfileModal] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveProfileSuccess, setSaveProfileSuccess] = useState(false);

  const handleApplyProfileSections = (profile: any, selectedKeys: WeddingSectionKey[]) => {
    if (!profile) return;

    if (selectedKeys.includes("couple")) {
      if (profile.groomName) setGroomName(profile.groomName);
      if (profile.groomShort !== undefined) setGroomShort(profile.groomShort);
      if (profile.groomBirthOrder !== undefined) setGroomBirthOrder(profile.groomBirthOrder);
      if (profile.groomPhone !== undefined) setGroomPhone(profile.groomPhone);
      if (profile.groomAddress !== undefined) setGroomAddress(profile.groomAddress);

      if (profile.brideName) setBrideName(profile.brideName);
      if (profile.brideShort !== undefined) setBrideShort(profile.brideShort);
      if (profile.brideBirthOrder !== undefined) setBrideBirthOrder(profile.brideBirthOrder);
      if (profile.bridePhone !== undefined) setBridePhone(profile.bridePhone);
      if (profile.brideAddress !== undefined) setBrideAddress(profile.brideAddress);

      if (profile.isReverseOrder !== undefined) setIsReverseOrder(profile.isReverseOrder);
    }

    if (selectedKeys.includes("parents")) {
      if (profile.groomFather !== undefined) setGroomFather(profile.groomFather);
      if (profile.groomMother !== undefined) setGroomMother(profile.groomMother);
      if (profile.brideFather !== undefined) setBrideFather(profile.brideFather);
      if (profile.brideMother !== undefined) setBrideMother(profile.brideMother);
    }

    if (selectedKeys.includes("datetime_venue") || selectedKeys.includes("schedule")) {
      if (profile.events && Array.isArray(profile.events) && profile.events.length > 0) {
        setEvents(profile.events);
      } else if (profile.eventDate) {
        setEvents([
          {
            id: "ev-main",
            eventName: "Lễ Thành Hôn",
            eventDate: profile.eventDate,
            venueName: "Trung tâm tiệc cưới",
            address: profile.address || "Tư gia",
          },
        ]);
      }
    }

    if (selectedKeys.includes("greeting")) {
      if (profile.greetingMessage) setGreetingMessage(profile.greetingMessage);
    }

    if (selectedKeys.includes("loveStory")) {
      if (profile.loveStory && Array.isArray(profile.loveStory)) {
        setLoveStory(profile.loveStory);
      }
    }

    if (selectedKeys.includes("photos")) {
      if (profile.photos && Array.isArray(profile.photos) && profile.photos.length > 0) {
        setPhotos(
          profile.photos.map((p: any, idx: number) => ({
            id: p.id || `ph-${idx}`,
            url: p.url,
            caption: p.caption,
            isCover: p.isCover || idx === 0,
          }))
        );
      }
    }

    if (selectedKeys.includes("banking")) {
      const gBank = profile.bankCodeGroom || profile.bankGroom?.bankCode;
      const gNum = profile.accNumGroom || profile.bankGroom?.accountNumber;
      const gName = profile.accNameGroom || profile.bankGroom?.accountName;
      const bBank = profile.bankCodeBride || profile.bankBride?.bankCode;
      const bNum = profile.accNumBride || profile.bankBride?.accountNumber;
      const bName = profile.accNameBride || profile.bankBride?.accountName;

      if (gBank) setBankCodeGroom(gBank);
      if (gNum !== undefined) setAccNumGroom(gNum);
      if (gName !== undefined) setAccNameGroom(gName);

      if (bBank) setBankCodeBride(bBank);
      if (bNum !== undefined) setAccNumBride(bNum);
      if (bName !== undefined) setAccNameBride(bName);
    }

    if (selectedKeys.includes("music")) {
      if (profile.selectedMusicSrc || profile.musicUrl) {
        setSelectedMusicSrc(profile.selectedMusicSrc || profile.musicUrl);
      }
      if (profile.videoUrl !== undefined) {
        setVideoUrl(profile.videoUrl);
      }
    }

    if (selectedKeys.includes("theme")) {
      if (profile.templateSlug) setTemplateSlug(profile.templateSlug);
      if (profile.primaryColor) setPrimaryColor(profile.primaryColor);
      if (profile.openingEffect) setOpeningEffect(profile.openingEffect);
    }

    confetti({ particleCount: 45, spread: 60, origin: { y: 0.3 } });
  };

  const handleSaveToProfile = async () => {
    setSavingProfile(true);
    setSaveProfileSuccess(false);
    try {
      const payload = {
        templateSlug: templateSlug || selectedTemplate,
        primaryColor,
        openingEffect,
        groomName,
        groomShort,
        groomBirthOrder,
        groomFather,
        groomMother,
        groomPhone,
        groomAddress,
        brideName,
        brideShort,
        brideBirthOrder,
        brideFather,
        brideMother,
        bridePhone,
        brideAddress,
        isReverseOrder,
        greetingMessage,
        loveStory,
        events,
        photos,
        bankCodeGroom,
        accNumGroom,
        accNameGroom,
        bankCodeBride,
        accNumBride,
        accNameBride,
        selectedMusicSrc,
        videoUrl,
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

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      const res = await ApiClient.request<CardDetail>(`/cards/${cardId}`);
      if (res.success && res.data) populateFromCard(res.data);
      else setLoadError(res.error || "Không thể tải dữ liệu thiệp.");
      setLoading(false);
    };
    load();
  }, [cardId, populateFromCard, loadAttempt]);

  // ── Slug availability check (Debounce 400ms) ──
  useEffect(() => {
    if (!slug) {
      setSlugAvailable(null);
      setSlugError(null);
      return;
    }
    const clean = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "");
    if (clean.length < 3) {
      setSlugAvailable(false);
      setSlugError("Đường dẫn phải có ít nhất 3 ký tự");
      setCheckingSlug(false);
      return;
    }
    if (!/^[a-z0-9-]+$/.test(clean)) {
      setSlugAvailable(false);
      setSlugError("Đường dẫn chỉ chứa chữ thường, số và dấu gạch ngang");
      setCheckingSlug(false);
      return;
    }

    setCheckingSlug(true);
    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        const res = await ApiClient.request<{ available: boolean }>(
          `/cards/slug-availability?slug=${encodeURIComponent(clean)}&excludeCardId=${encodeURIComponent(cardId)}`
        );
        if (!isMounted) return;
        if (res.success && res.data) {
          setSlugAvailable(res.data.available);
          if (!res.data.available) {
            setSlugError("Đường dẫn này đã có người sử dụng");
          } else {
            setSlugError(null);
          }
        } else {
          setSlugAvailable(false);
          setSlugError(res.error || "Không thể kiểm tra đường dẫn");
        }
      } catch {
        if (isMounted) setSlugAvailable(null);
      } finally {
        if (isMounted) setCheckingSlug(false);
      }
    }, 400);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [slug, cardId]);

  // ────────────────────────────────────────────────────────────────
  // PHOTO UPLOAD HANDLERS
  // ────────────────────────────────────────────────────────────────

  const processImageFiles = useCallback(
    async (files: FileList | File[]) => {
      const fileArr = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (fileArr.length === 0) return;

      setUploadingPhotos(true);
      const newPhotos: PhotoItem[] = [];

      for (const file of fileArr) {
        const tempId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        try {
          // uploadSingleImage sẽ thử upload lên server, nếu server lỗi sẽ nén client-side ra Data URL base64 an toàn 100%
          const safeUrl = await uploadSingleImage(file);
          newPhotos.push({
            id: tempId,
            url: safeUrl,
            caption: file.name.replace(/\.[^.]+$/, ""),
            isCover: photos.length === 0 && newPhotos.length === 0,
          });
        } catch {
          // Fallback cuối cùng bằng FileReader base64
          const base64Url = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          });
          newPhotos.push({
            id: tempId,
            url: base64Url,
            caption: file.name.replace(/\.[^.]+$/, ""),
            isCover: photos.length === 0 && newPhotos.length === 0,
          });
        }
      }

      setPhotos((prev) => [...prev, ...newPhotos]);
      setUploadingPhotos(false);
    },
    [photos]
  );

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) processImageFiles(e.target.files);
    e.target.value = "";
  };

  const handlePhotoDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      processImageFiles(e.dataTransfer.files);
    },
    [processImageFiles]
  );

  const handleSetCover = (id: string) => {
    setPhotos((prev) => prev.map((p) => ({ ...p, isCover: p.id === id })));
  };

  const handleDeletePhoto = (id: string) => {
    setPhotos((prev) => {
      const filtered = prev.filter((p) => p.id !== id);
      // If deleted was cover, make first one cover
      if (filtered.length > 0 && !filtered.some((p) => p.isCover)) {
        filtered[0].isCover = true;
      }
      return filtered;
    });
  };

  const handleUpdateCaption = (id: string, caption: string) => {
    setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, caption } : p)));
  };

  // ────────────────────────────────────────────────────────────────
  // MUSIC UPLOAD HANDLERS
  // ────────────────────────────────────────────────────────────────

  const handleMusicFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setMusicUploadError(null);
    setUploadingMusic(true);
    const localUrl = URL.createObjectURL(file);

    try {
      // Get duration via audio element
      let duration = "?:??";
      try {
        const tempAudio = new Audio(localUrl);
        duration = await new Promise<string>((resolve) => {
          tempAudio.addEventListener("loadedmetadata", () => {
            const s = Math.floor(tempAudio.duration);
            const m = Math.floor(s / 60);
            const sec = s % 60;
            resolve(`${m}:${sec.toString().padStart(2, "0")}`);
          });
          setTimeout(() => resolve("?:??"), 3000);
        });
      } catch {
        // ignore
      }

      const formData = new FormData();
      formData.append("file", file);
      const res = await ApiClient.request<{ url: string }>("/media/upload", {
        method: "POST",
        body: formData,
      });

      if (res.success && res.data?.url) {
        const music: UploadedMusic = {
          name: file.name.replace(/\.[^.]+$/, ""),
          src: res.data.url,
          duration,
          isLocal: false,
        };
        setUploadedMusic(music);
        setSelectedMusicSrc(music.src);
        setMusicTouched(true);
        setMusicTab("upload");
        setMusicUploadError(null);
      } else {
        setMusicUploadError(res.error || "Không thể tải lên tệp nhạc vào máy chủ.");
      }
    } catch (err: unknown) {
      setMusicUploadError(err instanceof Error ? err.message : "Lỗi kết nối máy chủ khi tải nhạc.");
    } finally {
      URL.revokeObjectURL(localUrl);
      setUploadingMusic(false);
    }
  }, []);

  // ────────────────────────────────────────────────────────────────
  // AUDIO PREVIEW
  // ────────────────────────────────────────────────────────────────

  const handleToggleTestMusic = (src: string) => {
    if (!previewAudioRef.current) return;
    if (testPlayingSrc === src) {
      previewAudioRef.current.pause();
      setTestPlayingSrc(null);
    } else {
      previewAudioRef.current.src = src;
      previewAudioRef.current.play().catch(() => { });
      setTestPlayingSrc(src);
    }
  };

  // ────────────────────────────────────────────────────────────────
  // ────────────────────────────────────────────────────────────────
  // BUILD LIVE PREVIEW CARD (MEMOIZED)
  // ────────────────────────────────────────────────────────────────

  const previewCard: CardDetail = useMemo(() => ({
    id: cardId,
    slug,
    cardCategory: category,
    status: "ACTIVE",
    openingEffect: "NONE",
    fallingEffect: fallingEffect as any,
    isAutoPlay,
    primaryColor,
    fontFamily,
    musicUrl: selectedMusicSrc,
    greetingMessage,
    bankingPrimary: { bankCode: bankCodeGroom, accountNumber: accNumGroom, accountName: accNameGroom },
    events: (Array.isArray(events) ? events : []).map((e) => ({ ...e, eventDate: new Date(e.eventDate) })),
    photos: Array.isArray(photos) ? photos : [],
    categoryData:
      category === "WEDDING"
        ? {
          ...categoryDataRef.current,
          album3d: (categoryDataRef.current as any)?.album3d,
          canvasWidth: 390,
          canvasHeight:
            categoryDataRef.current?.canvasHeight ??
            (categoryDataRef.current?.canvasDocument?.height ? categoryDataRef.current.canvasDocument.height + 750 : undefined) ??
            categoryDataRef.current?.canvas?.height ??
            6138,
          cardCategory: "WEDDING",
          headerSubtitle: headerSubtitle || (categoryDataRef.current as any)?.headerSubtitle,
          headerDate: headerDate || (categoryDataRef.current as any)?.headerDate,
          isReverseOrder,
          videoUrl: videoUrl || (categoryDataRef.current as any)?.videoUrl,
          coverPhotoUrl: coverPhotoUrl || photos.find((p) => p.isCover)?.url || photos[0]?.url,
          groom: {
            ...((categoryDataRef.current as WeddingDataPayload).groom ?? {}),
            fullName: groomName || ((categoryDataRef.current as WeddingDataPayload).groom?.fullName) || "Chú Rể",
            shortName: groomShort || ((categoryDataRef.current as WeddingDataPayload).groom?.shortName),
            birthOrder: groomBirthOrder || ((categoryDataRef.current as WeddingDataPayload).groom?.birthOrder),
            avatarUrl: groomAvatar || ((categoryDataRef.current as WeddingDataPayload).groom?.avatarUrl),
            phone: groomPhone || ((categoryDataRef.current as WeddingDataPayload).groom?.phone),
            address: groomAddress,
            parents: { ...((categoryDataRef.current as WeddingDataPayload).groom?.parents ?? {}), fatherName: groomFather, motherName: groomMother, address: groomAddress },
          },
          bride: {
            ...((categoryDataRef.current as WeddingDataPayload).bride ?? {}),
            fullName: brideName || ((categoryDataRef.current as WeddingDataPayload).bride?.fullName) || "Cô Dâu",
            shortName: brideShort || ((categoryDataRef.current as WeddingDataPayload).bride?.shortName),
            birthOrder: brideBirthOrder || ((categoryDataRef.current as WeddingDataPayload).bride?.birthOrder),
            avatarUrl: brideAvatar || ((categoryDataRef.current as WeddingDataPayload).bride?.avatarUrl),
            phone: bridePhone || ((categoryDataRef.current as WeddingDataPayload).bride?.phone),
            address: brideAddress,
            parents: { ...((categoryDataRef.current as WeddingDataPayload).bride?.parents ?? {}), fatherName: brideFather, motherName: brideMother, address: brideAddress },
          },
          loveStory,
          timelineEvents: timelineEvents.length > 0 ? timelineEvents : ((categoryDataRef.current as any)?.timelineEvents ?? []),
          photos,
          events: [],
          elementAnimations,
          dressCode: {
            title: dressCodeTitle,
            description: dressCodeDescription,
            colors: dressCodeColors,
            note: dressCodeNote,
          },
          weddingPass: {
            enabled: weddingPassEnabled,
            passType,
            title: passTitle,
            departing: passDeparting,
            arriving: passArriving,
            gate: passGate,
            seat: passSeat,
            boardingTime: passBoardingTime || (events[0]?.eventDate ? new Date(events[0].eventDate).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "17:30"),
            passengerName: `${groomShort || groomName || "Chú Rể"} & ${brideShort || brideName || "Cô Dâu"}`,
            waxSealStyle: passWaxSealStyle,
            ribbonStyle: passRibbonStyle,
            flowerCornerStyle: passFlowerStyle,
            note: passNote,
          },
        }
        : category === "BIRTHDAY"
          ? { ...categoryDataRef.current, canvasWidth: 390, canvasHeight: categoryDataRef.current.canvasHeight ?? categoryDataRef.current.canvas?.height ?? 1200, cardCategory: "BIRTHDAY", celebrantName, age, events: [], elementAnimations }
          : {
            ...categoryDataRef.current,
            canvasWidth: 390,
            canvasHeight: categoryDataRef.current.canvasHeight ?? categoryDataRef.current.canvas?.height ?? 1200,
            cardCategory: "NEWBORN",
            babyName,
            nickname,
            gender: (categoryDataRef.current as any)?.gender ?? gender ?? "OTHER",
            birthDate: new Date(),
            weight,
            height,
            ceremonyType,
            events: [],
            elementAnimations,
          },
  }), [
    cardId,
    slug,
    category,
    fallingEffect,
    isAutoPlay,
    primaryColor,
    fontFamily,
    selectedMusicSrc,
    greetingMessage,
    bankCodeGroom,
    accNumGroom,
    accNameGroom,
    bankCodeBride,
    accNumBride,
    accNameBride,
    events,
    photos,
    coverPhotoUrl,
    groomName,
    groomShort,
    groomBirthOrder,
    groomAvatar,
    groomPhone,
    groomAddress,
    groomFather,
    groomMother,
    brideName,
    brideShort,
    brideBirthOrder,
    brideAvatar,
    bridePhone,
    brideAddress,
    brideFather,
    brideMother,
    loveStory,
    timelineEvents,
    dressCodeTitle,
    dressCodeDescription,
    dressCodeColors,
    dressCodeNote,
    videoUrl,
    isReverseOrder,
    headerSubtitle,
    headerDate,
    elementAnimations,
    celebrantName,
    age,
    babyName,
    nickname,
    gender,
    weight,
    height,
    ceremonyType,
    album3DUpdateTick,
  ]);

  // Sync edits from VisualCardEditor back to local state hooks
  const handleDraftChange = useCallback((nextDraft: CardDetail) => {
    draftRevisionRef.current += 1;
    categoryDataRef.current = nextDraft.categoryData;
    setHasUnsavedChanges(true);
    if (nextDraft.primaryColor) setPrimaryColor(nextDraft.primaryColor);
    if (nextDraft.fontFamily) setFontFamily(nextDraft.fontFamily);
    if (nextDraft.musicUrl !== undefined) setSelectedMusicSrc(nextDraft.musicUrl || "");
    if (nextDraft.greetingMessage !== undefined) setGreetingMessage(nextDraft.greetingMessage || "");
    if (nextDraft.fallingEffect) setFallingEffect(nextDraft.fallingEffect as any);
    if (nextDraft.openingEffect) setOpeningEffect(nextDraft.openingEffect as any);
    if (Array.isArray(nextDraft.photos)) {
      setPhotos(nextDraft.photos);
    }
    if ((nextDraft as any).templateSlug) {
      setTemplateSlug((nextDraft as any).templateSlug);
      setSelectedTemplate((nextDraft as any).templateSlug);
    }

    const catData = nextDraft.categoryData as any;
    if (catData) {
      if (catData.groom) {
        if (catData.groom.fullName !== undefined) setGroomName(catData.groom.fullName || "");
        if (catData.groom.shortName !== undefined) setGroomShort(catData.groom.shortName || "");
        if (catData.groom.birthOrder !== undefined) setGroomBirthOrder(catData.groom.birthOrder || "");
        if (catData.groom.avatarUrl !== undefined) setGroomAvatar(catData.groom.avatarUrl || "");
        if (catData.groom.phone !== undefined) setGroomPhone(catData.groom.phone || "");
        if (catData.groom.address !== undefined) setGroomAddress(catData.groom.address || "");
        if (catData.groom.parents) {
          if (catData.groom.parents.fatherName !== undefined) setGroomFather(catData.groom.parents.fatherName || "");
          if (catData.groom.parents.motherName !== undefined) setGroomMother(catData.groom.parents.motherName || "");
          if (catData.groom.parents.address !== undefined && !catData.groom.address) setGroomAddress(catData.groom.parents.address || "");
        }
      }
      if (catData.bride) {
        if (catData.bride.fullName !== undefined) setBrideName(catData.bride.fullName || "");
        if (catData.bride.shortName !== undefined) setBrideShort(catData.bride.shortName || "");
        if (catData.bride.birthOrder !== undefined) setBrideBirthOrder(catData.bride.birthOrder || "");
        if (catData.bride.avatarUrl !== undefined) setBrideAvatar(catData.bride.avatarUrl || "");
        if (catData.bride.phone !== undefined) setBridePhone(catData.bride.phone || "");
        if (catData.bride.address !== undefined) setBrideAddress(catData.bride.address || "");
        if (catData.bride.parents) {
          if (catData.bride.parents.fatherName !== undefined) setBrideFather(catData.bride.parents.fatherName || "");
          if (catData.bride.parents.motherName !== undefined) setBrideMother(catData.bride.parents.motherName || "");
          if (catData.bride.parents.address !== undefined && !catData.bride.address) setBrideAddress(catData.bride.parents.address || "");
        }
      }
      if (catData.videoUrl !== undefined) setVideoUrl(catData.videoUrl || "");
      if (catData.isReverseOrder !== undefined) setIsReverseOrder(Boolean(catData.isReverseOrder));
      if (catData.headerSubtitle !== undefined) setHeaderSubtitle(catData.headerSubtitle || "");
      if (catData.headerDate !== undefined) setHeaderDate(catData.headerDate || "");
      if (Array.isArray(catData.timelineEvents)) setTimelineEvents(catData.timelineEvents);
      if (Array.isArray(catData.loveStory)) setLoveStory(catData.loveStory);
      if (catData.dressCode) {
        if (catData.dressCode.title !== undefined) setDressCodeTitle(catData.dressCode.title || "");
        if (catData.dressCode.description !== undefined) setDressCodeDescription(catData.dressCode.description || "");
        if (Array.isArray(catData.dressCode.colors)) setDressCodeColors(catData.dressCode.colors);
        if (catData.dressCode.note !== undefined) setDressCodeNote(catData.dressCode.note || "");
      }
      if (catData.coverPhotoUrl) {
        setCoverPhotoUrl(catData.coverPhotoUrl);
        setPhotos((prev) => {
          const idx = prev.findIndex((p) => p.isCover);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = { ...copy[idx], url: catData.coverPhotoUrl };
            return copy;
          }
          return [{ id: "cover", url: catData.coverPhotoUrl, isCover: true }, ...prev];
        });
      }
    }
  }, []);


  // ────────────────────────────────────────────────────────────────
  // SAVE (PUT)
  // ────────────────────────────────────────────────────────────────

  const persistCard = async (draftSnapshot?: CardDetail, navigate = false, forceOverwrite = false) => {
    // Save Mutex Lock: Nếu đang có request lưu đang gửi dở, ghi nhớ snapshot mới nhất để gửi ngay sau đó (chống 409)
    if (isSavingInFlightRef.current) {
      pendingSaveArgsRef.current = { draftSnapshot, navigate, forceOverwrite };
      return;
    }

    isSavingInFlightRef.current = true;
    const saveRevision = draftRevisionRef.current;
    setSaving(true);
    setSaveError(null);

    // Snapshot all states synchronously at save start to avoid stale closures (H1)
    const snapPhotos = [...photos];
    const snapEvents = [...events];
    const snapTimelineEvents = [...timelineEvents];
    const snapLoveStory = [...loveStory];
    const snapGroomName = groomName;
    const snapGroomShort = groomShort;
    const snapGroomFather = groomFather;
    const snapGroomMother = groomMother;
    const snapGroomBirthOrder = groomBirthOrder;
    const snapGroomAvatar = groomAvatar;
    const snapGroomPhone = groomPhone;
    const snapGroomAddress = groomAddress;
    const snapBrideName = brideName;
    const snapBrideShort = brideShort;
    const snapBrideFather = brideFather;
    const snapBrideMother = brideMother;
    const snapBrideBirthOrder = brideBirthOrder;
    const snapBrideAvatar = brideAvatar;
    const snapBridePhone = bridePhone;
    const snapBrideAddress = brideAddress;
    const snapSlug = slug;
    const snapTemplateSlug = templateSlug;
    const snapSelectedTemplate = selectedTemplate;
    const snapPrimaryColor = primaryColor;
    const snapFontFamily = fontFamily;
    const snapOpeningEffect = openingEffect;
    const snapFallingEffect = fallingEffect;
    const snapGreetingMessage = greetingMessage;
    const snapIsAutoPlay = isAutoPlay;
    const snapVideoUrl = videoUrl;
    const snapIsReverseOrder = isReverseOrder;
    const snapHeaderSubtitle = headerSubtitle;
    const snapHeaderDate = headerDate;
    const snapCoverPhotoUrl = coverPhotoUrl;
    const snapAccNumGroom = accNumGroom;
    const snapAccNameGroom = accNameGroom;
    const snapBankCodeGroom = bankCodeGroom;
    const snapAccNumBride = accNumBride;
    const snapAccNameBride = accNameBride;
    const snapBankCodeBride = bankCodeBride;
    const snapDressCodeTitle = dressCodeTitle;
    const snapDressCodeDescription = dressCodeDescription;
    const snapDressCodeColors = dressCodeColors;
    const snapDressCodeNote = dressCodeNote;
    const snapBankGroomTouched = bankGroomTouched;
    const snapBankBrideTouched = bankBrideTouched;
    const snapMusicTouched = musicTouched;
    const snapSelectedMusicSrc = selectedMusicSrc;
    const snapCelebrantName = celebrantName;
    const snapAge = age;
    const snapBabyName = babyName;
    const snapNickname = nickname;
    const snapGender = gender;
    const snapWeight = weight;
    const snapHeight = height;
    const snapCeremonyType = ceremonyType;

    // 1. Chuẩn hóa hình ảnh: lọc ảnh rỗng và giữ nguyên thứ tự
    const validPhotos = snapPhotos
      .filter((p) => Boolean(p.url && p.url.trim().length > 0))
      .map((p, idx) => ({
        id: p.id?.startsWith("local-") || p.id?.startsWith("photo-") ? undefined : p.id || undefined,
        url: p.url,
        thumbUrl: p.thumbUrl || undefined,
        caption: p.caption?.trim() || undefined,
        isCover: p.isCover ?? idx === 0,
      }));

    // 2. Chuẩn hóa sự kiện: eventDate phải luôn là chuỗi ISO Date hợp lệ, giữ nguyên ID thực tế trong database
    const formattedEvents = snapEvents.map((e) => {
      let isoDate: string;
      try {
        const d = e.eventDate ? new Date(e.eventDate) : new Date();
        isoDate = isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
      } catch {
        isoDate = new Date().toISOString();
      }
      const isTemporaryId = e.id?.startsWith("local-") || e.id?.startsWith("event-new-") || (e.id?.startsWith("event-") && !e.id.includes("-"));
      return {
        id: isTemporaryId ? undefined : e.id,
        eventName: e.eventName?.trim() || "Lễ Cưới",
        eventDate: isoDate,
        lunarDate: e.lunarDate?.trim() || undefined,
        venueName: e.venueName?.trim() || "Chưa cập nhật",
        address: e.address?.trim() || "Chưa cập nhật",
        mapUrl: e.mapUrl?.trim() || undefined,
        welcomingTime: e.welcomingTime?.trim() || undefined,
      };
    });

    // 3. Chuẩn hóa tài khoản mừng cưới: Sử dụng chính xác snapAccNameGroom và snapAccNameBride
    const hasGroomBank = Boolean(snapAccNumGroom?.trim() && snapAccNameGroom?.trim());
    const hasBrideBank = Boolean(snapAccNumBride?.trim() && snapAccNameBride?.trim());

    const bankingPrimary = snapBankGroomTouched
      ? hasGroomBank
        ? {
          bankCode: snapBankCodeGroom?.trim() || "MB",
          accountNumber: snapAccNumGroom.trim(),
          accountName: snapAccNameGroom.trim().toUpperCase(),
        }
        : null
      : undefined;

    const bankingSecondary = snapBankBrideTouched
      ? hasBrideBank
        ? {
          bankCode: snapBankCodeBride?.trim() || "VCB",
          accountNumber: snapAccNumBride.trim(),
          accountName: snapAccNameBride.trim().toUpperCase(),
        }
        : null
      : undefined;

    // 4. Chuẩn hóa slug và templateSlug (Đảm bảo nếu thiệp đã ACTIVE thì luôn giữ slug hiện tại để tránh 409 SLUG_LOCKED)
    const activeLockedSlug = cardStatus === "ACTIVE" ? (initialSlugRef.current || slug || snapSlug) : snapSlug;
    const cleanSlug = activeLockedSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "") || `thiep-${Date.now()}`;
    if (cleanSlug.length < 3) {
      setSaving(false);
      isSavingInFlightRef.current = false;
      setSaveError("Đường dẫn thiệp (Slug URL) phải có ít nhất 3 ký tự.");
      return;
    }
    if (slugAvailable === false && cardStatus !== "ACTIVE") {
      setSaving(false);
      isSavingInFlightRef.current = false;
      setSaveError(slugError || "Đường dẫn thiệp đã có người sử dụng. Vui lòng chọn đường dẫn khác.");
      return;
    }
    const cleanTemplateSlug = snapTemplateSlug || snapSelectedTemplate || "wedding-heritage-crimson-gold";

    // 5. Chuẩn hóa nhạc:
    const cleanMusicUrl = snapSelectedMusicSrc?.startsWith("blob:")
      ? undefined
      : snapSelectedMusicSrc?.trim() || null;
    const musicUrlPayload = snapMusicTouched ? (cleanMusicUrl || null) : undefined;

    // 6. Chuẩn hóa Category Data — Single source of truth (H2)
    const baseCatData = (draftSnapshot?.categoryData || categoryDataRef.current || {}) as Record<string, any>;
    const resolvedGroomName = baseCatData.groom?.fullName?.trim() || snapGroomName.trim() || "Chú Rể";
    const resolvedBrideName = baseCatData.bride?.fullName?.trim() || snapBrideName.trim() || "Cô Dâu";

    const categoryDataPayload = {
      ...baseCatData,
      canvasWidth: 390,
      canvasHeight: draftSnapshot?.categoryData?.canvasHeight ?? baseCatData.canvasHeight ?? baseCatData.canvasDocument?.height ?? 1200,
      cardCategory: category,
      events: formattedEvents,
      canvasDocument: baseCatData.canvasDocument,
      canvasElements: baseCatData.canvasDocument?.elements ? undefined : baseCatData.canvasElements,
      fieldPositions: baseCatData.fieldPositions || {},
      fieldScales: baseCatData.fieldScales || {},
      showBottomToolbar: baseCatData.showBottomToolbar ?? true,
      showWishButton: baseCatData.showWishButton ?? true,
      showGiftQR: baseCatData.showGiftQR ?? true,
      showRSVP: baseCatData.showRSVP ?? true,
      envelopeConfig: baseCatData.envelopeConfig || (draftSnapshot as any)?.envelopeConfig || undefined,
      elementAnimations,
      album3d: (categoryDataRef.current as any)?.album3d || (draftSnapshot as any)?.categoryData?.album3d || baseCatData.album3d || undefined,
      ...(category === "WEDDING"
        ? {
          coverPhotoUrl: snapCoverPhotoUrl || baseCatData.coverPhotoUrl || validPhotos.find((p) => p.isCover)?.url || validPhotos[0]?.url,
          headerSubtitle: snapHeaderSubtitle.trim() || baseCatData.headerSubtitle || undefined,
          headerDate: snapHeaderDate.trim() || baseCatData.headerDate || undefined,
          isReverseOrder: baseCatData.isReverseOrder ?? snapIsReverseOrder,
          videoUrl: baseCatData.videoUrl?.trim() || snapVideoUrl.trim() || undefined,
          groom: {
            ...(baseCatData.groom ?? {}),
            fullName: resolvedGroomName,
            shortName: baseCatData.groom?.shortName?.trim() || snapGroomShort.trim() || undefined,
            birthOrder: baseCatData.groom?.birthOrder?.trim() || snapGroomBirthOrder.trim() || undefined,
            avatarUrl: baseCatData.groom?.avatarUrl?.trim() || snapGroomAvatar.trim() || undefined,
            phone: baseCatData.groom?.phone?.trim() || snapGroomPhone.trim() || undefined,
            address: baseCatData.groom?.address?.trim() || snapGroomAddress.trim() || undefined,
            parents: (baseCatData.groom?.parents?.fatherName || baseCatData.groom?.parents?.motherName || baseCatData.groom?.parents?.address || snapGroomFather.trim() || snapGroomMother.trim() || snapGroomAddress.trim())
              ? {
                ...(baseCatData.groom?.parents ?? {}),
                fatherName: baseCatData.groom?.parents?.fatherName?.trim() || snapGroomFather.trim() || undefined,
                motherName: baseCatData.groom?.parents?.motherName?.trim() || snapGroomMother.trim() || undefined,
                address: baseCatData.groom?.parents?.address?.trim() || snapGroomAddress.trim() || undefined,
              }
              : undefined,
          },
          bride: {
            ...(baseCatData.bride ?? {}),
            fullName: resolvedBrideName,
            shortName: baseCatData.bride?.shortName?.trim() || snapBrideShort.trim() || undefined,
            birthOrder: baseCatData.bride?.birthOrder?.trim() || snapBrideBirthOrder.trim() || undefined,
            avatarUrl: baseCatData.bride?.avatarUrl?.trim() || snapBrideAvatar.trim() || undefined,
            phone: baseCatData.bride?.phone?.trim() || snapBridePhone.trim() || undefined,
            address: baseCatData.bride?.address?.trim() || snapBrideAddress.trim() || undefined,
            parents: (baseCatData.bride?.parents?.fatherName || baseCatData.bride?.parents?.motherName || baseCatData.bride?.parents?.address || snapBrideFather.trim() || snapBrideMother.trim() || snapBrideAddress.trim())
              ? {
                ...(baseCatData.bride?.parents ?? {}),
                fatherName: baseCatData.bride?.parents?.fatherName?.trim() || snapBrideFather.trim() || undefined,
                motherName: baseCatData.bride?.parents?.motherName?.trim() || snapBrideMother.trim() || undefined,
                address: baseCatData.bride?.parents?.address?.trim() || snapBrideAddress.trim() || undefined,
              }
              : undefined,
          },
          loveStory: (baseCatData.loveStory || snapLoveStory).map((item: any) => ({
            title: item.title?.trim() || "Kỷ niệm",
            date: item.date?.trim() || "",
            description: item.description?.trim() || undefined,
            imageUrl: item.imageUrl?.startsWith("blob:") ? undefined : item.imageUrl || undefined,
          })),
          photos: validPhotos,
          timelineEvents: snapTimelineEvents.length > 0 ? snapTimelineEvents : (baseCatData.timelineEvents ?? []),
          dressCode: {
            title: snapDressCodeTitle.trim() || undefined,
            description: snapDressCodeDescription.trim() || undefined,
            colors: snapDressCodeColors.filter((c) => c.trim().length > 0),
            note: snapDressCodeNote.trim() || undefined,
          },
          weddingPass: {
            enabled: weddingPassEnabled,
            passType,
            title: passTitle.trim() || undefined,
            departing: passDeparting.trim() || undefined,
            arriving: passArriving.trim() || undefined,
            gate: passGate.trim() || undefined,
            seat: passSeat.trim() || undefined,
            boardingTime: passBoardingTime.trim() || undefined,
            passengerName: `${resolvedGroomName} & ${resolvedBrideName}`,
            waxSealStyle: passWaxSealStyle,
            ribbonStyle: passRibbonStyle,
            flowerCornerStyle: passFlowerStyle,
            note: passNote.trim() || undefined,
          },
        }
        : category === "BIRTHDAY"
          ? {
            celebrantName: baseCatData.celebrantName?.trim() || snapCelebrantName.trim() || "Chủ Tiệc",
            age: Number(baseCatData.age) || Number(snapAge) || 18,
            events: formattedEvents,
          }
          : {
            babyName: baseCatData.babyName?.trim() || snapBabyName.trim() || "Bé Yêu",
            nickname: baseCatData.nickname?.trim() || snapNickname.trim() || undefined,
            gender: baseCatData.gender ?? snapGender ?? "OTHER",
            birthDate: baseCatData.birthDate || new Date().toISOString(),
            weight: baseCatData.weight?.trim() || snapWeight.trim() || undefined,
            height: baseCatData.height?.trim() || snapHeight.trim() || undefined,
            ceremonyType: baseCatData.ceremonyType || snapCeremonyType,
            events: formattedEvents,
          }),
    };

    const payload: Record<string, unknown> = {
      slug: cleanSlug,
      templateSlug: cleanTemplateSlug,
      openingEffect,
      fallingEffect,
      primaryColor,
      fontFamily,
      isAutoPlay,
      greetingMessage: greetingMessage?.trim() || undefined,
      photos: validPhotos,
      events: formattedEvents,
      categoryData: categoryDataPayload,
      data: categoryDataPayload,
    };

    // Luôn ưu tiên timestamp mới nhất từ expectedUpdatedAtRef để chống 409
    const activeExpectedUpdatedAt = expectedUpdatedAtRef.current || expectedUpdatedAt;
    if (!forceOverwrite && activeExpectedUpdatedAt) {
      payload.expectedUpdatedAt = activeExpectedUpdatedAt;
    }
    if (musicUrlPayload !== undefined) {
      payload.musicUrl = musicUrlPayload;
    }
    if (bankingPrimary !== undefined) {
      payload.bankingPrimary = bankingPrimary;
    }
    if (bankingSecondary !== undefined) {
      payload.bankingSecondary = bankingSecondary;
    }

    try {
      // Đảm bảo mọi ảnh blob:/data:image/ trong photos và categoryData (canvasDocument, cover, avatar, album3d...)
      // đều được tải lên máy chủ trước khi lưu để tránh lỗi 400 BASE64_NOT_ALLOWED
      const uploadedBundle = await ensureUploadedImagesInPayload({
        photos: payload.photos,
        categoryData: payload.categoryData,
      });
      payload.photos = uploadedBundle.photos;
      payload.categoryData = uploadedBundle.categoryData;
      payload.data = uploadedBundle.categoryData;

      const res = await ApiClient.request<{ id: string; slug: string; updatedAt?: string }>(`/cards/${cardId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      if (!res.success) {
        if (res.status === 409 && ((res as any).code === "CARD_VERSION_CONFLICT" || res.error?.includes("phiên khác"))) {
          const serverUpdatedAt = (res.details as any)?.currentUpdatedAt;
          if (serverUpdatedAt) {
            const nextIso = new Date(serverUpdatedAt).toISOString();
            expectedUpdatedAtRef.current = nextIso;
            setExpectedUpdatedAt(nextIso);
          }

          // Tự động retry 1 lần nếu là auto-save và có timestamp mới từ server
          if (!navigate && !forceOverwrite && serverUpdatedAt) {
            console.warn("Đồng bộ timestamp phiên làm việc mới nhất từ máy chủ, tự động lưu lại...");
            return persistCard(draftSnapshot, false, false);
          }

          setConflictModalOpen(true);
          return;
        }
        const fieldErrStr = (res as any).fieldErrors
          ? Object.entries((res as any).fieldErrors)
            .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(", ") : String(msgs)}`)
            .join("; ")
          : "";
        const detailsErrStr = Array.isArray((res as any).details)
          ? (res as any).details
            .map((d: { field?: string; message?: string }) => (d.field ? `${d.field}: ${d.message}` : d.message))
            .filter(Boolean)
            .join("; ")
          : "";
        const errorDetails = fieldErrStr || detailsErrStr;
        throw new Error(res.error
          ? `${res.error}${errorDetails ? ` (${errorDetails})` : ""}`
          : "Không thể lưu thay đổi. Vui lòng kiểm tra lại thông tin.");
      }

      const updatedCard = res.data as any;
      if (updatedCard?.updatedAt) {
        const nextIso = new Date(updatedCard.updatedAt).toISOString();
        expectedUpdatedAtRef.current = nextIso;
        setExpectedUpdatedAt(nextIso);
      }

      if (navigate) confetti({ particleCount: 60, spread: 70, origin: { y: 0.5 }, colors: ["#BE944E", "#D4AF37", "#FFFFFF"] });
      setSaveError(null);
      setSuccessToast(navigate);
      if (draftRevisionRef.current === saveRevision) setHasUnsavedChanges(false);
      if (navigate) setTimeout(() => {
        setSuccessToast(false);
        router.push(`/thiep/${cleanSlug}`);
      }, 1800);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Không thể kết nối máy chủ. Dữ liệu của bạn vẫn được giữ nguyên.");
      if (!navigate) throw error;
    } finally {
      setSaving(false);
      isSavingInFlightRef.current = false;
      // Nếu có lượt lưu tiếp theo trong hàng đợi, thực thi ngay với snapshot và expectedUpdatedAt mới nhất
      if (pendingSaveArgsRef.current) {
        const nextArgs = pendingSaveArgsRef.current;
        pendingSaveArgsRef.current = null;
        void persistCard(nextArgs.draftSnapshot, nextArgs.navigate, nextArgs.forceOverwrite);
      }
    }
  };
  const handleSaveCard = () => { void persistCard(undefined, true); };

  // ────────────────────────────────────────────────────────────────
  // LOADING SCREEN
  // ────────────────────────────────────────────────────────────────

  const { openAuthModal } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#BE944E]/10 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-[#BE944E] animate-spin" />
          </div>
          <p className="text-sm text-stone-600 font-serif">Đang tải dữ liệu thiệp...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    const isAuthError = loadError.toLowerCase().includes("đăng nhập") || loadError.includes("401") || loadError.toLowerCase().includes("phiên");
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center p-6">
        <div role="alert" className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="font-serif text-xl font-bold text-stone-900">
            {isAuthError ? "Yêu Cầu Đăng Nhập" : "Không thể mở thiệp"}
          </h1>
          <p className="mt-2 text-sm text-rose-700">{loadError}</p>
          <div className="mt-5 flex justify-center gap-3">
            {isAuthError ? (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="min-h-11 rounded-xl bg-[#BE944E] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#a8813f] transition"
              >
                Đăng Nhập Lại
              </button>
            ) : (
              <>
                <Link href="/dashboard/cards" className="min-h-11 rounded-xl border px-4 py-2.5 text-sm font-semibold">Quay lại</Link>
                <button type="button" onClick={() => setLoadAttempt((value) => value + 1)} className="min-h-11 rounded-xl bg-[#BE944E] px-4 py-2.5 text-sm font-bold text-white">Thử lại</button>
              </>
            )}
          </div>
        </div>
      </main>
    );
  }

  // ────────────────────────────────────────────────────────────────
  // RENDER
  // ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#F8F6F0] flex flex-col font-sans text-stone-900 selection:bg-amber-200">
      {/* Hidden audio element for previewing songs */}
      <audio ref={previewAudioRef} onEnded={() => setTestPlayingSrc(null)} />

      {/* Hidden file inputs */}
      <input
        ref={photoInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={handlePhotoFileChange}
      />
      <input
        ref={musicInputRef}
        type="file"
        accept="audio/mp3,audio/mpeg,audio/wav,audio/ogg,audio/m4a"
        className="hidden"
        onChange={handleMusicFileChange}
      />

      {/* ── TOP HEADER ── */}
      {/* ── TOP HEADER (CHỈ HIỂN THỊ KHI Ở CHẾ ĐỘ BIỂU MẪU) ── */}
      {editorMode !== "canvas" && (
        <header className="h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-[#E8E2D6] px-3 sm:px-6 flex items-center justify-between sticky top-0 z-40 shadow-2xs">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <Link
              href="/dashboard/cards"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition shrink-0"
              title="Quay lại danh sách thiệp"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-serif font-bold text-sm sm:text-lg text-stone-900 tracking-tight flex items-center gap-1.5 truncate">
                  <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#BE944E] shrink-0" />
                  <span className="truncate">Chỉnh Sửa Thiệp</span>
                </h1>
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-[#BE944E]/15 text-[#966E29] text-[11px] font-bold shrink-0">
                  {category === "WEDDING" ? "Thiệp Cưới" : category === "BIRTHDAY" ? "Sinh Nhật" : "Thôi Nôi"}
                </span>
              </div>
              <p className="hidden sm:flex items-center gap-2 text-[11px] text-stone-400 font-mono truncate">
                <span>/thiep/<span className="text-[#BE944E] font-bold">{slug}</span></span>
                <span className={`text-[10px] px-2 py-0.2 rounded-full font-bold uppercase ${cardStatus === "ACTIVE"
                  ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                  : "bg-stone-100 text-stone-600 border border-stone-200"
                  }`}>
                  {cardStatus === "ACTIVE" ? "Đang hoạt động" : "Bản nháp"}
                </span>
              </p>
            </div>
          </div>

          {/* CENTER: MODE SWITCHER & DEVICE TOGGLE */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-stone-100 p-0.5 sm:p-1 rounded-xl border border-stone-200 gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={() => setEditorMode("canvas")}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold text-stone-600 hover:text-stone-900 flex items-center gap-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden xs:inline">Studio</span>
                <span>Trực Quan</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("form")}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-stone-900 shadow-2xs flex items-center gap-1.5 transition"
              >
                <Pencil className="w-3.5 h-3.5 text-[#BE944E]" />
                <span className="hidden xs:inline">Biểu</span>
                <span>Mẫu</span>
              </button>
            </div>

            {/* Form mode only on mobile: Edit / Preview Switcher */}
            <div className="flex lg:hidden items-center bg-stone-100 p-0.5 sm:p-1 rounded-xl border border-stone-200 gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileViewMode("edit")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 sm:gap-1.5 transition ${mobileViewMode === "edit"
                  ? "bg-white text-stone-900 shadow-2xs"
                  : "text-stone-500 hover:text-stone-800"
                  }`}
              >
                <span>Nhập Liệu</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileViewMode("preview")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 sm:gap-1.5 transition ${mobileViewMode === "preview"
                  ? "bg-[#BE944E] text-white shadow-2xs"
                  : "text-stone-500 hover:text-stone-800"
                  }`}
              >
                <Eye className="w-3 h-3" />
                <span>Xem</span>
              </button>
            </div>

            {/* Form mode only on desktop: Device Preview Toggle */}
            <div className="hidden lg:flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200 gap-1">
              {[
                { key: "mobile", icon: <Smartphone className="w-3.5 h-3.5" />, label: "Mobile" },
                { key: "tablet", icon: <Tablet className="w-3.5 h-3.5" />, label: "Tablet" },
                { key: "desktop", icon: <Laptop className="w-3.5 h-3.5" />, label: "Desktop" },
              ].map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setPreviewDevice(d.key as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${previewDevice === d.key ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-800"
                    }`}
                >
                  {d.icon}
                  <span>{d.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT: SAVE & PREVIEW */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* NÚT XEM TRƯỚC TOÀN MÀN HÌNH (GUEST SIMULATOR) */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowFullscreenPreviewModal(true)}
              className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold transition cursor-pointer shadow-2xs shrink-0"
              title="Xem trước thiệp cưới thực tế như khách mời trên điện thoại, máy tính"
            >
              <Eye className="w-3.5 h-3.5 text-amber-700" />
              <span>Xem Trước</span>
            </motion.button>

            <Link
              href={`/thiep/${slug}`}
              target="_blank"
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-200 text-stone-600 text-xs font-semibold hover:bg-stone-50 transition"
              title="Mở liên kết thiệp công khai (tab mới)"
            >
              <span>Mở Link</span>
            </Link>

            {/* QUICK FILL MODAL TRIGGER */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowApplyProfileModal(true)}
              className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold transition cursor-pointer shadow-2xs shrink-0"
              title="Lấy dữ liệu từ Hồ Sơ Cưới tài khoản đưa vào thiệp"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span>Áp Dụng Từ Hồ Sơ</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowQuickFill(true)}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition cursor-pointer shadow-2xs shrink-0"
            >
              <span>Điền Nhanh</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleSaveCard}
              disabled={saving}
              className="px-3.5 sm:px-6 py-2 rounded-full bg-gradient-to-r from-[#B68837] via-[#D8B062] to-[#A2772A] hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider sm:tracking-widest shadow-md flex items-center gap-1.5 sm:gap-2 cursor-pointer transition disabled:opacity-60 shrink-0"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? "Đang lưu..." : "Lưu Thay Đổi"}</span>
            </motion.button>
          </div>
        </header>
      )}

      {/* ── SUCCESS TOAST ── */}
      <AnimatePresence>
        {saveError && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] rounded-2xl bg-rose-600 px-6 py-3 text-sm font-bold text-white shadow-xl"
          >
            {saveError}
          </motion.div>
        )}
        {successToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-bold shadow-xl flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            Lưu thành công! Đang chuyển trang...
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── WORKSPACE (CANVAS STUDIO vs FORM) ── */}
      {editorMode === "canvas" ? (
        <VisualCardEditor
          draft={previewCard}
          templateSlug={templateSlug || selectedTemplate}
          onSave={(snapshot) => persistCard(snapshot, false)}
          isVip={isVipExperience}
          onDraftChange={handleDraftChange}
          backUrl="/dashboard/cards"
          previewUrl={`/thiep/${slug}`}
          isSaving={saving}
          showTopBar={true}
          onSwitchToForm={() => setEditorMode("form")}
        >
          {category === "WEDDING" && (
            <WeddingView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />
          )}
          {category === "BIRTHDAY" && (
            <BirthdayView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />
          )}
          {category === "NEWBORN" && (
            <NewbornView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />
          )}
        </VisualCardEditor>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row-reverse overflow-hidden">

          {/* ══════════════════════════════════════════════════ */}
          {/* CỘT PHẢI: FORM CHỈNH SỬA                         */}
          {/* ══════════════════════════════════════════════════ */}
          <div className={`w-full lg:w-[500px] xl:w-[580px] bg-white lg:border-l border-[#EAE2D6] flex flex-col h-[calc(100dvh-56px)] sm:h-[calc(100dvh-64px)] shadow-xs ${mobileViewMode === "preview" ? "hidden lg:flex" : "flex"
            }`}>
            {/* STICKY TOP TAB BAR */}
            <div className="border-b border-[#E8E2D6] bg-[#FAF8F5]/95 backdrop-blur-md px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 sticky top-0 z-30 shadow-2xs">
              {EDIT_TABS.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key as any)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 transition cursor-pointer min-h-[38px] ${activeTab === tab.key
                      ? "bg-[#BE944E] text-white shadow-xs"
                      : "text-stone-600 bg-white hover:bg-stone-100 hover:text-stone-900 border border-stone-200/80"
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT (SCROLLABLE) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

              {/* ══ TAB 1: GIAO DIỆN ══ */}
              {activeTab === "theme" && (
                <div className="space-y-5 sm:space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                      <Palette className="w-4 h-4 text-[#BE944E]" />
                      <span>Chọn Danh Mục & Phong Cách</span>
                    </h3>
                    <p className="text-xs text-stone-500">Tùy biến tông màu hoàng gia và hiệu ứng mở phong bì.</p>
                  </div>

                  {/* Danh mục */}
                  <div className="flex items-center gap-2">
                    <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-tr from-[#B68837] to-[#E2BC6A] text-white border border-amber-600 shadow-sm flex items-center gap-2 font-bold text-xs">
                      <Heart className="w-4 h-4 fill-white/20" />
                      <span>Thiệp Cưới Hoàng Gia</span>
                    </div>
                  </div>

                  {/* Mẫu thiệp preset */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2.5">
                      Bộ Sưu Tập Mẫu Thiệp
                    </label>
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                      {TEMPLATE_PRESETS.map((tpl) => (
                        <div
                          key={tpl.id}
                          onClick={() => {
                            setSelectedTemplate(tpl.id);
                            setTemplateSlug(tpl.id);
                            setPrimaryColor(tpl.color);
                            setFontFamily(tpl.font);
                            if (categoryDataRef.current) {
                              categoryDataRef.current = {
                                ...categoryDataRef.current,
                                canvasDocument: undefined,
                                canvasElements: undefined,
                              };
                            }
                            setHasUnsavedChanges(true);
                          }}
                          className={`rounded-2xl border p-3 cursor-pointer transition relative overflow-hidden flex flex-col justify-between h-28 sm:h-32 group ${selectedTemplate === tpl.id
                            ? "border-2 border-[#BE944E] ring-2 ring-[#BE944E]/30 bg-amber-50/40 shadow-md"
                            : "border-stone-200 hover:border-[#BE944E]/50 bg-white"
                            }`}
                        >
                          <div
                            className="absolute inset-0 opacity-15 bg-cover bg-center group-hover:scale-105 transition-transform"
                            style={{ backgroundImage: `url(${tpl.bg})` }}
                          />
                          <div className="relative z-10 flex items-center justify-between">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/50 text-amber-200 uppercase">{tpl.tag}</span>
                            <span className="w-3.5 h-3.5 rounded-full border border-white shadow-xs" style={{ backgroundColor: tpl.color }} />
                          </div>
                          <div className="relative z-10">
                            <h4 className="text-xs font-serif font-bold text-stone-900 leading-snug">{tpl.name}</h4>
                            <span className="text-[10px] text-stone-500 font-mono">{tpl.font}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Màu sắc */}
                  <div className="space-y-3 p-3.5 sm:p-4 rounded-2xl bg-stone-50 border border-stone-200">
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">Màu Chủ Đạo</label>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {COLOR_PRESETS.map((clr) => (
                        <button
                          key={clr.hex}
                          type="button"
                          onClick={() => setPrimaryColor(clr.hex)}
                          className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer min-h-[38px] ${primaryColor === clr.hex
                            ? "bg-white border-stone-800 text-stone-900 shadow-sm"
                            : "bg-white/80 border-stone-200 text-stone-600 hover:bg-white"
                            }`}
                        >
                          <span className="w-3 h-3 rounded-full border shrink-0" style={{ backgroundColor: clr.hex }} />
                          <span className="text-[11px] sm:text-xs">{clr.name}</span>
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <input
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="w-9 h-9 rounded-lg cursor-pointer border border-stone-200 p-0.5"
                      />
                      <span className="text-xs font-mono font-bold text-stone-700">Mã màu: {primaryColor}</span>
                    </div>
                  </div>

                  {/* Hiệu ứng */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1.5">Hiệu Ứng Phong Bì</label>
                      <select
                        value={openingEffect}
                        onChange={(e) => setOpeningEffect(e.target.value as any)}
                        className="w-full px-3 py-2.5 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-medium min-h-[44px] sm:min-h-[38px]"
                      >
                        <option value="NONE">Không hiệu ứng (Mở trực tiếp)</option>
                        <option value="WAX_SEAL">Con dấu sáp hoàng gia</option>
                        <option value="GATE_OPEN">Cổng hoa mở 2 cánh (VIP)</option>
                        <option value="GIFT_BOX">Hộp quà tình yêu 3D (VIP)</option>
                        <option value="ROYAL_CURTAIN">Màn nhung sân khấu (VIP)</option>
                        <option value="ORIENTAL_DOOR">Cửa cung đình Song Hỷ (VIP)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1.5">Hiệu Ứng Rơi</label>
                      <select
                        value={fallingEffect}
                        onChange={(e) => setFallingEffect(e.target.value as any)}
                        className="w-full px-3 py-2.5 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-medium min-h-[44px] sm:min-h-[38px]"
                      >
                        <option value="PETAL">Cánh Hoa Hồng Bay</option>
                        <option value="HEART">Trái Tim Tình Yêu</option>
                        <option value="SNOW">Tuyết Rơi Lãng Mạn</option>
                        <option value="CONFETTI">Kim Tuyến Pháo Hoa</option>
                        <option value="BALLOON">Bóng Bay Rực Rỡ</option>
                        <option value="NONE">Tắt Hiệu Ứng</option>
                      </select>
                    </div>
                  </div>

                  {/* Slug */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                        Đường Dẫn Thiệp (Slug URL)
                      </label>
                      {checkingSlug ? (
                        <span className="text-[11px] text-stone-400 font-normal flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin text-[#BE944E]" />
                          Đang kiểm tra...
                        </span>
                      ) : slugAvailable === true ? (
                        <span className="text-[11px] text-emerald-600 font-bold">✓ Có thể sử dụng</span>
                      ) : slugAvailable === false && slugError ? (
                        <span className="text-[11px] text-rose-600 font-medium">✗ {slugError}</span>
                      ) : null}
                    </div>
                    <div className={`flex items-center text-xs rounded-xl border ${cardStatus === "ACTIVE"
                      ? "border-stone-200 bg-stone-100 cursor-not-allowed opacity-80"
                      : slugAvailable === false
                        ? "border-rose-300 bg-rose-50/40"
                        : "border-stone-200 bg-stone-50"
                      } px-3.5 py-2 sm:py-2.5 min-h-[44px] sm:min-h-[38px]`}>
                      <span className="text-stone-400 font-mono shrink-0">cardvite.vn/thiep/</span>
                      <input
                        type="text"
                        disabled={cardStatus === "ACTIVE"}
                        value={slug}
                        onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                        className="font-bold font-mono text-base sm:text-xs text-[#BE944E] bg-transparent focus:outline-none flex-1 ml-1 py-1 disabled:cursor-not-allowed"
                      />
                    </div>
                    {cardStatus === "ACTIVE" && (
                      <p className="text-[11px] text-amber-700 mt-1.5 font-medium flex items-center gap-1">
                        ⚠️ Thiệp đã kích hoạt (ACTIVE). Đường dẫn bị khoá để bảo đảm liên kết của khách mời luôn hoạt động.
                      </p>
                    )}
                    {cardStatus !== "ACTIVE" && slugAvailable === false && slugError && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{slugError}</p>
                    )}
                  </div>
                </div>
              )}

              {/* ══ TAB: HOẠT ẢNH THÀNH PHẦN ══ */}
              {activeTab === "animations" && (
                <ElementAnimationsStudio
                  value={elementAnimations}
                  onChange={(val) => {
                    setElementAnimations(val);
                    setHasUnsavedChanges(true);
                  }}
                  primaryColor={primaryColor}
                />
              )}

              {/* ══ TAB: VÉ CƯỚI & CON DẤU ══ */}
              {activeTab === "tickets" && (
                <div className="space-y-5 sm:space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                      <Ticket className="w-4 h-4 text-[#BE944E]" />
                      <span>Vé Mời VIP, Con Dấu & Phụ Kiện</span>
                    </h3>
                    <p className="text-xs text-stone-500">
                      Bật thẻ vé máy bay cưới, vé xem phim điện ảnh hoặc con dấu sáp niêm phong hoàng gia.
                    </p>
                  </div>

                  {/* Toggle Enable */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50/80 to-white border border-amber-200/80 flex items-center justify-between gap-3 shadow-xs">
                    <div>
                      <span className="text-xs font-bold text-stone-900 block">Kích Hoạt Vé Mời VIP / Boarding Pass</span>
                      <span className="text-[11px] text-stone-500">Hiển thị thẻ vé máy bay tình yêu hoặc vé xem phim trong thiệp</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={weddingPassEnabled}
                        onChange={(e) => {
                          setWeddingPassEnabled(e.target.checked);
                          setHasUnsavedChanges(true);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#BE944E]"></div>
                    </label>
                  </div>

                  {weddingPassEnabled && (
                    <div className="space-y-4">
                      {/* Choose Pass Type */}
                      <div>
                        <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
                          Phong Cách Vé Mời
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {[
                            {
                              type: "boarding-pass",
                              title: "Vé Máy Bay Cưới",
                              desc: "Boarding Pass First Class",
                              icon: Plane,
                            },
                            {
                              type: "cinema-ticket",
                              title: "Vé Xem Phim Cổ Điển",
                              desc: "Cinema Ticket Vintage",
                              icon: Film,
                            },
                            {
                              type: "vintage-stamp",
                              title: "Bưu Thiếp & Tem Thư",
                              desc: "Love Postage Stamp",
                              icon: Stamp,
                            },
                          ].map((t) => (
                            <button
                              key={t.type}
                              type="button"
                              onClick={() => {
                                setPassType(t.type as any);
                                setHasUnsavedChanges(true);
                              }}
                              className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col gap-1 ${passType === t.type
                                ? "border-[#BE944E] bg-amber-50/60 ring-2 ring-amber-400/30"
                                : "border-stone-200 bg-white hover:bg-stone-50"
                                }`}
                            >
                              <div className="flex items-center justify-between">
                                <t.icon className={`w-4 h-4 ${passType === t.type ? "text-[#BE944E]" : "text-stone-500"}`} />
                                {passType === t.type && <span className="text-[10px] text-amber-700 font-bold">✓ Đang chọn</span>}
                              </div>
                              <span className="text-xs font-bold text-stone-800">{t.title}</span>
                              <span className="text-[10px] text-stone-400">{t.desc}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Ticket details form */}
                      <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3.5">
                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">Tiêu Đề Vé Mời</label>
                          <input
                            type="text"
                            value={passTitle}
                            onChange={(e) => {
                              setPassTitle(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            placeholder="Boarding Pass to Happily Ever After"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200 font-medium"
                          />
                        </div>

                        {passType === "boarding-pass" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-stone-700 mb-1">Khởi Hành (Departing)</label>
                              <input
                                type="text"
                                value={passDeparting}
                                onChange={(e) => {
                                  setPassDeparting(e.target.value);
                                  setHasUnsavedChanges(true);
                                }}
                                placeholder="Độc Thân (Single Life)"
                                className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-stone-700 mb-1">Điểm Đến (Arriving)</label>
                              <input
                                type="text"
                                value={passArriving}
                                onChange={(e) => {
                                  setPassArriving(e.target.value);
                                  setHasUnsavedChanges(true);
                                }}
                                placeholder="Hôn Nhân (Marriage)"
                                className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200 text-amber-900 font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-stone-700 mb-1">Cửa Khởi Hành (Gate)</label>
                              <input
                                type="text"
                                value={passGate}
                                onChange={(e) => {
                                  setPassGate(e.target.value);
                                  setHasUnsavedChanges(true);
                                }}
                                placeholder="GATE 126"
                                className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-stone-700 mb-1">Hàng Ghế (Seat)</label>
                              <input
                                type="text"
                                value={passSeat}
                                onChange={(e) => {
                                  setPassSeat(e.target.value);
                                  setHasUnsavedChanges(true);
                                }}
                                placeholder="SEAT 01A & 01B"
                                className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200 font-mono"
                              />
                            </div>
                          </div>
                        )}

                        {/* Wax Seal Selector */}
                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">Con Dấu Sáp Niêm Phong (Wax Seal)</label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {[
                              { id: "dove-rose-gold", label: "Chim Bồ Câu & Ngọc Trai", img: "/images/decor/wax-seal-dove-rose-gold.png" },
                              { id: "song-hy-red", label: "Chữ Hỷ Đỏ Son", img: "/images/decor/peony-red-envelope.png" },
                              { id: "none", label: "Không Dùng Dấu Sáp", img: "" },
                            ].map((ws) => (
                              <button
                                key={ws.id}
                                type="button"
                                onClick={() => {
                                  setPassWaxSealStyle(ws.id as any);
                                  setHasUnsavedChanges(true);
                                }}
                                className={`p-2 rounded-xl border flex items-center gap-2 text-left transition cursor-pointer ${passWaxSealStyle === ws.id
                                  ? "border-amber-400 bg-amber-50/70 ring-1 ring-amber-400"
                                  : "border-stone-200 bg-white hover:bg-stone-50"
                                  }`}
                              >
                                {ws.img ? (
                                  <img src={ws.img} alt={ws.label} className="w-8 h-8 object-contain shrink-0" />
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-400 text-[10px]">Tắt</div>
                                )}
                                <span className="text-[11px] font-bold text-stone-800 line-clamp-1">{ws.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Accessories: Silk Ribbon & Floral Corner */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">Nơ Lụa Satin Trang Trí</label>
                            <select
                              value={passRibbonStyle}
                              onChange={(e) => {
                                setPassRibbonStyle(e.target.value as any);
                                setHasUnsavedChanges(true);
                              }}
                              className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200 font-medium"
                            >
                              <option value="silk-champagne">Nơ Lụa Satin Champagne Hoàng Gia</option>
                              <option value="none">Không Dùng Nơ</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-stone-700 mb-1">Hoa Lá Màu Nước Góc Thiệp</label>
                            <select
                              value={passFlowerStyle}
                              onChange={(e) => {
                                setPassFlowerStyle(e.target.value as any);
                                setHasUnsavedChanges(true);
                              }}
                              className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200 font-medium"
                            >
                              <option value="peony-blush">Cụm Hoa Mẫu Đơn & Mao Lương</option>
                              <option value="olive-gold">Cành Ô Liu Viền Nhũ Vàng</option>
                              <option value="none">Không Dùng Hoa Góc</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">Thông Điệp / Lời Nhắn Trên Vé</label>
                          <textarea
                            rows={2}
                            value={passNote}
                            onChange={(e) => {
                              setPassNote(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            placeholder="Vé mời danh dự dành riêng cho quý khách tham dự ngày hạnh phúc viên mãn..."
                            className="w-full p-2.5 text-xs rounded-xl bg-white border border-stone-200 leading-relaxed"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ══ TAB 2: CẶP ĐÔI ══ */}
              {activeTab === "couple" && (
                <div className="space-y-5 sm:space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                      <Heart className="w-4 h-4 text-[#BE944E]" />
                      <span>Thông Tin Cô Dâu & Chú Rể</span>
                    </h3>
                    <p className="text-xs text-stone-500">Điền đầy đủ tên tuổi và thông tin phụ mẫu hai bên.</p>
                  </div>

                  {/* Chú Rể */}
                  <div className="p-3.5 sm:p-5 rounded-2xl bg-amber-50/40 border border-amber-200/60 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#BE944E]" />
                      <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">Nhà Trai • Chú Rể</h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tên Đầy đủ</label>
                        <input type="text" value={groomName} onChange={(e) => setGroomName(e.target.value)} placeholder="Trần Minh Quân" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-semibold min-h-[44px] sm:min-h-[38px]" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tên Thân Mật</label>
                        <input type="text" value={groomShort} onChange={(e) => setGroomShort(e.target.value)} placeholder="Minh Quân" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-1">Thứ Bậc</label>
                        <input type="text" value={groomBirthOrder} onChange={(e) => setGroomBirthOrder(e.target.value)} placeholder="Trưởng Nam" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-1">Họ Tên Cha</label>
                        <input type="text" value={groomFather} onChange={(e) => setGroomFather(e.target.value)} placeholder="Trần Văn Hùng" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-1">Họ Tên Mẹ</label>
                        <input type="text" value={groomMother} onChange={(e) => setGroomMother(e.target.value)} placeholder="Lê Thị Mai" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] text-stone-500 mb-1">Địa Chỉ Nhà Trai (Phụ Huynh)</label>
                      <input type="text" value={groomAddress} onChange={(e) => setGroomAddress(e.target.value)} placeholder="82 Trần Phú, phường Nha Trang, tỉnh Khánh Hòa" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                    </div>
                  </div>

                  {/* Cô Dâu */}
                  <div className="p-3.5 sm:p-5 rounded-2xl bg-rose-50/40 border border-rose-200/60 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">Nhà Gái • Cô Dâu</h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tên Đầy đủ</label>
                        <input type="text" value={brideName} onChange={(e) => setBrideName(e.target.value)} placeholder="Nguyễn Thu Hà" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-semibold min-h-[44px] sm:min-h-[38px]" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tên Thân Mật</label>
                        <input type="text" value={brideShort} onChange={(e) => setBrideShort(e.target.value)} placeholder="Thu Hà" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-1">Thứ Bậc</label>
                        <input type="text" value={brideBirthOrder} onChange={(e) => setBrideBirthOrder(e.target.value)} placeholder="Út Nữ" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-1">Họ Tên Cha</label>
                        <input type="text" value={brideFather} onChange={(e) => setBrideFather(e.target.value)} placeholder="Nguyễn Văn Dũng" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-500 mb-1">Họ Tên Mẹ</label>
                        <input type="text" value={brideMother} onChange={(e) => setBrideMother(e.target.value)} placeholder="Phạm Thu Cúc" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] text-stone-500 mb-1">Địa Chỉ Nhà Gái (Phụ Huynh)</label>
                      <input type="text" value={brideAddress} onChange={(e) => setBrideAddress(e.target.value)} placeholder="45 Lê Hồng Phong, phường Tuy Hòa, tỉnh Đắk Lắk" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                    </div>
                  </div>

                  {/* Lời ngỏ */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">Lời Ngỏ & Trích Dẫn Yêu Thương</label>
                    <textarea
                      rows={3}
                      value={greetingMessage}
                      onChange={(e) => setGreetingMessage(e.target.value)}
                      className="w-full p-3 text-base sm:text-xs rounded-xl bg-stone-50 border border-stone-200 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#BE944E]/30 min-h-[88px]"
                    />
                  </div>
                </div>
              )}

              {/* ══ TAB 3: CÂU CHUYỆN ══ */}
              {activeTab === "story" && (
                <div className="space-y-5 sm:space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                        <BookOpen className="w-4 h-4 text-[#BE944E]" />
                        <span>Love Story Timeline</span>
                      </h3>
                      <p className="text-xs text-stone-500">Ghi dấu những cột mốc ngọt ngào từ ngày đầu gặp gỡ.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLoveStory([...loveStory, { title: "Kỷ Niệm Mới", date: "20 . 10 . 2025", description: "Khoảnh khắc đáng nhớ cùng nhau sẻ chia." }])}
                      className="px-3.5 py-2 rounded-xl bg-[#FAF5EE] text-[#BE944E] border border-[#EAE0CD] text-xs font-bold flex items-center gap-1.5 hover:bg-[#BE944E] hover:text-white transition cursor-pointer min-h-[40px]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm Mốc</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    {loveStory.map((item, idx) => (
                      <div key={idx} className="p-3.5 sm:p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3 relative group">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[#BE944E] bg-white px-2.5 py-0.5 rounded-full border border-stone-200">
                            Cột mốc 0{idx + 1}
                          </span>
                          {loveStory.length > 1 && (
                            <button type="button" onClick={() => setLoveStory(loveStory.filter((_, i) => i !== idx))} className="text-stone-400 hover:text-rose-500 p-1.5 min-h-[36px] flex items-center justify-center">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-semibold text-stone-500 mb-1">Tiêu Đề</label>
                            <input type="text" value={item.title} onChange={(e) => { const u = [...loveStory]; u[idx].title = e.target.value; setLoveStory(u); }} className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-semibold min-h-[44px] sm:min-h-[38px]" />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-stone-500 mb-1">Thời Gian</label>
                            <input type="text" value={item.date} onChange={(e) => { const u = [...loveStory]; u[idx].date = e.target.value; setLoveStory(u); }} className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-500 mb-1">Nội Dung</label>
                          <textarea rows={2} value={item.description} onChange={(e) => { const u = [...loveStory]; u[idx].description = e.target.value; setLoveStory(u); }} className="w-full p-2.5 sm:p-3 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[72px]" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ══ TAB 4: LỊCH TRÌNH ══ */}
              {activeTab === "events" && (
                <div className="space-y-5 sm:space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                        <Calendar className="w-4 h-4 text-[#BE944E]" />
                        <span>Lịch Trình & Địa Điểm</span>
                      </h3>
                      <p className="text-xs text-stone-500">Cài đặt các buổi lễ và tích hợp Google Maps.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEvents([...events, { id: `event-${Date.now()}`, eventName: "Tiệc Cưới Báo Hỷ", eventDate: new Date(Date.now() + 16 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16), venueName: "Trung tâm Tiệc Cưới", address: "Địa chỉ tổ chức", mapUrl: "https://maps.google.com" }])}
                      className="px-3.5 py-2 rounded-xl bg-[#FAF5EE] text-[#BE944E] border border-[#EAE0CD] text-xs font-bold flex items-center gap-1.5 hover:bg-[#BE944E] hover:text-white transition cursor-pointer min-h-[40px]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm Buổi Lễ</span>
                    </button>
                  </div>
                  <div className="space-y-4">
                    {events.map((ev, idx) => (
                      <div key={ev.id || idx} className="p-3.5 sm:p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#BE944E] flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#BE944E]" />
                            <span>Buổi Lễ 0{idx + 1}</span>
                          </span>
                          {events.length > 1 && (
                            <button type="button" onClick={() => setEvents(events.filter((_, i) => i !== idx))} className="text-stone-400 hover:text-rose-500 p-1.5 min-h-[36px] flex items-center justify-center">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tên Sự Kiện</label>
                            <input type="text" value={ev.eventName} onChange={(e) => { const u = [...events]; u[idx].eventName = e.target.value; setEvents(u); }} className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-semibold min-h-[44px] sm:min-h-[38px]" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">Thời Gian</label>
                            <input type="datetime-local" value={typeof ev.eventDate === "string" ? ev.eventDate : new Date(ev.eventDate).toISOString().slice(0, 16)} onChange={(e) => { const u = [...events]; u[idx].eventDate = e.target.value; setEvents(u); }} className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-mono min-h-[44px] sm:min-h-[38px]" />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tên Địa Điểm</label>
                            <input type="text" value={ev.venueName} onChange={(e) => { const u = [...events]; u[idx].venueName = e.target.value; setEvents(u); }} className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">Ngày Âm Lịch</label>
                            <input type="text" value={ev.lunarDate || ""} onChange={(e) => { const u = [...events]; u[idx].lunarDate = e.target.value; setEvents(u); }} placeholder="Ngày 16 Tháng 09 Năm..." className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">Giờ Đón Khách (Tùy chọn)</label>
                            <input type="text" value={ev.welcomingTime || ""} onChange={(e) => { const u = [...events]; u[idx].welcomingTime = e.target.value; setEvents(u); }} placeholder="Ví dụ: 17:30" className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">Link Google Maps (Chỉ đường)</label>
                            <input type="url" value={ev.mapUrl || ""} onChange={(e) => { const u = [...events]; u[idx].mapUrl = e.target.value; setEvents(u); }} placeholder="https://maps.google.com/..." className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">Địa Chỉ Chi Tiết</label>
                          <input type="text" value={ev.address} onChange={(e) => { const u = [...events]; u[idx].address = e.target.value; setEvents(u); }} className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[44px] sm:min-h-[38px]" />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ── LỊCH TRÌNH TIỆC CƯỚI (TIMELINE CHI TIẾT) ── */}
                  <div className="pt-4 border-t border-stone-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#BE944E]" />
                          <span>Lịch Trình Tiệc Cưới (Timeline)</span>
                        </h4>
                        <p className="text-[11px] text-stone-500">Cài đặt các mốc thời gian đón khách, khai tiệc, cắt bánh...</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTimelineEvents([
                            ...timelineEvents,
                            { time: "20:00", title: "Giao lưu & Khiêu vũ", icon: "sparkles" },
                          ])
                        }
                        className="px-3 py-1.5 rounded-xl bg-[#FAF5EE] text-[#BE944E] border border-[#EAE0CD] hover:bg-[#BE944E] hover:text-white text-xs font-bold flex items-center gap-1 transition"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Thêm mốc</span>
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {timelineEvents.map((tItem, tIdx) => (
                        <div
                          key={tIdx}
                          className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200"
                        >
                          <input
                            type="text"
                            value={tItem.time}
                            onChange={(e) => {
                              const u = [...timelineEvents];
                              u[tIdx].time = e.target.value;
                              setTimelineEvents(u);
                            }}
                            placeholder="17:30"
                            className="w-20 px-2.5 py-2 text-xs font-bold font-mono rounded-lg bg-white border border-stone-200 text-center"
                          />
                          <input
                            type="text"
                            value={tItem.title}
                            onChange={(e) => {
                              const u = [...timelineEvents];
                              u[tIdx].title = e.target.value;
                              setTimelineEvents(u);
                            }}
                            placeholder="Tên hoạt động (Đón khách, Khai tiệc...)"
                            className="flex-1 px-3 py-2 text-xs font-medium rounded-lg bg-white border border-stone-200"
                          />
                          {timelineEvents.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setTimelineEvents(timelineEvents.filter((_, i) => i !== tIdx))}
                              className="p-1.5 text-stone-400 hover:text-rose-500 transition"
                              title="Xoá mốc này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ── QUY ĐỊNH TRANG PHỤC (DRESS CODE) ── */}
                  <div className="pt-4 border-t border-stone-200/80 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
                          <Palette className="w-3.5 h-3.5 text-[#BE944E]" />
                          <span>Trang Phục Dự Tiệc (Dress Code)</span>
                        </h4>
                        <p className="text-[11px] text-stone-500">Gợi ý tone màu trang phục cho khách mời.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tiêu Đề</label>
                        <input
                          type="text"
                          value={dressCodeTitle}
                          onChange={(e) => setDressCodeTitle(e.target.value)}
                          placeholder="DRESS CODE"
                          className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Mô Tả Phụ</label>
                        <input
                          type="text"
                          value={dressCodeDescription}
                          onChange={(e) => setDressCodeDescription(e.target.value)}
                          placeholder="Trang phục dự tiệc"
                          className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-stone-200"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-[11px] font-semibold text-stone-600">
                          Bảng Màu Trang Phục ({dressCodeColors.length} màu)
                        </label>
                        {dressCodeColors.length < 6 && (
                          <button
                            type="button"
                            onClick={() => setDressCodeColors([...dressCodeColors, "#BE944E"])}
                            className="text-xs text-[#BE944E] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            Thêm màu
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {dressCodeColors.map((col, cIdx) => (
                          <div
                            key={cIdx}
                            className="flex items-center gap-1.5 p-1.5 rounded-xl bg-stone-50 border border-stone-200"
                          >
                            <input
                              type="color"
                              value={col}
                              onChange={(e) => {
                                const updated = [...dressCodeColors];
                                updated[cIdx] = e.target.value;
                                setDressCodeColors(updated);
                              }}
                              className="w-7 h-7 rounded-lg cursor-pointer border border-stone-300 p-0.5"
                            />
                            <input
                              type="text"
                              value={col}
                              onChange={(e) => {
                                const updated = [...dressCodeColors];
                                updated[cIdx] = e.target.value;
                                setDressCodeColors(updated);
                              }}
                              className="w-20 px-1.5 py-1 text-[11px] font-mono font-bold text-stone-700 bg-white border border-stone-200 rounded"
                            />
                            {dressCodeColors.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setDressCodeColors(dressCodeColors.filter((_, i) => i !== cIdx))}
                                className="p-1 text-stone-400 hover:text-rose-500 cursor-pointer"
                                title="Xóa màu này"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ══ TAB 5: ALBUM ẢNH (với Upload Thực) ══ */}
              {activeTab === "gallery" && (
                <div className="space-y-5 sm:space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                      <ImageIcon className="w-4 h-4 text-[#BE944E]" />
                      <span>Album Ảnh Cưới</span>
                    </h3>
                    <p className="text-xs text-stone-500">
                      Kéo thả hoặc chạm để chọn ảnh tải lên. Hỗ trợ JPG, PNG, WEBP — tối đa 5MB/ảnh.
                    </p>
                  </div>

                  {/* BANNER ALBUM 3D & BÌA SAU (FOREVER & ALWAYS) */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-rose-50/70 border border-amber-200/90 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="size-8 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center font-bold shadow-2xs">
                          <BookOpen className="size-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-stone-900 text-xs">Cuốn Album 3D &amp; Bìa Màn Kết</h4>
                          <span className="text-[10px] text-amber-700 font-medium">Lật trang chân thực · VIP</span>
                        </div>
                      </div>
                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500 text-stone-950 shadow-2xs">
                        FOREVER &amp; ALWAYS
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 leading-relaxed font-light">
                      Tùy biến màn kết &ldquo;Forever &amp; Always&rdquo;, lời cảm ơn khách mời, hiệu ứng cánh hoa đào rơi và nhập ảnh hàng loạt từ Google Drive.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFormAlbum3DTab("backCover");
                          setShowFormAlbum3DModal(true);
                        }}
                        className="py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Pencil className="size-3.5" />
                        <span>Chỉnh Bìa Sau</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormAlbum3DTab("frontCover");
                          setShowFormAlbum3DModal(true);
                        }}
                        className="py-2 px-3 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-800 font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <BookOpen className="size-3.5 text-amber-600" />
                        <span>Chỉnh Bìa Trước</span>
                      </button>
                    </div>
                  </div>

                  {/* UPLOAD ZONE */}
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={handlePhotoDrop}
                    onClick={() => photoInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all ${isDragOver
                      ? "border-[#BE944E] bg-amber-50/80 scale-[1.01]"
                      : "border-stone-300 bg-stone-50 hover:border-[#BE944E]/60 hover:bg-amber-50/30"
                      }`}
                  >
                    <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all ${isDragOver ? "bg-[#BE944E] text-white" : "bg-white border border-stone-200 text-stone-400"}`}>
                      {uploadingPhotos ? (
                        <Loader2 className="w-6 h-6 animate-spin text-[#BE944E]" />
                      ) : (
                        <Upload className="w-6 h-6" />
                      )}
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-stone-700">
                        {uploadingPhotos ? "Đang tải ảnh lên..." : isDragOver ? "Thả ảnh vào đây!" : "Chạm để chọn ảnh từ máy"}
                      </p>
                      <p className="text-xs text-stone-400 mt-0.5">hoặc kéo thả ảnh vào khung này</p>
                    </div>
                    {!uploadingPhotos && (
                      <span className="text-[11px] px-3 py-1 rounded-full bg-white border border-stone-200 text-stone-500">
                        JPG · PNG · WEBP · Tối đa 5MB/ảnh
                      </span>
                    )}
                  </div>

                  {/* PHOTO GRID */}
                  {photos.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-stone-700 uppercase tracking-wider">{photos.length} Ảnh Đã Tải Lên</span>
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="text-xs text-[#BE944E] font-semibold hover:underline flex items-center gap-1 min-h-[36px]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Thêm ảnh
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                        {photos.map((photo, idx) => (
                          <div
                            key={photo.id || idx}
                            className="relative group rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-xs"
                          >
                            {/* Image */}
                            <div className="w-full aspect-[4/3] bg-stone-100 overflow-hidden">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photo.url}
                                alt={photo.caption || "Ảnh cưới"}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>

                            {/* Cover badge */}
                            {photo.isCover && (
                              <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs">
                                <Star className="w-2.5 h-2.5 fill-white" />
                                Ảnh Bìa
                              </div>
                            )}

                            {/* Mobile Action Buttons (Visible for touch screens) */}
                            <div className="absolute top-2 right-2 flex items-center gap-1.5 sm:hidden">
                              <button
                                type="button"
                                onClick={() => handleSetCover(photo.id!)}
                                title="Đặt làm ảnh bìa"
                                className={`w-7 h-7 rounded-full flex items-center justify-center shadow-md transition ${photo.isCover ? "bg-amber-500 text-white" : "bg-black/60 text-white"
                                  }`}
                              >
                                <Star className="w-3.5 h-3.5 fill-white" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePhoto(photo.id!)}
                                title="Xóa ảnh"
                                className="w-7 h-7 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Desktop Action Overlay (Hover) */}
                            <div className="hidden sm:flex absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => handleSetCover(photo.id!)}
                                title="Đặt làm ảnh bìa"
                                className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center hover:bg-amber-600 transition"
                              >
                                <Star className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCaption(editingCaption === photo.id ? null : photo.id!)}
                                title="Chỉnh caption"
                                className="w-8 h-8 rounded-full bg-white/90 text-stone-700 flex items-center justify-center hover:bg-white transition"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePhoto(photo.id!)}
                                title="Xóa ảnh"
                                className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center hover:bg-rose-600 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Caption editor */}
                            <div className="p-2">
                              {editingCaption === photo.id ? (
                                <input
                                  autoFocus
                                  type="text"
                                  value={photo.caption || ""}
                                  onChange={(e) => handleUpdateCaption(photo.id!, e.target.value)}
                                  onBlur={() => setEditingCaption(null)}
                                  onKeyDown={(e) => e.key === "Enter" && setEditingCaption(null)}
                                  className="w-full text-base sm:text-[11px] px-2 py-1 rounded-lg border border-[#BE944E] focus:outline-none bg-amber-50 min-h-[36px]"
                                />
                              ) : (
                                <div
                                  onClick={() => setEditingCaption(photo.id!)}
                                  className="cursor-pointer hover:bg-stone-50 rounded px-1 py-0.5"
                                >
                                  <p className="text-[11px] text-stone-500 truncate">
                                    {photo.caption || <span className="italic text-stone-300">Chạm để thêm caption</span>}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Video URL */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                      Video Phim Cưới / Pre-Wedding (YouTube)
                    </label>
                    <input
                      type="text"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-mono text-stone-700 min-h-[44px] sm:min-h-[38px]"
                    />
                  </div>
                </div>
              )}

              {/* ══ TAB 6.1: ALBUM ẢNH CƯỚI 3D & BÌA MÀN KẾT ══ */}
              {activeTab === "album3d" && (
                <div className="space-y-5 sm:space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                      <BookOpen className="w-4 h-4 text-[#BE944E]" />
                      <span>Album 3D &amp; Bìa Màn Kết (Forever &amp; Always)</span>
                    </h3>
                    <p className="text-xs text-stone-500">
                      Tùy biến màn kết &ldquo;Forever &amp; Always&rdquo;, lời cảm ơn và cuốn album lật trang 3D.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-rose-50/70 border border-amber-200/90 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="size-8 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center font-bold shadow-2xs">
                          <BookOpen className="size-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-stone-900 text-xs">Màn Kết Thúc Thiệp &amp; Album 3D</h4>
                          <span className="text-[10px] text-amber-700 font-medium">Bìa sau &amp; Lật trang</span>
                        </div>
                      </div>
                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500 text-stone-950 shadow-2xs">
                        FOREVER &amp; ALWAYS
                      </span>
                    </div>

                    <p className="text-xs text-stone-600 leading-relaxed font-light">
                      Màn kết xuất hiện ở cuối album thiệp cưới với tiêu đề tùy chỉnh, lời cảm ơn sâu sắc gửi tới khách mời và hiệu ứng cánh hoa bay lãng mạn.
                    </p>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setFormAlbum3DTab("backCover");
                          setShowFormAlbum3DModal(true);
                        }}
                        className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Pencil className="size-3.5" />
                        <span>Chỉnh Bìa Sau (Màn Kết)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormAlbum3DTab("frontCover");
                          setShowFormAlbum3DModal(true);
                        }}
                        className="py-2.5 px-3 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-800 font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <BookOpen className="size-3.5 text-amber-600" />
                        <span>Chỉnh Bìa Trước</span>
                      </button>
                    </div>

                    <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between">
                      <span className="text-xs text-stone-600 font-medium">Nhập ảnh từ Google Drive:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setFormAlbum3DTab("drive");
                          setShowFormAlbum3DModal(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-amber-100/70 text-amber-900 border border-amber-300 font-bold text-xs transition cursor-pointer flex items-center gap-1"
                      >
                        <Upload className="size-3 text-amber-700" />
                        <span>Quét Google Drive</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ══ TAB 6: NHẠC NỀN (với Upload MP3) ══ */}
              {activeTab === "music" && (
                <div className="space-y-5 sm:space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                      <Music className="w-4 h-4 text-[#BE944E]" />
                      <span>Nhạc Nền Thiệp Cưới</span>
                    </h3>
                    <p className="text-xs text-stone-500">Chọn bài có sẵn hoặc tải nhạc MP3 của bạn lên.</p>
                  </div>

                  {/* MUSIC MODE TOGGLE */}
                  <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200 gap-1">
                    <button
                      type="button"
                      onClick={() => setMusicTab("library")}
                      className={`flex-1 py-2.5 sm:py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition min-h-[40px] ${musicTab === "library" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500 hover:text-stone-700"
                        }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Kho Nhạc Có Sẵn
                    </button>
                    <button
                      type="button"
                      onClick={() => setMusicTab("upload")}
                      className={`flex-1 py-2.5 sm:py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition min-h-[40px] ${musicTab === "upload" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500 hover:text-stone-700"
                        }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Tải Nhạc Lên
                    </button>
                  </div>

                  {/* LIBRARY TAB */}
                  {musicTab === "library" && (
                    <div className="space-y-2.5 sm:space-y-3">
                      {MUSIC_OPTIONS.map((track) => {
                        const isSelected = selectedMusicSrc === track.src;
                        const isPlayingThis = testPlayingSrc === track.src;
                        return (
                          <div
                            key={track.src}
                            onClick={() => {
                              setSelectedMusicSrc(track.src);
                              setMusicTouched(true);
                            }}
                            className={`p-3 sm:p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 cursor-pointer min-h-[56px] ${isSelected
                              ? "bg-amber-50/60 border-[#BE944E] ring-2 ring-[#BE944E]/20 shadow-xs"
                              : "bg-white border-stone-200 hover:border-stone-300"
                              }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleToggleTestMusic(track.src); }}
                                className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition shadow-xs shrink-0 ${isPlayingThis ? "bg-[#BE944E] text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                                  }`}
                                title="Nghe thử"
                              >
                                {isPlayingThis ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 ml-0.5" />}
                              </button>
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold text-stone-900 truncate">{track.title}</h4>
                                <span className="text-[11px] text-stone-500 truncate block">{track.artist}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-[11px] font-mono text-stone-400">{track.duration}</span>
                              <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isSelected ? "border-[#BE944E] bg-[#BE944E] text-white" : "border-stone-300"}`}>
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* UPLOAD TAB */}
                  {musicTab === "upload" && (
                    <div className="space-y-4">
                      {!allowMusicUpload ? (
                        <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-center space-y-2.5">
                          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-[#BE944E] mx-auto">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">Tính Năng Dành Cho Gói Trả Phí</h4>
                          <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
                            Tải nhạc MP3 tự chọn là đặc quyền dành riêng cho gói Tiêu Chuẩn & VIP. Bạn có thể sử dụng miễn phí toàn bộ các bản nhạc tình yêu trong Kho Nhạc Có Sẵn nhé!
                          </p>
                          <button
                            type="button"
                            onClick={() => setMusicTab("library")}
                            className="mt-2 px-4 py-2 rounded-xl bg-[#BE944E] text-white text-xs font-bold shadow-xs hover:bg-[#a8813f] transition"
                          >
                            Chọn Nhạc Có Sẵn Miễn Phí
                          </button>
                        </div>
                      ) : !uploadedMusic ? (
                        <div
                          onClick={() => musicInputRef.current?.click()}
                          className="border-2 border-dashed border-stone-300 rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-[#BE944E]/60 hover:bg-amber-50/30 transition"
                        >
                          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white border border-stone-200 flex items-center justify-center text-stone-400">
                            {uploadingMusic ? (
                              <Loader2 className="w-6 h-6 animate-spin text-[#BE944E]" />
                            ) : (
                              <FileMusic className="w-6 h-6" />
                            )}
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-semibold text-stone-700">
                              {uploadingMusic ? "Đang xử lý nhạc..." : "Tải file nhạc của bạn lên"}
                            </p>
                            <p className="text-xs text-stone-400 mt-0.5">hoặc chạm để chọn từ máy</p>
                          </div>
                          <span className="text-[11px] px-3 py-1 rounded-full bg-white border border-stone-200 text-stone-500">
                            MP3 · WAV · OGG · M4A — Tối đa 10MB
                          </span>
                        </div>
                      ) : (
                        /* Uploaded music card */
                        <div className={`p-4 rounded-2xl border-2 ${selectedMusicSrc === uploadedMusic.src ? "border-[#BE944E] bg-amber-50/60 ring-2 ring-[#BE944E]/20" : "border-stone-200 bg-white"}`}>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                onClick={() => handleToggleTestMusic(uploadedMusic.src)}
                                className={`w-10 h-10 rounded-full flex items-center justify-center transition shadow-xs shrink-0 ${testPlayingSrc === uploadedMusic.src ? "bg-[#BE944E] text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                                  }`}
                              >
                                {testPlayingSrc === uploadedMusic.src ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 ml-0.5" />}
                              </button>
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold text-stone-900 truncate">{uploadedMusic.name}</h4>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[11px] font-mono text-stone-400">{uploadedMusic.duration}</span>
                                  {uploadedMusic.isLocal && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold">Preview local</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedMusicSrc(uploadedMusic.src);
                                  setMusicTouched(true);
                                }}
                                className={`px-3 py-2 rounded-xl text-xs font-bold transition min-h-[38px] ${selectedMusicSrc === uploadedMusic.src ? "bg-[#BE944E] text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}
                              >
                                {selectedMusicSrc === uploadedMusic.src ? "✓ Đang dùng" : "Chọn bài này"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setUploadedMusic(null);
                                  setSelectedMusicSrc("");
                                  setMusicTouched(true);
                                }}
                                className="w-8 h-8 rounded-full bg-stone-100 text-stone-500 hover:bg-rose-100 hover:text-rose-500 flex items-center justify-center transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Change music button */}
                          <button
                            type="button"
                            onClick={() => musicInputRef.current?.click()}
                            className="mt-3 w-full py-2.5 rounded-xl border border-dashed border-stone-300 text-xs text-stone-500 font-semibold hover:border-[#BE944E] hover:text-[#BE944E] transition flex items-center justify-center gap-1.5 min-h-[40px]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Đổi File Nhạc Khác
                          </button>
                        </div>
                      )}

                      {musicUploadError && (
                        <p className="text-xs text-rose-600 font-medium text-center bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                          {musicUploadError}
                        </p>
                      )}

                      {/* Hint khi chưa có file */}
                      {!uploadedMusic && (
                        <p className="text-[11px] text-stone-400 text-center leading-relaxed">
                          File nhạc của bạn sẽ được lưu và phát tự động khi khách mở thiệp.
                          <br />
                          Nếu chưa muốn tải lên, hãy dùng bài từ{" "}
                          <button onClick={() => setMusicTab("library")} className="text-[#BE944E] font-semibold hover:underline">
                            Kho Nhạc Có Sẵn
                          </button>
                        </p>
                      )}
                    </div>
                  )}

                  {/* Auto play toggle */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-stone-800 block">Tự Động Phát Nhạc (Auto Play)</span>
                      <span className="text-[11px] text-stone-500">Phát giai điệu khi khách mở phong bì</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={isAutoPlay}
                        onChange={(e) => setIsAutoPlay(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6.5 sm:w-10 sm:h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5.5 after:w-5.5 sm:after:h-5 sm:after:w-5 after:transition-all peer-checked:bg-[#BE944E]"></div>
                    </label>
                  </div>

                  {/* Currently selected info */}
                  <div className="p-3 sm:p-3.5 rounded-xl bg-[#FAF5EE] border border-[#EAE0CD] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Music className="w-4 h-4 text-[#BE944E] shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-stone-500 block">Nhạc đang chọn:</span>
                        <span className="text-xs font-bold text-stone-800 truncate block">
                          {selectedMusicSrc
                            ? uploadedMusic && selectedMusicSrc === uploadedMusic.src
                              ? uploadedMusic.name
                              : MUSIC_OPTIONS.find((m) => m.src === selectedMusicSrc)?.title || "Nhạc tuỳ chỉnh"
                            : "Không sử dụng nhạc nền (Đã tắt)"}
                        </span>
                      </div>
                    </div>
                    {Boolean(selectedMusicSrc) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMusicSrc("");
                          setUploadedMusic(null);
                          setMusicTouched(true);
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-rose-600 hover:border-rose-200 transition shrink-0"
                      >
                        Tắt nhạc
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* ══ TAB 7: MỪNG CƯỚI VIETQR ══ */}
              {activeTab === "banking" && (
                <div className="space-y-5 sm:space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                      <Gift className="w-4 h-4 text-[#BE944E]" />
                      <span>Hộp Mừng Cưới VietQR</span>
                    </h3>
                    <p className="text-xs text-stone-500">Tích hợp QR mừng cưới tiện lợi cho khách ở xa.</p>
                  </div>

                  {/* Chú rể */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-800 uppercase tracking-wider block">1. Tài Khoản Chú Rể</span>
                      {(accNumGroom || accNameGroom) && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccNumGroom("");
                            setAccNameGroom("");
                            setBankGroomTouched(true);
                          }}
                          className="text-[11px] text-stone-400 hover:text-rose-600 transition"
                        >
                          Xoá tài khoản
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Ngân Hàng</label>
                        <input
                          type="text"
                          value={bankCodeGroom}
                          onChange={(e) => {
                            setBankCodeGroom(e.target.value);
                            setBankGroomTouched(true);
                          }}
                          placeholder="MB, VCB, ACB..."
                          className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-semibold min-h-[44px] sm:min-h-[38px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Số Tài Khoản</label>
                        <input
                          type="text"
                          value={accNumGroom}
                          onChange={(e) => {
                            setAccNumGroom(e.target.value);
                            setBankGroomTouched(true);
                          }}
                          className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-mono font-bold min-h-[44px] sm:min-h-[38px]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tên Chủ TK (Không dấu)</label>
                      <input
                        type="text"
                        value={accNameGroom}
                        onChange={(e) => {
                          setAccNameGroom(e.target.value.toUpperCase());
                          setBankGroomTouched(true);
                        }}
                        className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-bold min-h-[44px] sm:min-h-[38px]"
                      />
                    </div>
                  </div>

                  {/* Cô dâu */}
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-800 uppercase tracking-wider block">2. Tài Khoản Cô Dâu</span>
                      {(accNumBride || accNameBride) && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccNumBride("");
                            setAccNameBride("");
                            setBankBrideTouched(true);
                          }}
                          className="text-[11px] text-stone-400 hover:text-rose-600 transition"
                        >
                          Xoá tài khoản
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Ngân Hàng</label>
                        <input
                          type="text"
                          value={bankCodeBride}
                          onChange={(e) => {
                            setBankCodeBride(e.target.value);
                            setBankBrideTouched(true);
                          }}
                          placeholder="VCB, Techcombank..."
                          className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-semibold min-h-[44px] sm:min-h-[38px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-600 mb-1">Số Tài Khoản</label>
                        <input
                          type="text"
                          value={accNumBride}
                          onChange={(e) => {
                            setAccNumBride(e.target.value);
                            setBankBrideTouched(true);
                          }}
                          className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-mono font-bold min-h-[44px] sm:min-h-[38px]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tên Chủ TK (Không dấu)</label>
                      <input
                        type="text"
                        value={accNameBride}
                        onChange={(e) => {
                          setAccNameBride(e.target.value.toUpperCase());
                          setBankBrideTouched(true);
                        }}
                        className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-bold min-h-[44px] sm:min-h-[38px]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ══ TAB 8: RSVP ══ */}
              {activeTab === "rsvp" && (
                <div className="space-y-5 sm:space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2 mb-1">
                      <Users className="w-4 h-4 text-[#BE944E]" />
                      <span>Mời Đích Danh & Quản Lý RSVP</span>
                    </h3>
                    <p className="text-xs text-stone-500">Thu thập phản hồi số lượng khách để đặt bàn tiệc chính xác.</p>
                  </div>

                  <div className="p-3.5 sm:p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-stone-800 block">Kích Hoạt Form Xác Nhận RSVP</span>
                      <span className="text-[11px] text-stone-500">Cho phép khách bấm xác nhận & gửi lời chúc</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input type="checkbox" checked={isRsvpEnabled} onChange={(e) => setIsRsvpEnabled(e.target.checked)} className="sr-only peer" />
                      <div className="w-11 h-6.5 sm:w-10 sm:h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5.5 after:w-5.5 sm:after:h-5 sm:after:w-5 after:transition-all peer-checked:bg-[#BE944E]"></div>
                    </label>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">Hạn Chót Xác Nhận Tham Dự</label>
                      <input type="date" value={rsvpDeadline} onChange={(e) => setRsvpDeadline(e.target.value)} className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs rounded-xl bg-white border border-stone-200 font-mono min-h-[44px] sm:min-h-[38px]" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">Ghi Chú Đón Tiếp</label>
                      <textarea rows={2} value={rsvpCustomNote} onChange={(e) => setRsvpCustomNote(e.target.value)} className="w-full p-3 text-base sm:text-xs rounded-xl bg-white border border-stone-200 min-h-[72px]" />
                    </div>
                  </div>

                  {/* Quick link to RSVP management */}
                  <Link
                    href={`/dashboard/cards/${cardId}/rsvp`}
                    className="flex items-center justify-between p-3.5 sm:p-4 rounded-2xl bg-stone-900 text-white hover:bg-stone-800 transition min-h-[52px]"
                  >
                    <div>
                      <span className="text-xs font-bold block">Quản Lý Danh Sách Khách RSVP</span>
                      <span className="text-[11px] text-stone-400">Xem và xuất danh sách khách xác nhận</span>
                    </div>
                    <Users className="w-5 h-5 text-stone-400 shrink-0" />
                  </Link>
                </div>
              )}
              {/* STEP NAVIGATION FOOTER */}
              <div className="pt-4 border-t border-stone-200/80 flex items-center justify-between gap-2">
                {currentTabIndex > 0 ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab(EDIT_TABS[currentTabIndex - 1].key as any)}
                    className="px-3 sm:px-3.5 py-2.5 rounded-xl border border-stone-200 text-stone-700 bg-white hover:bg-stone-50 text-xs font-semibold flex items-center gap-1 sm:gap-1.5 transition min-h-[42px]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Quay lại:</span>
                    <span>{EDIT_TABS[currentTabIndex - 1].label}</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileViewMode("preview")}
                    className="lg:hidden px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[#966E29] text-xs font-bold flex items-center gap-1.5 shadow-2xs min-h-[42px]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Xem thử</span>
                  </button>

                  {currentTabIndex < EDIT_TABS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab(EDIT_TABS[currentTabIndex + 1].key as any)}
                      className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#BE944E] hover:bg-[#a8813f] text-white text-xs font-bold flex items-center gap-1 sm:gap-1.5 shadow-xs transition min-h-[42px]"
                    >
                      <span>Tiếp: {EDIT_TABS[currentTabIndex + 1].label}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSaveCard}
                      disabled={saving}
                      className="px-4 py-2.5 rounded-xl bg-[#BE944E] hover:bg-[#a8813f] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition min-h-[42px]"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{saving ? "Đang lưu..." : "Lưu Thiệp"}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════ */}
          {/* CỘT PHẢI: LIVE PREVIEW                          */}
          {/* ══════════════════════════════════════════════════ */}
          <div className={`flex-1 bg-gradient-to-br from-[#F5F2EB] to-[#ECE7DC] p-0 sm:p-4 lg:p-8 flex flex-col items-center justify-center overflow-y-auto relative h-[calc(100dvh-56px)] sm:h-[calc(100dvh-64px)] ${mobileViewMode === "edit" ? "hidden lg:flex" : "flex"
            }`}>
            {/* Status info bar */}
            <div className="hidden lg:flex items-center justify-between w-full max-w-[390px] mb-3 px-1 text-xs text-stone-500">
              <span className="flex items-center gap-1.5 font-semibold text-stone-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Xem trước trực tiếp (Live Preview)
              </span>
              <span className="text-[11px] font-mono text-stone-400">
                {previewDevice === "mobile" ? "390 × 844" : previewDevice === "tablet" ? "768 × 1024" : "1024 × 768"}
              </span>
            </div>

            {/* Device Mockup: Edge-to-edge on mobile, sleek frame on desktop */}
            <div
              className={`transition-all duration-300 w-full h-full lg:h-auto ${previewDevice === "mobile"
                ? "lg:max-w-[390px] lg:h-[780px] lg:max-h-[82vh]"
                : previewDevice === "tablet"
                  ? "lg:max-w-[640px] lg:h-[820px] lg:max-h-[85vh]"
                  : "lg:max-w-[960px] lg:h-[720px] lg:max-h-[85vh]"
                } lg:bg-stone-900 lg:rounded-[44px] lg:p-3 lg:shadow-2xl lg:border-4 lg:border-stone-800 relative flex flex-col [transform:translateZ(0)] isolate overflow-hidden`}
            >
              {/* Dynamic Island / Notch for desktop mockup */}
              {previewDevice === "mobile" && (
                <div className="hidden lg:flex absolute top-4 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-40 items-center justify-end px-2.5 pointer-events-none">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#1c1c1e] border border-stone-700/50" />
                </div>
              )}
              <div className="w-full h-full bg-[#FAF8F5] lg:rounded-[34px] overflow-y-auto overflow-x-hidden relative shadow-inner [transform:translateZ(0)] isolate pb-20 lg:pb-0">
                {category === "WEDDING" && <WeddingView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />}
                {category === "BIRTHDAY" && <BirthdayView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />}
                {category === "NEWBORN" && <NewbornView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />}
              </div>
            </div>

            {/* Floating Return Button for Mobile Preview */}
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileViewMode("edit")}
                className="px-5 py-2.5 rounded-full bg-stone-900/90 text-white text-xs font-bold shadow-2xl backdrop-blur-md flex items-center gap-2 border border-white/20 active:scale-95 transition"
              >
                <Pencil className="w-3.5 h-3.5 text-[#BE944E]" />
                <span>Quay lại chỉnh sửa</span>
              </button>
            </div>

            {/* Bottom hint */}
            <p className="hidden lg:block mt-3 text-xs text-stone-400 text-center">
              Mọi chỉnh sửa bên trái sẽ cập nhật ngay lập tức vào thiệp xem trước
            </p>
          </div>
        </div>
      )}

      {/* ── QUICK FILL MODAL ── */}
      <QuickFillModal
        isOpen={showQuickFill}
        onClose={() => setShowQuickFill(false)}
        onApply={handleApplyQuickFill}
        initialData={{
          groomName,
          groomFather,
          groomMother,
          brideName,
          brideFather,
          brideMother,
          eventDate: events[0]?.eventDate ? new Date(events[0].eventDate).toISOString().slice(0, 10) : "",
          address: events[0]?.address || "",
          photos: photos.map((p, idx) => ({ id: p.id || `photo-${idx}`, url: p.url, caption: p.caption })),
        }}
      />

      {/* ── SELECTIVE WEDDING PROFILE MODAL (TÙY CHỌN MỤC ÁP DỤNG) ── */}
      <ApplyProfileModal
        isOpen={showApplyProfileModal}
        onClose={() => setShowApplyProfileModal(false)}
        onApply={handleApplyProfileSections}
      />

      {/* ── CONFLICT MODAL (409 CARD_VERSION_CONFLICT) ── */}
      {conflictModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-stone-900">Thiệp đã được sửa ở nơi khác</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Nội dung thiệp trên hệ thống đã được cập nhật từ một phiên làm việc khác (hoặc tab/thiết bị khác). Bạn muốn tải lại dữ liệu mới nhất hay ghi đè bằng bản chỉnh sửa hiện tại?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setConflictModalOpen(false);
                  setLoadAttempt((c) => c + 1);
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
              >
                Tải lại
              </button>
              <button
                type="button"
                onClick={() => {
                  setConflictModalOpen(false);
                  void persistCard(undefined, false, true);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#BE944E] text-white text-xs font-bold hover:bg-[#a88241] shadow-md transition"
              >
                Ghi đè
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL XEM TRƯỚC TOÀN MÀN HÌNH (FULLSCREEN LIVE PREVIEW) ── */}
      <LiveCardPreviewModal
        isOpen={showFullscreenPreviewModal}
        onClose={() => setShowFullscreenPreviewModal(false)}
        draft={previewCard}
        templateSlug={templateSlug || selectedTemplate}
        canvasElements={categoryDataRef.current?.canvasDocument?.elements || categoryDataRef.current?.canvasElements || []}
        canvasHeight={categoryDataRef.current?.canvasHeight || 1200}
        canvasBackgroundColor={primaryColor}
        canvasFallingEffect={fallingEffect}
        onSave={handleSaveCard}
        isSaving={saving}
        saveButtonText="Lưu Thay Đổi"
      >
        {category === "WEDDING" && (
          <WeddingView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />
        )}
        {category === "BIRTHDAY" && (
          <BirthdayView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />
        )}
        {category === "NEWBORN" && (
          <NewbornView card={previewCard} templateSlug={templateSlug || selectedTemplate} isPreview={true} />
        )}
      </LiveCardPreviewModal>

      {/* ── MODAL QUẢN LÝ ALBUM 3D & BÌA SAU TRONG CHẾ ĐỘ BIỂU MẪU ── */}
      {cardId && (
        <Album3DManagerModal
          isOpen={showFormAlbum3DModal}
          onClose={() => setShowFormAlbum3DModal(false)}
          cardId={cardId}
          initialTab={formAlbum3DTab}
          initialConfig={(categoryDataRef.current as any)?.album3d}
          onSaved={(savedConfig) => {
            categoryDataRef.current = {
              ...(categoryDataRef.current as any),
              album3d: savedConfig,
            };
            setHasUnsavedChanges(true);
            setAlbum3DUpdateTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}
