export type CardCategory = "WEDDING" | "BIRTHDAY" | "NEWBORN";
export type CeremonyType = "ANNOUNCEMENT_ONLY" | "FULL_MONTH" | "ONE_YEAR";
export type OpeningEffectType = "NONE" | "WAX_SEAL" | "GATE_OPEN" | "GIFT_BOX" | "ROYAL_CURTAIN" | "ORIENTAL_DOOR";
export type FallingEffectType = "NONE" | "PETAL" | "HEART" | "SNOW" | "CONFETTI" | "BALLOON";

export interface EventItem {
  id?: string;
  eventName: string;
  eventDate: string | Date;
  lunarDate?: string;
  welcomingTime?: string;
  venueName: string;
  address: string;
  mapUrl?: string;
  latitude?: number;
  longitude?: number;
  note?: string;
}

export type PhotoSectionKey = "heroArch" | "bride" | "groom" | "gallery" | "album";
export type PhotoSectionsConfig = Partial<Record<PhotoSectionKey, string[]>>;

export interface PhotoItem {
  id?: string;
  url: string;
  thumbUrl?: string;
  caption?: string;
  isCover?: boolean;
  category?: "ALL" | "STUDIO" | "OUTDOOR";
}

export interface WeddingDataPayload extends CanvasCategoryData {
  cardCategory: "WEDDING";
  ceremonyAnnouncementType?: "VU_QUY" | "TAN_HON" | "THANH_HON";
  heroSubtitle?: string;
  headerSubtitle?: string;
  headerDate?: string;
  invitationTitle?: string;
  coverPhotoUrl?: string;
  isReverseOrder?: boolean;
  videoUrl?: string;
  photoSections?: PhotoSectionsConfig;
  groom: {
    fullName: string;
    shortName?: string;
    avatarUrl?: string;
    birthOrder?: string;
    phone?: string;
    address?: string;
    parents?: {
      fatherName?: string;
      motherName?: string;
      address?: string;
      isPassedAwayFather?: boolean;
      isPassedAwayMother?: boolean;
    };
    story?: string;
  };
  bride: {
    fullName: string;
    shortName?: string;
    avatarUrl?: string;
    birthOrder?: string;
    phone?: string;
    address?: string;
    parents?: {
      fatherName?: string;
      motherName?: string;
      address?: string;
      isPassedAwayFather?: boolean;
      isPassedAwayMother?: boolean;
    };
    story?: string;
  };
  greeting?: string;
  loveStory?: Array<{
    title: string;
    date: string;
    description?: string;
    imageUrl?: string;
  }>;
  timelineEvents?: Array<{
    time: string;
    title: string;
    icon?: string;
  }>;
  dressCode?: {
    title?: string;
    description?: string;
    colors?: string[];
    note?: string;
  };
  weddingPass?: WeddingPassConfig;
  album3d?: Partial<import("./album-3d.types").Album3DConfig>;
  events?: EventItem[];
}

export interface WeddingPassConfig {
  enabled?: boolean;
  passType?: "boarding-pass" | "cinema-ticket" | "vintage-stamp";
  title?: string;
  departing?: string;
  arriving?: string;
  gate?: string;
  seat?: string;
  boardingTime?: string;
  passengerName?: string;
  waxSealStyle?: "dove-rose-gold" | "song-hy-red" | "gold-royal" | "none";
  ribbonStyle?: "silk-champagne" | "none";
  flowerCornerStyle?: "peony-blush" | "olive-gold" | "none";
  note?: string;
}

export interface BirthdayDataPayload extends CanvasCategoryData {
  cardCategory: "BIRTHDAY";
  celebrantName: string;
  avatarUrl?: string;
  age?: number;
  birthDate?: string | Date;
  greeting?: string;
  themeMood?: string;
  hobbies?: string[];
  events?: EventItem[];
}

export interface NewbornDataPayload extends CanvasCategoryData {
  cardCategory: "NEWBORN";
  babyName: string;
  nickname?: string;
  gender: "BOY" | "GIRL" | "OTHER";
  birthDate: string | Date;
  birthTime?: string;
  weight?: string;
  height?: string;
  avatarUrl?: string;
  parents?: {
    fatherName?: string;
    motherName?: string;
  };
  ceremonyType: CeremonyType;
  greeting?: string;
  events?: EventItem[];
}

export type CategoryDataPayload =
  | WeddingDataPayload
  | BirthdayDataPayload
  | NewbornDataPayload;

export interface CanvasCategoryData {
  photos?: PhotoItem[];
  canvasDocument?: import("./wedding-scene.types").WeddingSceneDocument;
  canvasElements?: import("./canvas.types").CanvasElement[];
  fieldPositions?: Record<string, { x: number; y: number }>;
  fieldScales?: Record<string, number>;
  canvasWidth?: number;
  canvasHeight?: number;
  canvasBackgroundColor?: string;
  canvasBackgroundPattern?: "none" | "flower-small" | "flower-large";
  canvas?: { width?: number; height?: number; backgroundColor?: string; backgroundPattern?: string; fallingEffect?: string; elements?: import("./canvas.types").CanvasElement[]; [key: string]: unknown };
  showBottomToolbar?: boolean;
  showWishButton?: boolean;
  showGiftQR?: boolean;
  showRSVP?: boolean;
  envelopeConfig?: EnvelopeConfig;
  elementAnimations?: CardElementAnimationsConfig;
}

export interface CardElementAnimationsConfig {
  headerTitleMotion?: "shimmer" | "kinetic" | "fade-up" | "zoom-gentle" | "none";
  photoMotion?: "living-kenburns" | "float-gentle" | "gleam-shine" | "zoom-hover" | "static";
  scrollRevealStyle?: "staggered-fade-up" | "smooth-unfurl" | "scale-reveal" | "none";
  quoteBoxStyle?: "floating-glow" | "scroll-unfurl" | "classic-fade";
  reduceMotionOnMobile?: boolean;
}

export interface EnvelopeStyle {
  id: string;
  name: string;
  envelopeColor: string;
  flapColor: string;
  innerColor: string;
  sealColor: string;
  sealBorderColor: string;
  monogramColor: string;
  bgTexture: string;
  bgColor: string;
  bgGradient?: string;
  cardBg?: string;
  borderColor?: string;
  ornamentType?: string;
  sealIcon?: string;
  decorStyle: string;
  defaultTitle: string;
  defaultFont: string;
  defaultButtonText: string;
  isVip: boolean;
}

export interface EnvelopeConfig {
  enabled?: boolean;
  styleId: string;
  styleName?: string;
  groomName?: string;
  brideName?: string;
  title?: string;
  coverTitle?: string;
  salutation?: string;
  weddingDateText?: string;
  fontFamily?: string;
  buttonText?: string;
  monogram?: string;
  sealIcon?: "heart" | "song-hy" | "monogram" | "flower" | "ring";
  sealColor?: string;
  envelopeColor?: string;
  bgGradient?: string;
  cardBg?: string;
  borderColor?: string;
  ornamentType?: string;
  soundEnabled?: boolean;
  soundUrl?: string;
  musicAutoplayOnOpen?: boolean;
  updatedAt?: string;
}

export interface CardDetail {
  id: string;
  slug: string;
  cardCategory: CardCategory;
  status: "DRAFT" | "ACTIVE" | "EXPIRED" | "ARCHIVED";
  updatedAt?: string | Date;
  openingEffect: OpeningEffectType;
  fallingEffect: FallingEffectType;
  musicUrl?: string | null;
  isAutoPlay: boolean;
  primaryColor: string;
  fontFamily: string;
  greetingMessage?: string | null;
  categoryData: CategoryDataPayload;
  bankingPrimary?: {
    bankCode: string;
    accountNumber: string;
    accountName: string;
    qrUrl?: string;
  } | null;
  bankingSecondary?: {
    bankCode: string;
    accountNumber: string;
    accountName: string;
    qrUrl?: string;
  } | null;
  events: EventItem[];
  photos: PhotoItem[];
  template?: { slug: string };
  features?: { vipOpeningExperience?: boolean };
}
