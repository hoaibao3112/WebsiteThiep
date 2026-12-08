export type EditorFieldType = "text" | "image" | "color" | "font" | "effect" | "music" | "compound";
export interface EditorField {
  id: string;
  type: EditorFieldType;
  label: string;
  path: string;
  maxLength?: number;
  allowedValues?: readonly string[];
  richText?: boolean;
  defaultFontSize?: number;
  group?: string;
}

const WEDDING_FIELDS: readonly EditorField[] = [
  { id: "groom-name", type: "text", label: "Tên chú rể", path: "categoryData.groom.fullName", maxLength: 120, group: "Cô Dâu & Chú Rể" },
  { id: "groom-short", type: "text", label: "Tên gọi thân mật chú rể", path: "categoryData.groom.shortName", maxLength: 50, group: "Cô Dâu & Chú Rể" },
  { id: "groom-avatar", type: "image", label: "Ảnh đại diện chú rể", path: "categoryData.groom.avatarUrl", group: "Cô Dâu & Chú Rể" },
  { id: "groom-birth-order", type: "text", label: "Vai vế chú rể", path: "categoryData.groom.birthOrder", maxLength: 50, group: "Gia Đình Nhà Trai" },
  { id: "groom-father", type: "text", label: "Họ tên cha chú rể", path: "categoryData.groom.parents.fatherName", maxLength: 120, group: "Gia Đình Nhà Trai" },
  { id: "groom-mother", type: "text", label: "Họ tên mẹ chú rể", path: "categoryData.groom.parents.motherName", maxLength: 120, group: "Gia Đình Nhà Trai" },
  { id: "bride-name", type: "text", label: "Tên cô dâu", path: "categoryData.bride.fullName", maxLength: 120, group: "Cô Dâu & Chú Rể" },
  { id: "bride-short", type: "text", label: "Tên gọi thân mật cô dâu", path: "categoryData.bride.shortName", maxLength: 50, group: "Cô Dâu & Chú Rể" },
  { id: "bride-avatar", type: "image", label: "Ảnh đại diện cô dâu", path: "categoryData.bride.avatarUrl", group: "Cô Dâu & Chú Rể" },
  { id: "bride-birth-order", type: "text", label: "Vai vế cô dâu", path: "categoryData.bride.birthOrder", maxLength: 50, group: "Gia Đình Nhà Gái" },
  { id: "bride-father", type: "text", label: "Họ tên cha cô dâu", path: "categoryData.bride.parents.fatherName", maxLength: 120, group: "Gia Đình Nhà Gái" },
  { id: "bride-mother", type: "text", label: "Họ tên mẹ cô dâu", path: "categoryData.bride.parents.motherName", maxLength: 120, group: "Gia Đình Nhà Gái" },
  { id: "cover-photo", type: "image", label: "Ảnh bìa chính (Cover)", path: "categoryData.coverPhotoUrl", group: "Hình Ảnh" },
  { id: "greeting", type: "text", label: "Lời ngỏ / Thông điệp mời", path: "greetingMessage", maxLength: 500, group: "Nội Dung Thiệp" },
  { id: "primary-color", type: "color", label: "Màu chủ đạo", path: "primaryColor", group: "Giao Diện" },
  { id: "font-family", type: "font", label: "Font chữ", path: "fontFamily", allowedValues: ["Inter", "Playfair Display", "Cinzel", "Quicksand", "Outfit"], group: "Giao Diện" },
  { id: "opening-effect", type: "effect", label: "Hiệu ứng mở", path: "openingEffect", allowedValues: ["NONE", "WAX_SEAL", "GATE_OPEN", "GIFT_BOX", "ROYAL_CURTAIN", "ORIENTAL_DOOR"], group: "Hiệu Ứng" },
  { id: "falling-effect", type: "effect", label: "Hiệu ứng rơi", path: "fallingEffect", allowedValues: ["NONE", "PETAL", "HEART", "SNOW", "CONFETTI", "BALLOON"], group: "Hiệu Ứng" },
  { id: "music", type: "music", label: "Nhạc nền", path: "musicUrl", group: "Âm Thanh" },
];

const BIRTHDAY_FIELDS: readonly EditorField[] = [
  { id: "celebrant-name", type: "text", label: "Tên chủ nhân bữa tiệc", path: "categoryData.celebrantName", maxLength: 120 },
  { id: "age", type: "text", label: "Số tuổi / Kỷ niệm", path: "categoryData.age", maxLength: 20 },
  { id: "cover-photo", type: "image", label: "Ảnh chủ nhân tiệc", path: "categoryData.avatarUrl" },
  { id: "greeting", type: "text", label: "Lời mời sinh nhật", path: "greetingMessage", maxLength: 500 },
  { id: "primary-color", type: "color", label: "Màu chủ đạo", path: "primaryColor" },
  { id: "font-family", type: "font", label: "Font chữ", path: "fontFamily", allowedValues: ["Outfit", "Inter", "Quicksand", "Playfair Display"] },
  { id: "opening-effect", type: "effect", label: "Hiệu ứng mở", path: "openingEffect", allowedValues: ["NONE", "WAX_SEAL", "GATE_OPEN", "GIFT_BOX", "ROYAL_CURTAIN", "ORIENTAL_DOOR"] },
  { id: "falling-effect", type: "effect", label: "Hiệu ứng rơi", path: "fallingEffect", allowedValues: ["BALLOON", "CONFETTI", "NONE", "HEART"] },
  { id: "music", type: "music", label: "Nhạc nền", path: "musicUrl" },
];

const NEWBORN_FIELDS: readonly EditorField[] = [
  { id: "baby-name", type: "text", label: "Tên khai sinh của bé", path: "categoryData.babyName", maxLength: 120 },
  { id: "nickname", type: "text", label: "Tên ở nhà của bé", path: "categoryData.nickname", maxLength: 50 },
  { id: "weight", type: "text", label: "Cân nặng khi sinh (kg)", path: "categoryData.weight", maxLength: 20 },
  { id: "height", type: "text", label: "Chiều cao khi sinh (cm)", path: "categoryData.height", maxLength: 20 },
  { id: "cover-photo", type: "image", label: "Ảnh thiên thần nhỏ", path: "categoryData.avatarUrl" },
  { id: "greeting", type: "text", label: "Lời ngỏ đầy tháng / thôi nôi", path: "greetingMessage", maxLength: 500 },
  { id: "primary-color", type: "color", label: "Màu chủ đạo", path: "primaryColor" },
  { id: "font-family", type: "font", label: "Font chữ", path: "fontFamily", allowedValues: ["Quicksand", "Inter", "Outfit"] },
  { id: "opening-effect", type: "effect", label: "Hiệu ứng mở", path: "openingEffect", allowedValues: ["NONE", "WAX_SEAL", "GATE_OPEN", "GIFT_BOX", "ROYAL_CURTAIN", "ORIENTAL_DOOR"] },
  { id: "falling-effect", type: "effect", label: "Hiệu ứng rơi", path: "fallingEffect", allowedValues: ["BALLOON", "CONFETTI", "PETAL", "NONE"] },
  { id: "music", type: "music", label: "Nhạc nền", path: "musicUrl" },
];

const REGISTRY: Record<string, readonly EditorField[]> = {
  // 9 MẪU THIỆP CƯỚI ĐỘC BẢN
  "wedding-heritage-crimson-gold": WEDDING_FIELDS,
  "wedding-modern-editorial-magazine": WEDDING_FIELDS,
  "wedding-sweet-editorial-romance": WEDDING_FIELDS,
  "wedding-crimson-wine-marsala": WEDDING_FIELDS,
  "wedding-forest-green-botanical": WEDDING_FIELDS,
  "wedding-pure-lotus-heritage": WEDDING_FIELDS,
  "wedding-cinematic-editorial": WEDDING_FIELDS,
  "wedding-alpine-lake-romance": WEDDING_FIELDS,
  "wedding-imperial-dragon-crimson": WEDDING_FIELDS,
  "wedding-nha-co-hy": WEDDING_FIELDS,
  "wedding-sage-garden-glass": WEDDING_FIELDS,
  "wedding-royal-crimson-velvet": WEDDING_FIELDS,
  "wedding-gold-cream-luxury": WEDDING_FIELDS,
  // CÁC MẪU CŨ VÀ KHÁC
  "wedding-minimalist-gold": WEDDING_FIELDS,
  "wedding-hong-xanh-luxury": WEDDING_FIELDS,
  "birthday-glow-party": BIRTHDAY_FIELDS,
  "newborn-little-prince": NEWBORN_FIELDS,
  "newborn-sweet-angel": NEWBORN_FIELDS,
};

export function getTemplateFields(slug: string): readonly EditorField[] {
  return REGISTRY[slug] ?? (slug.startsWith("wedding-") ? WEDDING_FIELDS : []);
}

export function isAllowedEditorPath(path: string): boolean {
  if (path === "categoryData" || path.startsWith("categoryData.album3d")) return true;
  const canvasPaths = new Set([
    "photos", "categoryData.photos", "coverPhotoUrl", "categoryData.coverPhotoUrl",
    // categoryData root — dùng khi updateAlbum3D ghi toàn bộ categoryData
    "categoryData", "categoryData.album3d",
    "categoryData.canvasElements", "categoryData.fieldPositions", "categoryData.fieldScales",
    "categoryData.canvasDocument", "categoryData.canvasDocument.elements", "categoryData.canvasDocument.height", "categoryData.canvasDocument.background",
    "categoryData.canvasDocument.background.color", "categoryData.canvasDocument.background.pattern",
    "categoryData.canvasDocument.background.imageUrl", "categoryData.canvasDocument.tokens.primary",
    "categoryData.canvasDocument.tokens.accent", "categoryData.canvasDocument.tokens.surface",
    "categoryData.canvas", "categoryData.canvasBackgroundColor", "categoryData.canvasBackgroundPattern",
    "categoryData.canvasHeight", "categoryData.canvasWidth", "categoryData.showBottomToolbar",
    "categoryData.showWishButton", "categoryData.showGiftQR", "categoryData.showRSVP",
  ]);
  return canvasPaths.has(path) || Object.values(REGISTRY).some((fields) => fields.some((field) => field.path === path));
}

