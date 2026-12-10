import { Router } from "express";
import multer from "multer";
import { AuthController } from "../controllers/auth.controller";
import { CardController } from "../controllers/card.controller";
import { RsvpController } from "../controllers/rsvp.controller";
import { WishController } from "../controllers/wish.controller";
import { OrderController } from "../controllers/order.controller";
import { BillingController } from "../controllers/billing.controller";
import { AdminPaymentController } from "../controllers/admin-payment.controller";
import { GuestController } from "../controllers/guest.controller";
import { ExportController } from "../controllers/export.controller";
import { MediaController } from "../controllers/media.controller";
import { ConciergeController } from "../controllers/concierge.controller";
import { CardElementController } from "../controllers/card-element.controller";
import { EnvelopeController } from "../controllers/envelope.controller";
import { WeddingMemoryController } from "../controllers/wedding-memory.controller";
import { Album3DController } from "../controllers/album-3d.controller";
import { AlbumPhotoController } from "../controllers/album-photo.controller";
import { AiController } from "../controllers/ai.controller";
import { CustomFormController } from "../controllers/custom-form.controller";
import { ReminderController } from "../controllers/reminder.controller";
import { GuestSignatureController } from "../controllers/guest-signature.controller";
import { DomainController } from "../controllers/domain.controller";
import { AddonController } from "../controllers/addon.controller";
import { authGuard, adminGuard, ownerGuard, optionalAuthGuard } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { csrfGuard } from "../middlewares/csrf.middleware";
import { guestListAccessGuard } from "../lib/guest-list-access";
import { ALBUM_MAX_FILE_BYTES, ALBUM_MAX_FILES_PER_REQUEST, ALBUM_UPLOAD_FIELD } from "../schemas/album-photo.schema";
import {
  SendOtpSchema,
  RegisterWithOtpSchema,
  RegisterSchema,
  LoginSchema,
  GoogleLoginSchema,
  UpdateProfileSchema,
  RsvpSubmitSchema,
  WishSchema,
  CreateOrderSchema,
  ConciergeSchema,
  AiChatSchema,
  CreateCustomDomainSchema,
  UpdateCardSlugSchema,
  CreateAddonOrderSchema,
} from "../schemas";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // Max 50MB cho ảnh / video ngắn
});

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // Max 5MB cho ảnh kỷ niệm
});

const albumUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: ALBUM_MAX_FILE_BYTES, files: ALBUM_MAX_FILES_PER_REQUEST }, // 10MB / ảnh, tối đa 20 ảnh / request
});

export const apiRouter = Router();
apiRouter.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "Digital Card Platform API" });
});
apiRouter.use(csrfGuard);

// --- CONCIERGE / THIẾT KẾ RIÊNG ---
apiRouter.post("/concierge/submit", validate(ConciergeSchema), ConciergeController.submit);

// --- AUTH ROUTES ---
apiRouter.post("/auth/send-otp", validate(SendOtpSchema), AuthController.sendOtp);
apiRouter.post("/auth/verify-otp-register", validate(RegisterWithOtpSchema), AuthController.registerWithOtp);
apiRouter.post("/auth/google", validate(GoogleLoginSchema), AuthController.googleLogin);
apiRouter.post("/auth/register", validate(RegisterSchema), AuthController.register);
apiRouter.post("/auth/login", validate(LoginSchema), AuthController.login);
apiRouter.post("/auth/logout", AuthController.logout);
apiRouter.get("/auth/me", AuthController.getMe);

apiRouter.put("/auth/profile", authGuard, validate(UpdateProfileSchema), AuthController.updateProfile);

// --- USER WEDDING PROFILE (HỒ SƠ CƯỚI TỰ ĐỘNG ĐIỀN) ---
apiRouter.get("/user/wedding-profile", authGuard, AuthController.getWeddingProfile);
apiRouter.put("/user/wedding-profile", authGuard, AuthController.updateWeddingProfile);

// --- MEDIA UPLOAD & VIDEO PARSE ---
apiRouter.post(
  "/media/upload",
  authGuard,
  upload.single("file"),
  MediaController.upload
);
apiRouter.post(
  "/media/parse-video",
  authGuard,
  MediaController.parseVideo
);

// --- ALBUM ẢNH CỦA THIỆP (tab "Album ảnh" ở /gui-thiep, xác thực bằng mã truy cập x-guest-list-code) ---
// guestListAccessGuard đặt TRƯỚC multer để request sai mã bị chặn trước khi đọc body upload.
apiRouter.get("/cards/by-slug/:slug/album/photos", guestListAccessGuard, AlbumPhotoController.list);
apiRouter.post(
  "/cards/by-slug/:slug/album/photos",
  guestListAccessGuard,
  albumUpload.array(ALBUM_UPLOAD_FIELD, ALBUM_MAX_FILES_PER_REQUEST),
  AlbumPhotoController.add
);
apiRouter.delete("/cards/by-slug/:slug/album/photos/:photoId", guestListAccessGuard, AlbumPhotoController.remove);
apiRouter.put("/cards/by-slug/:slug/album/sections", guestListAccessGuard, AlbumPhotoController.updateSections);

// Đọc cấu hình Album 3D theo slug (xem trước trong trang /gui-thiep, dùng chung mã truy cập)
apiRouter.get("/cards/by-slug/:slug/album-3d", guestListAccessGuard, Album3DController.getConfigBySlug);

// --- CARD ROUTES ---
apiRouter.get("/templates/:slug/wedding-scene", CardController.getWeddingScenePreview);
apiRouter.post("/cards", authGuard, CardController.create); // Tạo bản nháp FREE
apiRouter.get("/cards/my-cards", authGuard, CardController.getUserCards); // Danh sách thiệp của Host
apiRouter.get("/cards/slug-availability", authGuard, CardController.slugAvailability);
apiRouter.get("/cards/by-slug/:slug", CardController.getBySlug); // Đọc thiệp công khai (Public)
apiRouter.get("/cards/:id", authGuard, CardController.getOwner);
apiRouter.put("/cards/:id", authGuard, CardController.update); // Cập nhật thiệp
apiRouter.get("/cards/:cardId/elements/:elementId", authGuard, CardElementController.getElement); // Đọc 1 element
apiRouter.patch("/cards/:cardId/elements/:elementId", authGuard, CardElementController.patchElement); // PATCH 1 element
apiRouter.get("/envelope-styles", EnvelopeController.getStyles); // Danh mục mẫu phong bì từ Backend
apiRouter.get("/cards/:cardId/envelope-config", authGuard, EnvelopeController.getCardConfig); // Đọc cấu hình phong bì
apiRouter.patch("/cards/:cardId/envelope-config", authGuard, EnvelopeController.updateCardConfig); // Cập nhật cấu hình phong bì mở đầu
apiRouter.get("/cards/:cardId/album-3d/presets", authGuard, Album3DController.getPresets); // Danh mục mẫu thiết kế Bìa Kết Album 3D
apiRouter.get("/album-3d/presets", Album3DController.getPresets); // Danh mục mẫu thiết kế Bìa Kết Album 3D (Toàn cục)
apiRouter.get("/cards/:cardId/album-3d", authGuard, Album3DController.getConfig); // Đọc cấu hình Album 3D
apiRouter.put("/cards/:cardId/album-3d", authGuard, Album3DController.updateConfig); // Cập nhật cấu hình Album 3D
apiRouter.post("/cards/:cardId/google-drive-import", authGuard, Album3DController.importDrive); // Import ảnh từ Google Drive theo cardId
apiRouter.post("/album-3d/google-drive-import", authGuard, Album3DController.importDrive); // Import ảnh từ Google Drive (Toàn cục / Tạo thiệp mới)
apiRouter.patch("/cards/:id/publish", authGuard, CardController.publish); // Xuất bản thiệp
apiRouter.post("/cards/:id/translate", authGuard, CardController.translate); // AI dịch thiệp sang EN/ZH
apiRouter.delete("/cards/:id", authGuard, CardController.remove);
apiRouter.get("/cards/:cardId/export-excel", authGuard, ExportController.exportExcel); // Xuất Excel RSVP

// --- RSVP ROUTES ---
apiRouter.post("/rsvp", validate(RsvpSubmitSchema), RsvpController.submit);
apiRouter.get("/rsvp/:cardId/stats", authGuard, RsvpController.getStats);
apiRouter.get("/rsvp/by-slug/:slug/guest-list", RsvpController.getGuestList); // Danh sách xác nhận theo mã truy cập (không cần đăng nhập)

// --- WISHES ROUTES ---
apiRouter.post("/wishes", validate(WishSchema), WishController.submit);
apiRouter.get("/wishes/:cardId", WishController.list);

// --- WEDDING MEMORIES & LIVE PHOTOBOOTH ROUTES ---
apiRouter.post("/cards/:slug/memories", memoryUpload.single("photo"), WeddingMemoryController.create); // Khách gửi ảnh + lời chúc
apiRouter.get("/cards/:slug/memories", WeddingMemoryController.list); // Danh sách ảnh đã duyệt
apiRouter.get("/cards/:slug/memories/stream", WeddingMemoryController.stream); // SSE Stream cho Màn hình LED
apiRouter.get("/cards/:cardId/memories/admin", authGuard, WeddingMemoryController.adminList); // Quản lý ảnh (Host)
apiRouter.patch("/cards/:cardId/memories/:memoryId", authGuard, WeddingMemoryController.toggle); // Ẩn/Hiện ảnh (Host)
apiRouter.delete("/cards/:cardId/memories/:memoryId", authGuard, WeddingMemoryController.remove); // Xóa ảnh (Host)

// --- GUEST MANAGEMENT ---
apiRouter.post("/cards/:cardId/guests/import", authGuard, GuestController.import); // Nhập danh sách khách
apiRouter.get("/cards/:cardId/guests", authGuard, GuestController.list); // Xem danh sách khách
apiRouter.post("/cards/:cardId/guests", authGuard, GuestController.create);
apiRouter.delete("/cards/:cardId/guests", authGuard, GuestController.clear);
apiRouter.patch("/cards/:cardId/guests/:guestId/delivery", authGuard, GuestController.delivery);
apiRouter.post("/cards/:cardId/guests/:guestId/regenerate-token", authGuard, GuestController.regenerateToken);
apiRouter.put("/cards/:cardId/guests/:guestId", authGuard, GuestController.update);
apiRouter.delete("/cards/:cardId/guests/:guestId", authGuard, GuestController.remove);

// --- BILLING & PLAN CATALOG ---
apiRouter.get("/plans", BillingController.getPlans); // Public: active Plan catalog
apiRouter.get("/billing/summary", authGuard, BillingController.getSummary); // Authenticated: billing summary

// --- ORDER & PAYMENT ROUTES (OWNER) ---
apiRouter.post("/orders", authGuard, ownerGuard, validate(CreateOrderSchema), OrderController.create);
apiRouter.post("/orders/:orderId/submit-transfer", authGuard, ownerGuard, OrderController.submitTransfer);
apiRouter.get("/orders/:orderId", authGuard, OrderController.getOrder);
apiRouter.get("/orders/:orderCode/status", OrderController.checkStatus); // Legacy polling

// --- ADDON STORE ROUTES (TIỆN ÍCH BỔ SUNG) ---
apiRouter.get("/addons", optionalAuthGuard, AddonController.getCatalog);
apiRouter.post("/addons/orders", authGuard, ownerGuard, validate(CreateAddonOrderSchema), AddonController.createOrder);

// --- ADMIN: PAYMENT REVIEW ---
apiRouter.get("/admin/payment-orders", adminGuard, AdminPaymentController.listQueue);
apiRouter.get("/admin/payment-orders/:orderId", adminGuard, AdminPaymentController.getDetail);
apiRouter.post("/admin/payment-orders/:orderId/approve", adminGuard, AdminPaymentController.approve);
apiRouter.post("/admin/payment-orders/:orderId/reject", adminGuard, AdminPaymentController.reject);

// --- AI RAG CONSULTANT ROUTES ---
apiRouter.post("/ai/chat", validate(AiChatSchema), AiController.chat);
apiRouter.get("/ai/leads", authGuard, adminGuard, AiController.getLeads);
apiRouter.post("/ai/seed", authGuard, adminGuard, AiController.seedKnowledge);
apiRouter.get("/ai/knowledge", authGuard, adminGuard, AiController.getKnowledge);

// --- CUSTOM FORM ROUTES ---
apiRouter.post("/cards/:cardId/custom-form/:elementId/submit", CustomFormController.submit);
apiRouter.get("/cards/:cardId/custom-form/:elementId/submissions", authGuard, CustomFormController.getSubmissions);
apiRouter.delete("/cards/:cardId/custom-form/:elementId/submissions/:submissionId", authGuard, CustomFormController.deleteSubmission);

// --- REMINDER / CALENDAR ROUTES ---
apiRouter.get("/cards/:cardId/reminder/google-calendar-url", ReminderController.getGoogleCalendarUrl);
apiRouter.get("/cards/:cardId/reminder/ics", ReminderController.downloadIcs);

// --- GUEST SIGNATURE (SỔ LƯU BÚT) ROUTES ---
apiRouter.get("/signatures", authGuard, GuestSignatureController.getAccountSignatures); // Dashboard tổng hợp
apiRouter.post("/cards/:cardId/signature/:elementId/submit", GuestSignatureController.submit);
apiRouter.get("/cards/:cardId/signature/:elementId/gallery", GuestSignatureController.getGallery);
apiRouter.get("/cards/:cardId/signature/:elementId/list", authGuard, GuestSignatureController.getList);
apiRouter.patch("/cards/:cardId/signature/:elementId/:signatureId/approve", authGuard, GuestSignatureController.toggleApprove);
apiRouter.delete("/cards/:cardId/signature/:elementId/:signatureId", authGuard, GuestSignatureController.deleteSignature);

// --- CUSTOM DOMAIN & SLUG ROUTES ---
apiRouter.get("/domains", authGuard, DomainController.list);
apiRouter.post("/domains", authGuard, validate(CreateCustomDomainSchema), DomainController.create);
apiRouter.post("/domains/:id/verify", authGuard, DomainController.verify);
apiRouter.delete("/domains/:id", authGuard, DomainController.remove);
apiRouter.patch("/cards/:id/slug", authGuard, validate(UpdateCardSlugSchema), DomainController.updateSlug);
apiRouter.get("/domains/lookup/:domain", DomainController.lookupByDomain);
