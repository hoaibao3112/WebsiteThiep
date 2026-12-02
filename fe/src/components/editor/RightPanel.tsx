"use client";

import React, { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { useEditor, CanvasElement } from "./EditorContext";
import { SafeSvg } from "@/components/shared/SafeSvg";
import {
  X,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Share2,
  Check,
  ToggleLeft,
  ToggleRight,
  UploadCloud,
  Trash2,
  Palette,
  Sparkles,
  FlipHorizontal,
  FlipVertical,
  Maximize2,
  Lock,
  Unlock,
  Plus,
  Minus,
  QrCode,
  ArrowDownUp,
  BookOpen,
  Pencil,
  Camera,
  Type,
} from "lucide-react";
import { uploadSingleImage } from "@/lib/image-upload";
import { EditorField } from "@/lib/editor/template-registry";
import { STOCK_CATALOG } from "@/config/stock-catalog";
import { WidgetInspector } from "./WidgetInspector";

export function RightPanel() {
  const {
    selectedField,
    selectField,
    getFieldValue,
    updateFieldValue,
    isVip,
    selectedCanvasElement,
    triggerSave,
    saveState,
    showBottomToolbar,
    setShowBottomToolbar,
    showWishButton,
    setShowWishButton,
    showGiftQR,
    setShowGiftQR,
    showRSVP,
    setShowRSVP,
    draft,
  } = useEditor();

  if (selectedCanvasElement) {
    return <CanvasElementInspector element={selectedCanvasElement} />;
  }

  if (!selectedField) {
    return <DefaultInspector />;
  }

  const val = getFieldValue(selectedField);

  return (
    <aside className="w-72 sm:w-80 bg-white border-l border-stone-200 flex flex-col justify-between h-full select-none shrink-0 shadow-xs z-20">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 block">
              Thuộc Tính
            </span>
            <h3 className="text-sm font-bold text-stone-900 truncate max-w-[200px]">
              {selectedField.label}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Đóng thuộc tính"
            onClick={() => selectField(null)}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Content based on field type */}
        {selectedField.type === "text" && (
          <TextInspector field={selectedField} value={val} onChange={(next) => updateFieldValue(selectedField, next)} />
        )}

        {selectedField.type === "image" && (
          <ImageInspector field={selectedField} value={val} onChange={(next) => updateFieldValue(selectedField, next)} />
        )}

        {selectedField.type === "color" && (
          <ColorInspector field={selectedField} value={val} onChange={(next) => updateFieldValue(selectedField, next)} />
        )}

        {(selectedField.type === "font" || selectedField.type === "effect") && (
          <SelectInspector
            field={selectedField}
            value={val}
            onChange={(next) => updateFieldValue(selectedField, next)}
            isVip={isVip}
          />
        )}
      </div>

      {/* Save Button */}
      <div className="p-4 border-t border-stone-100 bg-stone-50/50">
        <button
          type="button"
          onClick={triggerSave}
          disabled={saveState === "saving"}
          className="w-full min-h-11 rounded-xl bg-gradient-to-r from-[#BE944E] to-[#D4AF37] text-white text-xs font-bold uppercase tracking-wider shadow-md hover:opacity-95 transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          {saveState === "saving" ? "Đang lưu..." : "Lưu Bản Nháp"}
        </button>
      </div>
    </aside>
  );
}

// ────────────────────────────────────────────────────────────────
// 1. DEFAULT INSPECTOR (When no element is selected)
// ────────────────────────────────────────────────────────────────

function DefaultInspector() {
  const {
    showBottomToolbar,
    setShowBottomToolbar,
    showWishButton,
    setShowWishButton,
    showGiftQR,
    setShowGiftQR,
    showRSVP,
    setShowRSVP,
    triggerSave,
    saveState,
    draft,
    updateFieldById,
    canvasHeight,
    setCanvasHeight,
    fitCanvasToContent,
    canvasMode,
    setCanvasMode,
    openAlbum3DEditor,
    setActiveTool,
    setCoverPhoto,
  } = useEditor();

  const [wishTab, setWishTab] = useState<"content" | "public" | "private">("content");
  const [expandWish, setExpandWish] = useState(false);
  const [expandColor, setExpandColor] = useState(false);
  const [expandCanvas, setExpandCanvas] = useState(false);
  const [expandAlbum, setExpandAlbum] = useState(false);

  const cardSlug = (draft as any).slug || "";
  const currentCoverUrl =
    (draft as any)?.categoryData?.coverPhotoUrl ||
    (draft as any)?.coverPhotoUrl ||
    (draft as any)?.photos?.find((p: any) => p.isCover)?.url ||
    (draft as any)?.photos?.[0]?.url ||
    "";

  return (
    <aside className="w-72 sm:w-80 bg-white border-l border-stone-200 flex flex-col justify-between h-full select-none shrink-0 shadow-xs z-20">
      <div className="flex-1 overflow-y-auto">
        {/* ── CONTEXTUAL HINT ── */}
        <div className="p-4 border-b border-stone-100">
          <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-rose-50/60 border border-amber-200/80 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
                <Sparkles className="size-4 text-amber-700" />
              </div>
              <div>
                <span className="text-xs font-bold text-stone-900 block">Thiết kế thiệp</span>
                <span className="text-[10px] text-stone-500">Click vào thiệp để chọn và chỉnh sửa</span>
              </div>
            </div>

            {/* Quick action hints */}
            <div className="space-y-1.5">
              {[
                { icon: Type, label: "Thêm văn bản", hint: "Text", action: () => setActiveTool("text") },
                { icon: ImageIcon, label: "Thêm ảnh", hint: "Image", action: () => setActiveTool("image") },
                { icon: Palette, label: "Đổi nền thiệp", hint: "BG", action: () => setActiveTool("background") },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.hint}
                    type="button"
                    onClick={item.action}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/80 hover:bg-white border border-amber-200/60 hover:border-amber-300 text-left text-xs font-semibold text-stone-700 hover:text-stone-900 transition cursor-pointer group shadow-2xs"
                  >
                    <Icon className="size-3.5 text-amber-700 shrink-0 group-hover:scale-110 transition-transform" />
                    <span>{item.label}</span>
                    <ChevronDown className="size-3 ml-auto text-stone-400 -rotate-90" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3">

          {/* ── ĐỔI ẢNH BÌA NHANH (COVER PHOTO) ── */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-b from-rose-50/70 to-white border border-rose-200/80 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-700">
                  <ImageIcon className="size-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-stone-800 block">Ảnh bìa thiệp</span>
                  <span className="text-[10px] text-stone-500">Thay nhanh ảnh bìa & phong bì mở đầu</span>
                </div>
              </div>
            </div>
            <PresetImageUploader
              label="Ảnh bìa chính"
              currentUrl={currentCoverUrl}
              onImageChange={(url) => setCoverPhoto(url)}
            />
          </div>

          {/* ── KÍCH THƯỚC & ĐỘ DÀI KHUNG THIỆP (CANVAS HEIGHT) ── */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-b from-amber-50/80 to-white border border-amber-200/90 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-600/10 text-amber-700">
                  <ArrowDownUp className="size-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-stone-800 block">Độ dài thiệp</span>
                  <span className="text-[10px] text-stone-500">Tăng chiều dài để thiết kế thêm</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-amber-900 bg-amber-100/90 px-2 py-0.5 rounded-md">
                {canvasHeight}px
              </span>
            </div>

            {/* Height Input & Step Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCanvasHeight(Math.max(600, canvasHeight - 200))}
                className="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-white hover:bg-amber-50 text-stone-700 text-xs font-bold transition cursor-pointer"
                title="Giảm 200px"
              >
                -200
              </button>
              <div className="relative flex-1">
                <input
                  type="number"
                  min={600}
                  max={15000}
                  step={100}
                  value={canvasHeight}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!isNaN(v)) setCanvasHeight(v);
                  }}
                  className="w-full text-center text-xs font-mono font-bold py-1.5 px-2 bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 font-sans pointer-events-none">px</span>
              </div>
              <button
                type="button"
                onClick={() => setCanvasHeight(canvasHeight + 200)}
                className="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-white hover:bg-amber-50 text-stone-700 text-xs font-bold transition cursor-pointer"
                title="Tăng 200px"
              >
                +200
              </button>
            </div>

            {/* Quick Add Presets */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setCanvasHeight(canvasHeight + 300)}
                className="py-1.5 px-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-[11px] font-bold transition flex items-center justify-center gap-1 shadow-xs cursor-pointer active:scale-95"
              >
                <Plus className="size-3" />
                +300px
              </button>
              <button
                type="button"
                onClick={() => setCanvasHeight(canvasHeight + 500)}
                className="py-1.5 px-2 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-200 text-amber-900 text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95"
              >
                +500px
              </button>
              <button
                type="button"
                onClick={() => setCanvasHeight(canvasHeight + 1000)}
                className="py-1.5 px-2 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-200 text-amber-900 text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95"
              >
                +1000px
              </button>
            </div>

            {/* Size Presets */}
            <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-amber-200/60 text-[10px]">
              <span className="text-stone-500 font-medium">Mức mẫu:</span>
              <div className="flex items-center gap-1">
                {[1200, 1800, 2500, 3500].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setCanvasHeight(h)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer transition ${canvasHeight === h ? "bg-amber-600 text-white font-bold" : "text-stone-600 hover:bg-amber-100/70"
                      }`}
                  >
                    {h}px
                  </button>
                ))}
              </div>
            </div>

            {/* Fit Content Button */}
            <button
              type="button"
              onClick={fitCanvasToContent}
              className="w-full py-1.5 px-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 hover:text-stone-900 text-[11px] font-medium transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Maximize2 className="size-3 text-stone-500" />
              <span>Thu gọn vừa vặn nội dung</span>
            </button>
          </div>

          {/* Share Link */}
          <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
            <div className="flex items-center gap-2">
              <Share2 className="size-4 text-amber-700" />
              <span className="text-xs font-bold text-amber-950">Thiệp cưới online</span>
            </div>
            <p className="text-[11px] text-stone-600">
              Khách mời có thể xem trên điện thoại và gửi lời chúc trực tiếp:
            </p>
            <div className="flex items-center gap-1 text-[11px] font-mono font-semibold text-amber-800 bg-white px-2 py-1.5 rounded-lg border border-amber-200 truncate">
              /thiep/{cardSlug || "..."}
            </div>
          </div>

          {/* Album 3D & Bìa Sau (Màn Kết) */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50/90 to-rose-50/70 border border-amber-200/90 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-amber-800" />
                <span className="text-xs font-bold text-amber-950">Album 3D &amp; Bìa Sau</span>
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded-full">
                VIP Màn Kết
              </span>
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed font-light">
              Tùy biến màn kết &ldquo;Forever &amp; Always&rdquo;, lời cảm ơn, mẫu viền, và album lật trang 3D.
            </p>

            {/* Nút Xem Ngay Cuốn Album 3D Trực Tiếp */}
            <button
              type="button"
              onClick={() => setCanvasMode(canvasMode === "album3d" ? "card" : "album3d")}
              className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${canvasMode === "album3d"
                  ? "bg-stone-900 text-amber-300 hover:bg-black"
                  : "bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950"
                }`}
            >
              <BookOpen className="size-4" />
              <span>{canvasMode === "album3d" ? "Quay lại thiết kế thiệp" : "Xem & Lật Album 3D Trực Tiếp"}</span>
            </button>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  openAlbum3DEditor("backCover");
                }}
                className="py-1.5 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-bold shadow-2xs transition flex items-center justify-center gap-1 cursor-pointer active:scale-95"
              >
                <Pencil className="size-3" />
                <span>Chỉnh Bìa Sau</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  openAlbum3DEditor("frontCover");
                }}
                className="py-1.5 px-2 rounded-xl bg-white hover:bg-stone-50 border border-amber-200 text-stone-800 text-xs font-semibold transition cursor-pointer"
              >
                Bìa Trước
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                openAlbum3DEditor("drive");
              }}
              className="w-full py-1.5 px-2 rounded-xl bg-stone-900 hover:bg-black text-amber-300 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
            >
              <Camera className="size-3 text-amber-400" />
              <span>Quản Lý Ảnh &amp; Drive</span>
            </button>
          </div>

          {/* Bottom Toolbar Toggles */}
          <div className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800">Thanh công cụ dưới</span>
              <button
                type="button"
                onClick={() => setShowBottomToolbar((v) => !v)}
                className="text-stone-700 cursor-pointer"
              >
                {showBottomToolbar ? (
                  <ToggleRight className="size-6 text-amber-600" />
                ) : (
                  <ToggleLeft className="size-6 text-stone-300" />
                )}
              </button>
            </div>
            <p className="text-[10px] text-stone-400">
              Hiển thị thanh công cụ tiện ích ở góc dưới màn hình khi khách xem thiệp.
            </p>

            {showBottomToolbar && (
              <div className="space-y-2 pt-2 border-t border-stone-200/80">
                {/* Lời chúc */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    <span className="font-semibold text-stone-700">Lời chúc</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWishButton((v) => !v)}
                    className="cursor-pointer"
                  >
                    {showWishButton ? (
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">BẬT</span>
                    ) : (
                      <span className="text-[10px] font-bold text-stone-400 bg-stone-100 px-2 py-0.5 rounded">TẮT</span>
                    )}
                  </button>
                </div>

                {/* Hộp quà / QR */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span className="font-semibold text-stone-700">Hộp quà / QR</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowGiftQR((v) => !v)}
                    className="cursor-pointer"
                  >
                    {showGiftQR ? (
                      <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">BẬT</span>
                    ) : (
                      <span className="text-[10px] font-bold text-stone-400 bg-stone-100 px-2 py-0.5 rounded">TẮT</span>
                    )}
                  </button>
                </div>

                {/* RSVP */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="font-semibold text-stone-700">RSVP Tham dự</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRSVP((v) => !v)}
                    className="cursor-pointer"
                  >
                    {showRSVP ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">BẬT</span>
                    ) : (
                      <span className="text-[10px] font-bold text-stone-400 bg-stone-100 px-2 py-0.5 rounded">TẮT</span>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Cài đặt lời chúc */}
          <div className="rounded-2xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandWish((v) => !v)}
              className="w-full p-3 bg-stone-50 flex items-center justify-between text-xs font-bold text-stone-800 cursor-pointer"
            >
              <span>Cài đặt lời chúc</span>
              {expandWish ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </button>

            {expandWish && (
              <div className="p-3 space-y-2 bg-white">
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-stone-100 rounded-lg text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setWishTab("content")}
                    className={`py-1 rounded cursor-pointer ${wishTab === "content" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500"
                      }`}
                  >
                    Nội dung
                  </button>
                  <button
                    type="button"
                    onClick={() => setWishTab("public")}
                    className={`py-1 rounded cursor-pointer ${wishTab === "public" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500"
                      }`}
                  >
                    Công khai
                  </button>
                  <button
                    type="button"
                    onClick={() => setWishTab("private")}
                    className={`py-1 rounded cursor-pointer ${wishTab === "private" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500"
                      }`}
                  >
                    Kiểm duyệt
                  </button>
                </div>
                <p className="text-[11px] text-stone-500 pt-1">
                  {wishTab === "content" && "Cho phép khách mời để lại lời chúc mừng và gửi ảnh trực tiếp trên thiệp."}
                  {wishTab === "public" && "Tất cả khách mời đều nhìn thấy lời chúc của nhau trên sổ lưu bút."}
                  {wishTab === "private" && "Chỉ hiển thị lời chúc sau khi được cô dâu chú rể duyệt."}
                </p>
              </div>
            )}
          </div>

          {/* Tùy chỉnh màu sắc nhanh */}
          <div className="rounded-2xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandColor((v) => !v)}
              className="w-full p-3 bg-stone-50 flex items-center justify-between text-xs font-bold text-stone-800 cursor-pointer"
            >
              <span>Tùy chỉnh màu sắc</span>
              {expandColor ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </button>

            {expandColor && (
              <div className="p-3 space-y-2 bg-white">
                <div className="grid grid-cols-6 gap-1.5">
                  {["#BE944E", "#8B1E2D", "#B76E79", "#2D5A27", "#4169A1", "#1F2937"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateFieldById("primary-color", c)}
                      className="w-8 h-8 rounded-full border border-black/10 shadow-2xs transition hover:scale-110 cursor-pointer"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>{/* end p-4 space-y-3 */}
      </div>

      {/* Save Button */}
      <div className="p-4 border-t border-stone-100 bg-stone-50/50">
        <button
          type="button"
          onClick={triggerSave}
          disabled={saveState === "saving"}
          className="w-full min-h-11 rounded-xl bg-gradient-to-r from-[#BE944E] to-[#D4AF37] text-white text-xs font-bold uppercase tracking-wider shadow-md hover:opacity-95 transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          {saveState === "saving" ? "Đang lưu..." : "Lưu Bản Nháp"}
        </button>
      </div>
    </aside>
  );
}

// ────────────────────────────────────────────────────────────────
// 2. TEXT INSPECTOR
// ────────────────────────────────────────────────────────────────

function TextInspector({
  field,
  value,
  onChange,
}: {
  field: EditorField;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [align, setAlign] = useState<"left" | "center" | "right" | "justify">("center");
  const [fontSize, setFontSize] = useState<number>(field.defaultFontSize || 16);
  const [opacity, setOpacity] = useState<number>(1);

  const textVal = typeof value === "string" ? value : "";

  return (
    <div className="space-y-4">
      {/* Kiểu chữ */}
      <div>
        <label className="text-[11px] font-bold text-stone-600 block mb-1.5">Kiểu chữ</label>
        <div className="flex gap-1 bg-stone-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setIsBold((v) => !v)}
            className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${isBold ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-900"
              }`}
            title="Đậm"
          >
            <Bold className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsItalic((v) => !v)}
            className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${isItalic ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-900"
              }`}
            title="Nghiêng"
          >
            <Italic className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsUnderline((v) => !v)}
            className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${isUnderline ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-900"
              }`}
            title="Gạch chân"
          >
            <Underline className="size-4" />
          </button>
        </div>
      </div>

      {/* Căn chỉnh */}
      <div>
        <label className="text-[11px] font-bold text-stone-600 block mb-1.5">Căn chỉnh</label>
        <div className="flex gap-1 bg-stone-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setAlign("left")}
            className={`flex-1 p-1.5 rounded-lg flex items-center justify-center transition cursor-pointer ${align === "left" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500"
              }`}
          >
            <AlignLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setAlign("center")}
            className={`flex-1 p-1.5 rounded-lg flex items-center justify-center transition cursor-pointer ${align === "center" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500"
              }`}
          >
            <AlignCenter className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setAlign("right")}
            className={`flex-1 p-1.5 rounded-lg flex items-center justify-center transition cursor-pointer ${align === "right" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500"
              }`}
          >
            <AlignRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setAlign("justify")}
            className={`flex-1 p-1.5 rounded-lg flex items-center justify-center transition cursor-pointer ${align === "justify" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500"
              }`}
          >
            <AlignJustify className="size-4" />
          </button>
        </div>
      </div>

      {/* Cỡ chữ */}
      <div>
        <label className="text-[11px] font-bold text-stone-600 block mb-1.5">Cỡ chữ (px)</label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFontSize((s) => Math.max(10, s - 1))}
            className="w-9 h-9 rounded-xl border border-stone-200 bg-stone-50 text-stone-700 font-bold hover:bg-stone-100 flex items-center justify-center cursor-pointer"
          >
            -
          </button>
          <input
            type="number"
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="flex-1 h-9 rounded-xl border border-stone-200 text-center font-bold text-xs"
          />
          <button
            type="button"
            onClick={() => setFontSize((s) => Math.min(72, s + 1))}
            className="w-9 h-9 rounded-xl border border-stone-200 bg-stone-50 text-stone-700 font-bold hover:bg-stone-100 flex items-center justify-center cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      {/* Độ trong suốt (Opacity) */}
      <div>
        <div className="flex justify-between text-[11px] font-bold text-stone-600 mb-1.5">
          <span>Trong suốt</span>
          <span className="font-mono text-stone-500">{Math.round(opacity * 100)}%</span>
        </div>
        <input
          type="range"
          min="0.1"
          max="1"
          step="0.05"
          value={opacity}
          onChange={(e) => setOpacity(parseFloat(e.target.value))}
          className="w-full accent-amber-600 cursor-pointer"
        />
      </div>

      {/* Nội dung text */}
      <div>
        <label className="text-[11px] font-bold text-stone-600 block mb-1.5">
          Nội dung văn bản:
        </label>
        <textarea
          value={textVal}
          maxLength={field.maxLength}
          onChange={(e) => onChange(e.target.value)}
          rows={field.maxLength && field.maxLength > 150 ? 4 : 2}
          className="w-full rounded-xl border border-stone-300 bg-white p-2.5 text-xs font-semibold text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none leading-relaxed shadow-2xs"
          placeholder={`Nhập ${field.label.toLowerCase()}...`}
        />
        {field.maxLength && (
          <div className="text-right text-[10px] text-stone-400 mt-1">
            {textVal.length}/{field.maxLength} ký tự
          </div>
        )}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// 3. IMAGE INSPECTOR
// ────────────────────────────────────────────────────────────────

function ImageInspector({
  field,
  value,
  onChange,
}: {
  field: EditorField;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [opacity, setOpacity] = useState(1);

  const imgUrl = typeof value === "string" ? value : "";

  const handleChoose = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn file hình ảnh (JPG, PNG, WebP)");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Dung lượng ảnh tối đa 10MB");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const url = await uploadSingleImage(file);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tải ảnh thất bại");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Preview */}
      <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 shadow-inner flex items-center justify-center relative">
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={field.label}
            className="w-full h-full object-cover"
            style={{ opacity }}
          />
        ) : (
          <div className="text-center p-4 text-stone-400 space-y-1">
            <ImageIcon className="size-8 mx-auto stroke-1" />
            <p className="text-xs">Chưa có ảnh</p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void handleChoose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex-1 min-h-10 rounded-xl bg-stone-900 text-white text-xs font-bold uppercase tracking-wider shadow-sm hover:bg-stone-800 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
        >
          <UploadCloud className="size-4" />
          <span>{uploading ? "Đang tải..." : "Thay Ảnh Mới"}</span>
        </button>

        {imgUrl && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="min-h-10 px-3 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
            title="Xóa ảnh"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>

      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

      {/* Opacity slider */}
      <div>
        <div className="flex justify-between text-[11px] font-bold text-stone-600 mb-1.5">
          <span>Trong suốt</span>
          <span className="font-mono text-stone-500">{Math.round(opacity * 100)}%</span>
        </div>
        <input
          type="range"
          min="0.1"
          max="1"
          step="0.05"
          value={opacity}
          onChange={(e) => setOpacity(parseFloat(e.target.value))}
          className="w-full accent-amber-600 cursor-pointer"
        />
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// 4. COLOR INSPECTOR
// ────────────────────────────────────────────────────────────────

function ColorInspector({
  field,
  value,
  onChange,
}: {
  field: EditorField;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const current = typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : "#BE944E";

  return (
    <div className="space-y-4">
      <div>
        <label className="text-[11px] font-bold text-stone-600 block mb-2">Bảng màu nhanh</label>
        <div className="grid grid-cols-4 gap-2">
          {["#BE944E", "#8B1E2D", "#B76E79", "#751624", "#2D5A27", "#4169A1", "#1F2937", "#D4AF37"].map(
            (c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange(c)}
                className="h-10 rounded-xl border border-black/10 shadow-2xs transition hover:scale-105 flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: c }}
              >
                {current.toLowerCase() === c.toLowerCase() && (
                  <Check className="size-4 text-white drop-shadow" />
                )}
              </button>
            )
          )}
        </div>
      </div>

      <div>
        <label className="text-[11px] font-bold text-stone-600 block mb-1.5">Chọn màu tùy ý</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={current}
            onChange={(e) => onChange(e.target.value)}
            className="w-10 h-10 rounded-xl border border-stone-300 p-0.5 cursor-pointer bg-white"
          />
          <input
            type="text"
            value={current}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 h-10 rounded-xl border border-stone-300 px-3 text-xs font-mono font-bold uppercase text-stone-800"
          />
        </div>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// 5. SELECT INSPECTOR (Font / Effect)
// ────────────────────────────────────────────────────────────────

function SelectInspector({
  field,
  value,
  onChange,
  isVip,
}: {
  field: EditorField;
  value: unknown;
  onChange: (value: unknown) => void;
  isVip: boolean;
}) {
  return (
    <div className="space-y-2">
      <label className="text-[11px] font-bold text-stone-600 block">Lựa chọn kiểu:</label>
      <select
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-11 rounded-xl border border-stone-300 bg-white px-3 text-xs font-bold text-stone-800 focus:border-amber-500 focus:outline-none cursor-pointer"
      >
        <option value="">Mặc định của mẫu thiệp</option>
        {field.allowedValues
          ?.filter((option) => isVip || !["GATE_OPEN", "GIFT_BOX", "ROYAL_CURTAIN", "ORIENTAL_DOOR", "BALLOON"].includes(option))
          .map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
      </select>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// 6. CANVAS ELEMENT INSPECTOR (WYSIWYG Free Drag Elements)
// ────────────────────────────────────────────────────────────────

function PresetImageUploader({
  label,
  currentUrl,
  onImageChange,
  isCircular = false,
}: {
  label: string;
  currentUrl?: string;
  onImageChange: (url: string) => void;
  isCircular?: boolean;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const url = await uploadSingleImage(file);
      if (url) onImageChange(url);
    } catch (err) {
      console.error("Lỗi upload ảnh:", err);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="flex items-center gap-2.5 p-2 bg-stone-50 rounded-xl border border-stone-200 shadow-2xs">
      <div className={`size-12 overflow-hidden bg-white border border-stone-200 shrink-0 flex items-center justify-center ${isCircular ? "rounded-full" : "rounded-lg"}`}>
        {currentUrl ? (
          <img src={currentUrl} alt={label} className="w-full h-full object-cover" />
        ) : (
          <ImageIcon className="size-5 text-stone-300" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <span className="text-[11px] font-bold text-stone-700 block truncate">{label}</span>
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="mt-1 text-[10px] font-semibold text-amber-800 hover:text-amber-950 bg-white hover:bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200 transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1 shadow-2xs"
        >
          <UploadCloud className="size-3 text-amber-700" />
          {isUploading ? "Đang tải..." : "Đổi ảnh"}
        </button>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </div>
    </div>
  );
}

function CanvasElementInspector({ element }: { element: CanvasElement }) {
  const {
    updateCanvasElement,
    replaceSelectedImage,
    selectElement,
    setActiveTool,
    triggerSave,
    saveState,
    draft,
    reorderElementLayer,
    duplicateCanvasElement,
    removeCanvasElement,
  } = useEditor();
  const [expandColor, setExpandColor] = useState(true);
  const [expandPadding, setExpandPadding] = useState(false);
  const [expandFlip, setExpandFlip] = useState(false);
  const [expandBorder, setExpandBorder] = useState(false);
  const [expandShadow, setExpandShadow] = useState(false);
  const [expandLink, setExpandLink] = useState(false);
  const [expandMotion, setExpandMotion] = useState(false);
  const [expandLoopMotion, setExpandLoopMotion] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showCropModal, setShowCropModal] = useState(false);
  const [keepAspectRatio, setKeepAspectRatio] = useState(true);

  const handleWidthChange = (newWidth: number) => {
    const clampedW = Math.max(20, Math.min(390, Math.round(newWidth)));
    const ratio = clampedW / Math.max(1, element.width);
    const newHeight = keepAspectRatio ? Math.max(10, Math.round(element.height * ratio)) : element.height;
    const patch: Partial<CanvasElement> = { width: clampedW, height: newHeight };
    if (element.type === "sticker" || element.type === "stock" || element.type === "text") {
      patch.fontSize = Math.max(10, Math.min(260, Math.round((element.fontSize || 40) * ratio)));
    }
    updateCanvasElement(element.id, patch);
  };

  const handleHeightChange = (newHeight: number) => {
    const clampedH = Math.max(10, Math.min(1200, Math.round(newHeight)));
    const ratio = clampedH / Math.max(1, element.height);
    const newWidth = keepAspectRatio ? Math.max(20, Math.min(390, Math.round(element.width * ratio))) : element.width;
    const patch: Partial<CanvasElement> = { width: newWidth, height: clampedH };
    if (element.type === "sticker" || element.type === "stock" || element.type === "text") {
      patch.fontSize = Math.max(10, Math.min(260, Math.round((element.fontSize || 40) * ratio)));
    }
    updateCanvasElement(element.id, patch);
  };

  const handleScaleMultiplier = (multiplier: number) => {
    const newW = Math.max(20, Math.min(390, Math.round(element.width * multiplier)));
    const newH = Math.max(10, Math.min(1200, Math.round(element.height * multiplier)));
    const patch: Partial<CanvasElement> = { width: newW, height: newH };
    if (element.type === "sticker" || element.type === "stock" || element.type === "text") {
      patch.fontSize = Math.max(10, Math.min(260, Math.round((element.fontSize || 40) * multiplier)));
    }
    updateCanvasElement(element.id, patch);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const qrFileInputRef = useRef<HTMLInputElement>(null);

  const updateCustomData = (patch: Record<string, any>) => {
    updateCanvasElement(element.id, {
      customData: {
        ...(element.customData || {}),
        ...patch,
      },
    });
  };

  const handleQrImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const url = await uploadSingleImage(file);
      if (url) {
        updateCustomData({ qrUrl: url });
      }
    } catch (err) {
      console.error("Lỗi tải mã QR:", err);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const url = await uploadSingleImage(file);
      if (url) {
        replaceSelectedImage(url);
      }
    } catch (err) {
      console.error("Lỗi đổi ảnh:", err);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const FONT_OPTIONS = [
    { label: "Playfair Display", value: "Playfair Display" },
    { label: "Great Vibes", value: "Great Vibes" },
    { label: "Cormorant Garamond", value: "Cormorant Garamond" },
    { label: "Montserrat", value: "Montserrat" },
    { label: "Cinzel", value: "Cinzel" },
    { label: "Dancing Script", value: "Dancing Script" },
    { label: "Alex Brush", value: "Alex Brush" },
    { label: "Be Vietnam Pro", value: "Be Vietnam Pro" },
  ];

  const catalogStockItem = element.stockId
    ? STOCK_CATALOG.find((i) => i.id === element.stockId)
    : undefined;

  const previewThumbnail =
    element.presetId === "p-envelope-pink" || element.presetId === "p1"
      ? "/images/demo/envelope-pink-thumb.png"
      : element.imageUrl || catalogStockItem?.imageUrl || element.content;

  const isTextElement = element.type === "text";
  const isStockElement = element.type === "stock" || element.type === "sticker";

  return (
    <aside className="w-72 sm:w-80 bg-white border-l border-stone-200 flex flex-col justify-between h-full select-none shrink-0 shadow-xs z-20">
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {/* Header chuẩn ảnh mẫu: THUỘC TÍNH */}
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700">
              THUỘC TÍNH
            </h3>
            <p className="text-[10px] text-stone-400 truncate max-w-[200px]">
              {element.title || (isTextElement ? "Văn bản" : "Thành phần thiết kế")}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng thuộc tính"
            onClick={() => selectElement(null)}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* ── THUMBNAIL PREVIEW & NÚT ĐỔI STOCK / ĐỔI ẢNH (KHỚP 100% ẢNH MẪU) ── */}
        {element.type === "widget" && <WidgetInspector element={element} />}
        {!isTextElement && element.type !== "widget" && (
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            {/* Visual Thumbnail */}
            <div className="w-full h-28 rounded-xl bg-white border border-stone-200 overflow-hidden flex items-center justify-center relative shadow-xs p-2">
              {element.presetId === "p-envelope-pink" || element.presetId === "p1" ? (
                <div className="w-20 h-14 bg-[#F294A6] rounded-md relative shadow-sm flex items-center justify-center border border-pink-300">
                  <div className="absolute -top-3 w-16 h-8 bg-[#EFA0AF] [clip-path:polygon(50%_0%,0%_100%,100%_100%)]" />
                  <div className="size-3.5 rounded-full bg-pink-600 border border-white text-[5px] text-white flex items-center justify-center font-bold">ML</div>
                </div>
              ) : element.stockId === "w1" || element.title?.includes("nến") ? (
                <div className="w-full h-full flex items-center justify-center">
                  <svg viewBox="0 0 100 120" className="h-full object-contain drop-shadow">
                    <ellipse cx="50" cy="112" rx="20" ry="5" fill="#8BB8D4" />
                    <rect x="47" y="55" width="6" height="57" rx="3" fill="#8BB8D4" />
                    <path d="M 25 70 Q 25 90 50 90 Q 75 90 75 70" stroke="#8BB8D4" strokeWidth="5" fill="none" strokeLinecap="round" />
                    <rect x="22" y="45" width="6" height="25" rx="2" fill="#FEF9E7" stroke="#8BB8D4" strokeWidth="1.5" />
                    <rect x="47" y="32" width="6" height="25" rx="2" fill="#FEF9E7" stroke="#8BB8D4" strokeWidth="1.5" />
                    <rect x="72" y="45" width="6" height="25" rx="2" fill="#FEF9E7" stroke="#8BB8D4" strokeWidth="1.5" />
                    <ellipse cx="25" cy="38" rx="3" ry="6" fill="#F59E0B" />
                    <ellipse cx="50" cy="25" rx="3.5" ry="7" fill="#F59E0B" />
                    <ellipse cx="75" cy="38" rx="3" ry="6" fill="#F59E0B" />
                  </svg>
                </div>
              ) : (element.svgContent || catalogStockItem?.svgContent) ? (
                <SafeSvg
                  className="w-full h-full flex items-center justify-center p-2"
                  style={{ color: element.color || catalogStockItem?.color || "#BE944E" }}
                  svg={element.svgContent || catalogStockItem?.svgContent || ""}
                />
              ) : previewThumbnail && (previewThumbnail.startsWith("http") || previewThumbnail.startsWith("/")) ? (
                <img
                  src={previewThumbnail}
                  alt={element.title || "Phần tử"}
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <span className="text-3xl">{element.content || "✨"}</span>
              )}
            </div>

            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />

            {/* Action Buttons */}
            {isStockElement ? (
              <button
                type="button"
                onClick={() => setActiveTool("stock")}
                className="w-full py-2 px-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-semibold shadow-2xs transition cursor-pointer text-center"
              >
                Đổi stock
              </button>
            ) : (element.type === "image" || Boolean(element.imageUrl)) ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCropModal(true)}
                    className="py-1.5 px-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-semibold shadow-2xs transition cursor-pointer text-center"
                  >
                    Cắt ảnh
                  </button>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="py-1.5 px-3 rounded-xl border border-stone-200 bg-white hover:bg-amber-50 hover:border-amber-300 text-amber-800 text-xs font-semibold shadow-2xs transition cursor-pointer text-center disabled:opacity-50"
                  >
                    {isUploading ? "Đang tải..." : "Đổi ảnh"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-200/80">
                  <div>
                    <label className="text-[10px] font-bold text-stone-600 block mb-0.5">Góc căn ảnh</label>
                    <select
                      value={element.customData?.objectPosition || "center top"}
                      onChange={(e) => updateCustomData({ objectPosition: e.target.value })}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-stone-200 bg-white focus:outline-blue-500"
                    >
                      <option value="center top">Gương mặt (Phía trên)</option>
                      <option value="center 20%">Gần trên (20%)</option>
                      <option value="center center">Chính giữa (50%)</option>
                      <option value="center bottom">Phía dưới</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-stone-600 block mb-0.5">Tỷ lệ khung</label>
                    <select
                      value={element.customData?.objectFit || "cover"}
                      onChange={(e) => updateCustomData({ objectFit: e.target.value })}
                      className="w-full px-2 py-1 text-xs rounded-lg border border-stone-200 bg-white focus:outline-blue-500"
                    >
                      <option value="cover">Lấp đầy (Cover)</option>
                      <option value="contain">Trọn vẹn (Contain)</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA THÔNG TIN CHO PRESET MỪNG CƯỚI & QR (p-wedding-gift-luxury) ── */}
        {element.presetId === "p-wedding-gift-luxury" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <div className="flex items-center gap-2 pb-1.5 border-b border-stone-200">
              <QrCode className="size-4 text-amber-700" />
              <span className="text-xs font-bold text-stone-800 uppercase tracking-wide">
                Cài đặt Mừng Cưới & Mã QR
              </span>
            </div>

            {/* Chú rể */}
            <div className="space-y-1.5 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-[11px] font-bold text-stone-700 flex items-center gap-1">
                🤵 Tài khoản Chú Rể
              </span>
              <input
                type="text"
                placeholder="Tên chú rể (VD: Hoàng Long)"
                value={element.customData?.groomName ?? ""}
                onChange={(e) => updateCustomData({ groomName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 bg-stone-50/50"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Ngân hàng (Vietcombank...)"
                  value={element.customData?.groomBank ?? ""}
                  onChange={(e) => updateCustomData({ groomBank: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 bg-stone-50/50"
                />
                <input
                  type="text"
                  placeholder="Số tài khoản"
                  value={element.customData?.groomAccount ?? ""}
                  onChange={(e) => updateCustomData({ groomAccount: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 bg-stone-50/50 font-mono font-medium"
                />
              </div>
            </div>

            {/* Cô dâu */}
            <div className="space-y-1.5 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-[11px] font-bold text-stone-700 flex items-center gap-1">
                👰 Tài khoản Cô Dâu
              </span>
              <input
                type="text"
                placeholder="Tên cô dâu (VD: Bảo Ngọc)"
                value={element.customData?.brideName ?? ""}
                onChange={(e) => updateCustomData({ brideName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 bg-stone-50/50"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Ngân hàng (Techcombank...)"
                  value={element.customData?.brideBank ?? ""}
                  onChange={(e) => updateCustomData({ brideBank: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 bg-stone-50/50"
                />
                <input
                  type="text"
                  placeholder="Số tài khoản"
                  value={element.customData?.brideAccount ?? ""}
                  onChange={(e) => updateCustomData({ brideAccount: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 bg-stone-50/50 font-mono font-medium"
                />
              </div>
            </div>

            {/* Ảnh QR Tùy chỉnh */}
            <div className="space-y-1.5 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-[11px] font-bold text-stone-700 block">
                📷 Ảnh Mã QR (Tùy chọn)
              </span>
              <p className="text-[10px] text-stone-500 leading-relaxed">
                Hệ thống tự động sinh mã VietQR theo số tài khoản ở trên. Nếu muốn dùng mã QR riêng (MoMo, ZaloPay, QR ngân hàng có logo), bạn hãy tải ảnh lên:
              </p>
              <input
                type="file"
                ref={qrFileInputRef}
                accept="image/*"
                className="hidden"
                onChange={handleQrImageUpload}
              />
              <div className="flex gap-2 items-center pt-1">
                <button
                  type="button"
                  onClick={() => qrFileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-semibold cursor-pointer transition"
                >
                  {isUploading ? "Đang tải..." : "Tải ảnh QR lên"}
                </button>
                {element.customData?.qrUrl && (
                  <button
                    type="button"
                    onClick={() => updateCustomData({ qrUrl: undefined })}
                    className="text-[10px] text-rose-600 hover:underline cursor-pointer"
                  >
                    Dùng lại VietQR tự động
                  </button>
                )}
              </div>
            </div>

            {/* Lời nhắn mừng cưới */}
            <div className="space-y-1.5 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-[11px] font-bold text-stone-700 block">
                ✍️ Lời mời mừng cưới
              </span>
              <input
                type="text"
                placeholder="Tiêu đề (MỪNG CƯỚI)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 bg-stone-50/50"
              />
              <textarea
                rows={3}
                placeholder="Lời nhắn gửi khách mời"
                value={element.customData?.message ?? ""}
                onChange={(e) => updateCustomData({ message: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 bg-stone-50/50"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO ABOUT US: CÔ DÂU (p-about-bride) ── */}
        {element.presetId === "p-about-bride" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              👰 Thông tin & Ảnh Cô Dâu
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <PresetImageUploader
                label="Ảnh Chân Dung Cô Dâu"
                currentUrl={element.customData?.brideAvatar || element.customData?.bridePhoto || element.imageUrl || "/images/demo/templates/t03-sweet-pink/bride.jpg"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), brideAvatar: url, bridePhoto: url },
                  });
                }}
              />
              <PresetImageUploader
                label="Ảnh Đôi Ngang (Phía Dưới)"
                currentUrl={element.customData?.couplePhoto || "/images/demo/templates/t03-sweet-pink/gallery-7.jpg"}
                onImageChange={(url) => updateCustomData({ couplePhoto: url })}
              />
              <input
                type="text"
                placeholder="Họ tên cô dâu (Nguyễn Mai Anh)"
                value={element.customData?.brideName ?? ""}
                onChange={(e) => updateCustomData({ brideName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-semibold"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO ABOUT US: CHÚ RỂ (p-about-groom) ── */}
        {element.presetId === "p-about-groom" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🤵 Thông tin & Ảnh Chú Rể
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <PresetImageUploader
                label="Ảnh Chân Dung Chú Rể"
                currentUrl={element.customData?.groomAvatar || element.customData?.groomPhoto || element.imageUrl || "/images/demo/templates/t03-sweet-pink/groom.jpg"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), groomAvatar: url, groomPhoto: url },
                  });
                }}
              />
              <PresetImageUploader
                label="Ảnh Đôi Ngang (Phía Dưới)"
                currentUrl={element.customData?.couplePhoto || "/images/demo/templates/t03-sweet-pink/gallery-8.jpg"}
                onImageChange={(url) => updateCustomData({ couplePhoto: url })}
              />
              <input
                type="text"
                placeholder="Họ tên chú rể (Phạm Quốc Huy)"
                value={element.customData?.groomName ?? ""}
                onChange={(e) => updateCustomData({ groomName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-semibold"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO SWEET MARRY ME (p-sweet-marry-me) ── */}
        {element.presetId === "p-sweet-marry-me" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              💍 Ảnh Khoảnh Khắc Cầu Hôn
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <PresetImageUploader
                label="Ảnh Đôi Phía Trên"
                currentUrl={element.customData?.photoTop || element.imageUrl || "/images/demo/templates/t03-sweet-pink/gallery-1.jpg"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    customData: { ...(element.customData || {}), photoTop: url },
                  });
                }}
              />
              <PresetImageUploader
                label="Ảnh Cô Dâu Phía Dưới"
                currentUrl={element.customData?.photoBottom || "/images/demo/templates/t03-sweet-pink/bride.jpg"}
                onImageChange={(url) => updateCustomData({ photoBottom: url })}
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LỊCH CƯỚI TRÁI TIM (p-calendar-heart-photo) ── */}
        {element.presetId === "p-calendar-heart-photo" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              📅 Ảnh Nền Lịch Cưới
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <PresetImageUploader
                label="Ảnh Nền Lịch Cưới"
                currentUrl={element.customData?.photoUrl || element.imageUrl || "/images/demo/templates/t03-sweet-pink/cover.jpg"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), photoUrl: url },
                  });
                }}
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO ALBUM ẢNH STACK (p-gallery-editorial-stack) ── */}
        {element.presetId === "p-gallery-editorial-stack" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🖼️ Bộ 3 Ảnh Album Xếp Lớp
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              {[0, 1, 2].map((idx) => {
                const photos = Array.isArray(element.customData?.photos) ? element.customData.photos : [];
                return (
                  <PresetImageUploader
                    key={idx}
                    label={`Ảnh ${idx + 1}`}
                    currentUrl={photos[idx] || `/images/demo/templates/t03-sweet-pink/gallery-${idx + 1}.jpg`}
                    onImageChange={(url) => {
                      const next = [...photos];
                      next[idx] = url;
                      updateCustomData({ photos: next });
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA THÔNG TIN CHO PHONG BÌ SÁP SONG HỶ (p-envelope-songhy) ── */}
        {element.presetId === "p-envelope-songhy" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              💌 Chữ trên thiệp phong bì
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tên Chú Rể"
                  value={element.customData?.groomName ?? ""}
                  onChange={(e) => updateCustomData({ groomName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
                <input
                  type="text"
                  placeholder="Tên Cô Dâu"
                  value={element.customData?.brideName ?? ""}
                  onChange={(e) => updateCustomData({ brideName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
              </div>
              <input
                type="text"
                placeholder="Ngày cưới (VD: 28 • 12 • 2026)"
                value={element.customData?.dateStr ?? ""}
                onChange={(e) => updateCustomData({ dateStr: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono"
              />
              <input
                type="text"
                placeholder="Tiêu đề (Save Our Date / THIỆP MỜI)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA THÔNG TIN CHO LỄ THÀNH HÔN (p-le-thanh-hon) ── */}
        {element.presetId === "p-le-thanh-hon" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              💒 Thông tin Lễ Thành Hôn
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Tiêu đề (LỄ THÀNH HÔN & NHẬP TIỆC)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <input
                type="text"
                placeholder="Thời gian (VD: 11:00 • 18 Tháng 12, 2026)"
                value={element.customData?.timeStr ?? ""}
                onChange={(e) => updateCustomData({ timeStr: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <input
                type="text"
                placeholder="Ngày âm lịch (VD: Nhằm ngày 10 tháng 11 năm Bính Ngọ)"
                value={element.customData?.lunarStr ?? ""}
                onChange={(e) => updateCustomData({ lunarStr: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <input
                type="text"
                placeholder="Địa điểm (VD: Tại Tư gia Nhà Trai / Khách sạn Melia)"
                value={element.customData?.venueStr ?? ""}
                onChange={(e) => updateCustomData({ venueStr: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <input
                type="text"
                placeholder="Lời cảm ơn chân trang (Hân hạnh được đón tiếp quý khách!)"
                value={element.customData?.footerNote ?? ""}
                onChange={(e) => updateCustomData({ footerNote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LONG PHỤNG ĐỎ ĐÔ: BÌA HERO (p-dragon-hero) ── */}
        {element.presetId === "p-dragon-hero" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#6E1719] uppercase tracking-wide block pb-1 border-b border-rose-200 flex items-center justify-between">
              <span>🐉 Bìa Long Phụng & Song Hỷ</span>
              <span className="text-[10px] font-normal text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full">Đỏ Đô</span>
            </span>

            {/* Họa tiết Rồng Phượng */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <span className="text-[11px] font-bold text-stone-700 block">Họa tiết Rồng Phượng Hoàng</span>
              <label className="flex items-center justify-between text-xs text-stone-700 cursor-pointer">
                <span>Hiển thị Đôi Phượng Hoàng Đỏ</span>
                <input
                  type="checkbox"
                  checked={element.customData?.showPhoenix !== false}
                  onChange={(e) => updateCustomData({ showPhoenix: e.target.checked })}
                  className="rounded text-rose-800 accent-[#6E1719]"
                />
              </label>

              <div>
                <span className="text-[10px] text-stone-500 block mb-1">Màu sắc Họa tiết Phượng</span>
                <div className="flex gap-2">
                  {[
                    { color: "#6E1719", label: "Đỏ Đô" },
                    { color: "#8B1E2D", label: "Đỏ Nhung" },
                    { color: "#B88E4C", label: "Hoàng Kim" },
                    { color: "#A11721", label: "Đỏ Tươi" },
                  ].map((item) => (
                    <button
                      key={item.color}
                      type="button"
                      onClick={() => updateCustomData({ phoenixColor: item.color })}
                      className={`size-6 rounded-full border-2 transition ${(element.customData?.phoenixColor || "#6E1719") === item.color
                          ? "border-stone-800 scale-110 shadow-sm"
                          : "border-transparent hover:scale-105"
                        }`}
                      style={{ backgroundColor: item.color }}
                      title={item.label}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Thông tin chữ hiển thị */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <span className="text-[11px] font-bold text-stone-700 block">Thông tin trên Bìa</span>
              <input
                type="text"
                placeholder="Tiêu đề trên cùng (THE WEDDING OF)"
                value={element.customData?.topTitle ?? ""}
                onChange={(e) => updateCustomData({ topTitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-rose-600 uppercase"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tên Chú Rể (QUỐC BẢO)"
                  value={element.customData?.groomShort ?? ""}
                  onChange={(e) => updateCustomData({ groomShort: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-rose-600 font-bold uppercase"
                />
                <input
                  type="text"
                  placeholder="Tên Cô Dâu (NGỌC MAI)"
                  value={element.customData?.brideShort ?? ""}
                  onChange={(e) => updateCustomData({ brideShort: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-rose-600 font-bold uppercase"
                />
              </div>

              <div>
                <span className="text-[10px] text-stone-500 block mb-0.5">Câu châm ngôn tình yêu</span>
                <textarea
                  rows={2}
                  placeholder="Hạnh phúc không nằm ở nơi ta đến, mà ở từng bước ta sánh vai bên nhau trên suốt chặng đường."
                  value={element.customData?.quoteText ?? ""}
                  onChange={(e) => updateCustomData({ quoteText: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-rose-600 italic"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="TRÂN TRỌNG KÍNH MỜI"
                  value={element.customData?.inviteHeader ?? ""}
                  onChange={(e) => updateCustomData({ inviteHeader: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-stone-200 focus:outline-rose-600"
                />
                <input
                  type="text"
                  placeholder="Bạn cùng người thương"
                  value={element.customData?.inviteGuest ?? ""}
                  onChange={(e) => updateCustomData({ inviteGuest: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-stone-200 focus:outline-rose-600 font-serif"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LONG PHỤNG ĐỎ ĐÔ: THÔNG TIN LỄ CƯỚI & 2 NHÀ (p-dragon-invitation) ── */}
        {element.presetId === "p-dragon-invitation" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#6E1719] uppercase tracking-wide block pb-1 border-b border-rose-200">
              🥂 Thông Tin Lễ Cưới & Hai Họ
            </span>

            {/* Kính mời */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-stone-700 block">Lời mời</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="TRÂN TRỌNG KÍNH MỜI"
                  value={element.customData?.inviteTitle ?? ""}
                  onChange={(e) => updateCustomData({ inviteTitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
                <input
                  type="text"
                  placeholder="Bạn cùng người thương"
                  value={element.customData?.guestText ?? ""}
                  onChange={(e) => updateCustomData({ guestText: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-serif"
                />
              </div>
            </div>

            {/* Nhà Trai */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-[#6E1719] block">🎩 Nhà Trai</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Bố chú rể"
                  value={element.customData?.groomFather ?? ""}
                  onChange={(e) => updateCustomData({ groomFather: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
                <input
                  type="text"
                  placeholder="Mẹ chú rể"
                  value={element.customData?.groomMother ?? ""}
                  onChange={(e) => updateCustomData({ groomMother: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
              </div>
              <input
                type="text"
                placeholder="Địa chỉ Nhà Trai (10 Lê Lợi - TP.Thái Bình)"
                value={element.customData?.groomAddress ?? ""}
                onChange={(e) => updateCustomData({ groomAddress: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
              />
            </div>

            {/* Nhà Gái */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-[#6E1719] block">💐 Nhà Gái</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Bố cô dâu"
                  value={element.customData?.brideFather ?? ""}
                  onChange={(e) => updateCustomData({ brideFather: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
                <input
                  type="text"
                  placeholder="Mẹ cô dâu"
                  value={element.customData?.brideMother ?? ""}
                  onChange={(e) => updateCustomData({ brideMother: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
              </div>
              <input
                type="text"
                placeholder="Địa chỉ Nhà Gái (Tam Xuân - Đà Nẵng)"
                value={element.customData?.brideAddress ?? ""}
                onChange={(e) => updateCustomData({ brideAddress: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LONG PHỤNG ĐỎ ĐÔ: LỄ THÀNH HÔN & LỊCH ÂM DƯƠNG (p-dragon-ceremony) ── */}
        {element.presetId === "p-dragon-ceremony" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#6E1719] uppercase tracking-wide block pb-1 border-b border-rose-200">
              💍 Lễ Thành Hôn & Lịch Ngày Cưới
            </span>

            {/* Tên cặp đôi */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-stone-700 block">Họ Tên Đôi Uyên Ương</span>
              <input
                type="text"
                placeholder="Họ tên Chú Rể (Trịnh Quốc Bảo)"
                value={element.customData?.groomFull ?? ""}
                onChange={(e) => updateCustomData({ groomFull: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-bold"
              />
              <input
                type="text"
                placeholder="Họ tên Cô Dâu (Nguyễn Ngọc Mai)"
                value={element.customData?.brideFull ?? ""}
                onChange={(e) => updateCustomData({ brideFull: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-bold"
              />
            </div>

            {/* Chi tiết buổi lễ */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-stone-700 block">Nghi Lễ & Giờ Giấc</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="LỄ THÀNH HÔN"
                  value={element.customData?.ceremonyType ?? ""}
                  onChange={(e) => updateCustomData({ ceremonyType: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-semibold uppercase"
                />
                <input
                  type="text"
                  placeholder="Vào Chủ Nhật - 14h00"
                  value={element.customData?.ceremonyTime ?? ""}
                  onChange={(e) => updateCustomData({ ceremonyTime: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
              </div>

              {/* Lịch ngày tháng: Tháng | Ngày | Năm */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <input
                  type="text"
                  placeholder="Tháng 11"
                  value={element.customData?.monthStr ?? ""}
                  onChange={(e) => updateCustomData({ monthStr: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-stone-200 text-center font-medium"
                />
                <input
                  type="text"
                  placeholder="29"
                  value={element.customData?.dayStr ?? ""}
                  onChange={(e) => updateCustomData({ dayStr: e.target.value })}
                  className="w-full px-2 py-1.5 text-sm rounded-lg border border-stone-200 text-center font-bold text-[#6E1719]"
                />
                <input
                  type="text"
                  placeholder="Năm 2026"
                  value={element.customData?.yearStr ?? ""}
                  onChange={(e) => updateCustomData({ yearStr: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-stone-200 text-center font-medium"
                />
              </div>

              <input
                type="text"
                placeholder="Tức Ngày 10 tháng 10 năm Bính Ngọ"
                value={element.customData?.lunarDateStr ?? ""}
                onChange={(e) => updateCustomData({ lunarDateStr: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 italic"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LONG PHỤNG ĐỎ ĐÔ: ALBUM ẢNH CƯỚI NGHỆ THUẬT (p-dragon-gallery) ── */}
        {element.presetId === "p-dragon-gallery" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#6E1719] uppercase tracking-wide block pb-1 border-b border-rose-200">
              📸 Album Ảnh Cưới Nghệ Thuật (6 Ảnh)
            </span>

            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tiêu đề nét cọ (Album)"
                  value={element.customData?.albumTitleScript ?? ""}
                  onChange={(e) => updateCustomData({ albumTitleScript: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
                <input
                  type="text"
                  placeholder="Tiêu đề phụ (Ảnh cưới)"
                  value={element.customData?.albumSubtitle ?? ""}
                  onChange={(e) => updateCustomData({ albumSubtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 uppercase font-semibold"
                />
              </div>

              <div className="space-y-2 pt-1">
                <PresetImageUploader
                  label="1. Ảnh lớn chính giữa (Trung tâm)"
                  currentUrl={element.customData?.photo1 || "/images/demo/templates/t09-dragon/gallery-1.jpg"}
                  onImageChange={(url) => updateCustomData({ photo1: url })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <PresetImageUploader
                    label="2. Ảnh nhỏ trái trên"
                    currentUrl={element.customData?.photo2 || "/images/demo/templates/t09-dragon/gallery-2.jpg"}
                    onImageChange={(url) => updateCustomData({ photo2: url })}
                  />
                  <PresetImageUploader
                    label="3. Ảnh nhỏ trái dưới"
                    currentUrl={element.customData?.photo3 || "/images/demo/templates/t09-dragon/gallery-3.jpg"}
                    onImageChange={(url) => updateCustomData({ photo3: url })}
                  />
                </div>
                <PresetImageUploader
                  label="4. Ảnh nhỏ góc phải"
                  currentUrl={element.customData?.photo4 || "/images/demo/templates/t09-dragon/gallery-4.jpg"}
                  onImageChange={(url) => updateCustomData({ photo4: url })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <PresetImageUploader
                    label="5. Ảnh ngang dưới (trái)"
                    currentUrl={element.customData?.photo5 || "/images/demo/templates/t09-dragon/gallery-5.jpg"}
                    onImageChange={(url) => updateCustomData({ photo5: url })}
                  />
                  <PresetImageUploader
                    label="6. Ảnh ngang dưới (phải)"
                    currentUrl={element.customData?.photo6 || "/images/demo/templates/t09-dragon/gallery-6.jpg"}
                    onImageChange={(url) => updateCustomData({ photo6: url })}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LONG PHỤNG ĐỎ ĐÔ: GỬI QUÀ MỪNG (p-dragon-gift) ── */}
        {element.presetId === "p-dragon-gift" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#6E1719] uppercase tracking-wide block pb-1 border-b border-rose-200">
              🎁 Hộp Mừng Cưới & Sổ Đỏ Kết Hôn 结婚证
            </span>
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <input
                type="text"
                placeholder="Tiêu đề (Gửi quà mừng)"
                value={element.customData?.titleScript ?? ""}
                onChange={(e) => updateCustomData({ titleScript: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
              />
              <p className="text-[10px] text-stone-500 leading-relaxed">
                Biểu tượng 2 cuốn sổ kết hôn đỏ chữ vàng 结婚证 sẽ tự động hiển thị mở mã QR chuyển khoản VietQR khi khách chạm vào. Bạn có thể cài đặt số tài khoản trong mục Cài Đặt Chung.
              </p>
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LONG PHỤNG ĐỎ ĐÔ: XÁC NHẬN THAM DỰ RSVP (p-dragon-rsvp) ── */}
        {element.presetId === "p-dragon-rsvp" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#6E1719] uppercase tracking-wide block pb-1 border-b border-rose-200">
              ✉️ Xác Nhận Tham Dự (RSVP)
            </span>
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <input
                type="text"
                placeholder="Tiêu đề viết tay (Xác nhận tham dự)"
                value={element.customData?.rsvpTitleScript ?? ""}
                onChange={(e) => updateCustomData({ rsvpTitleScript: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
              />
              <textarea
                rows={2}
                placeholder="Lời nhắn gửi khách mời"
                value={element.customData?.rsvpMessage ?? ""}
                onChange={(e) => updateCustomData({ rsvpMessage: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
              />
              <input
                type="text"
                placeholder="Chữ trên nút (Gửi xác nhận)"
                value={element.customData?.buttonLabel ?? ""}
                onChange={(e) => updateCustomData({ buttonLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-bold"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LONG PHỤNG ĐỎ ĐÔ: CHÂN TRANG ĐỎ ĐÔ (p-dragon-farewell) ── */}
        {element.presetId === "p-dragon-farewell" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#6E1719] uppercase tracking-wide block pb-1 border-b border-rose-200">
              🏮 Lời Cảm Ơn Chân Trang
            </span>
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <textarea
                rows={2}
                placeholder="Sự hiện diện của quý khách là niềm vinh hạnh của gia đình chúng tôi!"
                value={element.customData?.thankText ?? ""}
                onChange={(e) => updateCustomData({ thankText: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-serif"
              />
              <div className="flex items-center justify-between text-xs text-stone-700">
                <span>Màu nền chân trang</span>
                <input
                  type="color"
                  value={element.customData?.bgColor || "#6E1719"}
                  onChange={(e) => updateCustomData({ bgColor: e.target.value })}
                  className="size-7 rounded cursor-pointer border border-stone-200"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO TÌNH YÊU HÀ NỘI (ARCH EDITORIAL): BÌA CHÍNH (p-arch-hero) ── */}
        {element.presetId === "p-arch-hero" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#7A121D] uppercase tracking-wide block pb-1 border-b border-rose-200">
              💌 Bìa Chính - Tình Yêu Hà Nội
            </span>
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <PresetImageUploader
                label="Ảnh Cưới Trung Tâm"
                currentUrl={element.customData?.coverUrl || element.imageUrl || "/images/demo/templates/t10-arch/cover.jpg"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), coverUrl: url },
                  });
                }}
              />
              <input
                type="text"
                placeholder="Tiêu đề góc trái (OUR WEDDING | Thiệp Cưới...)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 uppercase font-semibold"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Góc phải (From Hanoi with love 💖)"
                  value={element.customData?.subtitle ?? ""}
                  onChange={(e) => updateCustomData({ subtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
                <input
                  type="text"
                  placeholder="Ngày giờ (20.12.2026, 12:00)"
                  value={element.customData?.dateStr ?? ""}
                  onChange={(e) => updateCustomData({ dateStr: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tên Cô dâu (Minh Anh)"
                  value={element.customData?.brideShort ?? ""}
                  onChange={(e) => updateCustomData({ brideShort: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
                <input
                  type="text"
                  placeholder="Tên Chú rể (Hoàng Nam)"
                  value={element.customData?.groomShort ?? ""}
                  onChange={(e) => updateCustomData({ groomShort: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
              </div>
              <input
                type="text"
                placeholder="Dòng chữ thiệp (WEDDING INVITATION)"
                value={element.customData?.inviteLabel ?? ""}
                onChange={(e) => updateCustomData({ inviteLabel: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-serif italic"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO TÌNH YÊU HÀ NỘI: GIA ĐÌNH & CẶP ĐÔI (p-arch-invitation) ── */}
        {element.presetId === "p-arch-invitation" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#7A121D] uppercase tracking-wide block pb-1 border-b border-rose-200">
              🏛️ Thiệp Gia Đình & 2 Ảnh Vòm Gọi Điện
            </span>

            {/* Nhà Trai */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-[#7A121D] block">🎩 Nhà Trai</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Bố chú rể"
                  value={element.customData?.groomParents?.father ?? ""}
                  onChange={(e) => updateCustomData({ groomParents: { ...(element.customData?.groomParents || {}), father: e.target.value } })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
                <input
                  type="text"
                  placeholder="Mẹ chú rể"
                  value={element.customData?.groomParents?.mother ?? ""}
                  onChange={(e) => updateCustomData({ groomParents: { ...(element.customData?.groomParents || {}), mother: e.target.value } })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
              </div>
              <input
                type="text"
                placeholder="Địa chỉ Nhà Trai (Bãi Cháy - Quảng Ninh)"
                value={element.customData?.groomParents?.address ?? ""}
                onChange={(e) => updateCustomData({ groomParents: { ...(element.customData?.groomParents || {}), address: e.target.value } })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tên chú rể (Hoàng Nam)"
                  value={element.customData?.groomName ?? ""}
                  onChange={(e) => updateCustomData({ groomName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-bold"
                />
                <input
                  type="text"
                  placeholder="Số điện thoại gọi chú rể"
                  value={element.customData?.groomPhone ?? ""}
                  onChange={(e) => updateCustomData({ groomPhone: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-mono"
                />
              </div>
              <PresetImageUploader
                label="Ảnh Vòm Chú Rể"
                currentUrl={element.customData?.groomUrl || "/images/demo/templates/t10-arch/groom.jpg"}
                onImageChange={(url) => updateCustomData({ groomUrl: url })}
              />
            </div>

            {/* Nhà Gái */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-[#7A121D] block">💐 Nhà Gái</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Bố cô dâu"
                  value={element.customData?.brideParents?.father ?? ""}
                  onChange={(e) => updateCustomData({ brideParents: { ...(element.customData?.brideParents || {}), father: e.target.value } })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
                <input
                  type="text"
                  placeholder="Mẹ cô dâu"
                  value={element.customData?.brideParents?.mother ?? ""}
                  onChange={(e) => updateCustomData({ brideParents: { ...(element.customData?.brideParents || {}), mother: e.target.value } })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
                />
              </div>
              <input
                type="text"
                placeholder="Địa chỉ Nhà Gái (Hoàng Mai - Hà Nội)"
                value={element.customData?.brideParents?.address ?? ""}
                onChange={(e) => updateCustomData({ brideParents: { ...(element.customData?.brideParents || {}), address: e.target.value } })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tên cô dâu (Minh Anh)"
                  value={element.customData?.brideName ?? ""}
                  onChange={(e) => updateCustomData({ brideName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-bold"
                />
                <input
                  type="text"
                  placeholder="Số điện thoại gọi cô dâu"
                  value={element.customData?.bridePhone ?? ""}
                  onChange={(e) => updateCustomData({ bridePhone: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-mono"
                />
              </div>
              <PresetImageUploader
                label="Ảnh Vòm Cô Dâu"
                currentUrl={element.customData?.brideUrl || "/images/demo/templates/t10-arch/bride.jpg"}
                onImageChange={(url) => updateCustomData({ brideUrl: url })}
              />
            </div>

            {/* Lời ngỏ xác suất */}
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-1.5">
              <span className="text-[11px] font-bold text-stone-700 block">Lời Ngỏ Chân Thiệp</span>
              <textarea
                rows={3}
                placeholder="Với xác suất gặp nhau chỉ 0.00487..."
                value={element.customData?.quote ?? ""}
                onChange={(e) => updateCustomData({ quote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-serif"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO TÌNH YÊU HÀ NỘI: BÀI THƠ & ẢNH SO LEO (p-arch-story) ── */}
        {element.presetId === "p-arch-story" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#7A121D] uppercase tracking-wide block pb-1 border-b border-rose-200">
              📖 Bài Thơ & Cặp Ảnh So Leo
            </span>
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <input
                type="text"
                placeholder="Thẻ chữ đỏ (Trọn vẹn)"
                value={element.customData?.badge ?? ""}
                onChange={(e) => updateCustomData({ badge: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-bold"
              />
              <textarea
                rows={4}
                placeholder="Bài thơ 4 câu"
                value={element.customData?.poem ?? ""}
                onChange={(e) => updateCustomData({ poem: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-serif"
              />
              <div className="grid grid-cols-2 gap-2 pt-1">
                <PresetImageUploader
                  label="1. Ảnh so leo (Trái)"
                  currentUrl={element.customData?.photo1 || "/images/demo/templates/t10-arch/gallery-1.jpg"}
                  onImageChange={(url) => updateCustomData({ photo1: url })}
                />
                <PresetImageUploader
                  label="2. Ảnh so leo (Phải)"
                  currentUrl={element.customData?.photo2 || "/images/demo/templates/t10-arch/gallery-2.jpg"}
                  onImageChange={(url) => updateCustomData({ photo2: url })}
                />
              </div>
              <input
                type="text"
                placeholder="Câu tiếng Anh (At this moment...)"
                value={element.customData?.quoteEn ?? ""}
                onChange={(e) => updateCustomData({ quoteEn: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 italic"
              />
              <input
                type="text"
                placeholder="Câu tiếng Việt (Ngay giây phút này...)"
                value={element.customData?.quoteVi ?? ""}
                onChange={(e) => updateCustomData({ quoteVi: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 italic"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO TÌNH YÊU HÀ NỘI: ĐẾM NGƯỢC & ẢNH VÒM LỚN (p-arch-countdown) ── */}
        {element.presetId === "p-arch-countdown" && (
          <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200/80 space-y-3">
            <span className="text-xs font-bold text-[#7A121D] uppercase tracking-wide block pb-1 border-b border-rose-200">
              ⏳ Đếm Ngược & Ảnh Vòm Lớn
            </span>
            <div className="p-2.5 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2">
              <input
                type="text"
                placeholder="Trích dẫn đầu (Ngay giây phút này...)"
                value={element.customData?.topQuote ?? ""}
                onChange={(e) => updateCustomData({ topQuote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 italic"
              />
              <PresetImageUploader
                label="Ảnh Vòm Lớn Nổi Bật"
                currentUrl={element.customData?.photo || "/images/demo/templates/t10-arch/gallery-3.jpg"}
                onImageChange={(url) => updateCustomData({ photo: url })}
              />
              <div>
                <label className="text-[10px] text-stone-500 block mb-0.5">Ngày giờ đếm ngược (ISO hoặc YYYY-MM-DDTHH:mm)</label>
                <input
                  type="text"
                  placeholder="2026-12-20T12:00:00Z"
                  value={element.customData?.targetDate ?? ""}
                  onChange={(e) => updateCustomData({ targetDate: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-mono"
                />
              </div>
              <input
                type="text"
                placeholder="Thẻ chữ đỏ (Sau tất cả)"
                value={element.customData?.badge ?? ""}
                onChange={(e) => updateCustomData({ badge: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-bold"
              />
              <textarea
                rows={2}
                placeholder="Lời nhắn kết thúc"
                value={element.customData?.bottomQuote ?? ""}
                onChange={(e) => updateCustomData({ bottomQuote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 font-serif"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO CHÂN DUNG ĐÔI (p-groom-bride-duo) ── */}
        {element.presetId === "p-groom-bride-duo" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              👥 Chân dung Chú Rể & Cô Dâu
            </span>

            {/* Chú rể */}
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-[11px] font-bold text-stone-700 block">🤵 Chú Rể</span>
              <PresetImageUploader
                label="Ảnh Chú Rể"
                currentUrl={element.customData?.groomPhoto || element.imageUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80"}
                onImageChange={(url) => updateCustomData({ groomPhoto: url })}
                isCircular
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Nhãn (GROOM)"
                  value={element.customData?.groomLabel ?? "GROOM"}
                  onChange={(e) => updateCustomData({ groomLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono text-[11px]"
                />
                <input
                  type="text"
                  placeholder="Tên Chú Rể"
                  value={element.customData?.groomName ?? ""}
                  onChange={(e) => updateCustomData({ groomName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
                />
              </div>
            </div>

            {/* Cô dâu */}
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200 shadow-2xs">
              <span className="text-[11px] font-bold text-pink-700 block">👰 Cô Dâu</span>
              <PresetImageUploader
                label="Ảnh Cô Dâu"
                currentUrl={element.customData?.bridePhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80"}
                onImageChange={(url) => updateCustomData({ bridePhoto: url })}
                isCircular
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Nhãn (BRIDE)"
                  value={element.customData?.brideLabel ?? "BRIDE"}
                  onChange={(e) => updateCustomData({ brideLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono text-[11px]"
                />
                <input
                  type="text"
                  placeholder="Tên Cô Dâu"
                  value={element.customData?.brideName ?? ""}
                  onChange={(e) => updateCustomData({ brideName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO THƯ MỜI WEDDING TYPOGRAPHY (p-wedding-typography) ── */}
        {element.presetId === "p-wedding-typography" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              ✍️ Thư Mời Typography
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Nhãn tiêu đề (WEDDING)"
                value={element.customData?.tag ?? ""}
                onChange={(e) => updateCustomData({ tag: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tên Chú Rể"
                  value={element.customData?.groomName ?? ""}
                  onChange={(e) => updateCustomData({ groomName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
                <input
                  type="text"
                  placeholder="Tên Cô Dâu"
                  value={element.customData?.brideName ?? ""}
                  onChange={(e) => updateCustomData({ brideName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
              </div>
              <input
                type="text"
                placeholder="Tiêu đề chính (THƯ MỜI TIỆC CƯỚI)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Phụ đề (HÔN LỄ TRANG TRỌNG)"
                  value={element.customData?.subtitle ?? ""}
                  onChange={(e) => updateCustomData({ subtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
                <input
                  type="text"
                  placeholder="Năm (VD: 2026)"
                  value={element.customData?.yearStr ?? ""}
                  onChange={(e) => updateCustomData({ yearStr: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO THIỆP SONG HỶ ĐỎ (p-song-hy-red) ── */}
        {element.presetId === "p-song-hy-red" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              囍 Thiệp Song Hỷ Đỏ Á Đông
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Thẻ đầu (LỄ THÀNH HÔN)"
                value={element.customData?.tag ?? ""}
                onChange={(e) => updateCustomData({ tag: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tên Chú Rể"
                  value={element.customData?.groomName ?? ""}
                  onChange={(e) => updateCustomData({ groomName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
                <input
                  type="text"
                  placeholder="Tên Cô Dâu"
                  value={element.customData?.brideName ?? ""}
                  onChange={(e) => updateCustomData({ brideName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
              </div>
              <input
                type="text"
                placeholder="Câu đề chúc (TRĂM NĂM TÌNH VIÊN MÃN)"
                value={element.customData?.subtitle ?? ""}
                onChange={(e) => updateCustomData({ subtitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif font-bold"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Câu đối trái (DUYÊN NỢ BA SINH)"
                  value={element.customData?.leftFooter ?? ""}
                  onChange={(e) => updateCustomData({ leftFooter: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif text-[11px]"
                />
                <input
                  type="text"
                  placeholder="Câu đối phải (HẠNH PHÚC TRỌN ĐỜI)"
                  value={element.customData?.rightFooter ?? ""}
                  onChange={(e) => updateCustomData({ rightFooter: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif text-[11px]"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO HÔN PHỐI HAI HỌ (p-parents-info / p4) ── */}
        {(element.presetId === "p-parents-info" || element.presetId === "p4") && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              👨‍👩‍👧‍👦 Hôn Phối Hai Họ
            </span>
            <div className="space-y-2.5 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Tiêu đề khối (Hôn Phối Hai Họ)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              {/* Nhà Trai */}
              <div className="p-2 bg-stone-50 rounded-lg border border-stone-200/70 space-y-1.5">
                <span className="text-[11px] font-bold text-stone-700 block">NHÀ TRAI</span>
                <input
                  type="text"
                  placeholder="Thân phụ (Ông: Nguyễn Văn A)"
                  value={element.customData?.gFather ?? ""}
                  onChange={(e) => updateCustomData({ gFather: e.target.value })}
                  className="w-full px-2 py-1 text-xs rounded border border-stone-200 bg-white focus:outline-blue-500"
                />
                <input
                  type="text"
                  placeholder="Thân mẫu (Bà: Trần Thị B)"
                  value={element.customData?.gMother ?? ""}
                  onChange={(e) => updateCustomData({ gMother: e.target.value })}
                  className="w-full px-2 py-1 text-xs rounded border border-stone-200 bg-white focus:outline-blue-500"
                />
              </div>
              {/* Nhà Gái */}
              <div className="p-2 bg-stone-50 rounded-lg border border-stone-200/70 space-y-1.5">
                <span className="text-[11px] font-bold text-stone-700 block">NHÀ GÁI</span>
                <input
                  type="text"
                  placeholder="Thân phụ (Ông: Lê Văn C)"
                  value={element.customData?.bFather ?? ""}
                  onChange={(e) => updateCustomData({ bFather: e.target.value })}
                  className="w-full px-2 py-1 text-xs rounded border border-stone-200 bg-white focus:outline-blue-500"
                />
                <input
                  type="text"
                  placeholder="Thân mẫu (Bà: Phạm Thị D)"
                  value={element.customData?.bMother ?? ""}
                  onChange={(e) => updateCustomData({ bMother: e.target.value })}
                  className="w-full px-2 py-1 text-xs rounded border border-stone-200 bg-white focus:outline-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO ĐỊA ĐIỂM & BẢN ĐỒ (p-venue-map) ── */}
        {element.presetId === "p-venue-map" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              📍 Địa Điểm Tiệc Cưới & Bản Đồ
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Thẻ (ĐỊA ĐIỂM TỔ CHỨC)"
                value={element.customData?.tag ?? ""}
                onChange={(e) => updateCustomData({ tag: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <input
                type="text"
                placeholder="Tên địa điểm (White Palace Convention Center)"
                value={element.customData?.venueName ?? ""}
                onChange={(e) => updateCustomData({ venueName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <input
                type="text"
                placeholder="Sảnh tiệc (Sảnh Grand Hall • Tầng 2)"
                value={element.customData?.hallName ?? ""}
                onChange={(e) => updateCustomData({ hallName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <textarea
                rows={2}
                placeholder="Địa chỉ chi tiết"
                value={element.customData?.address ?? ""}
                onChange={(e) => updateCustomData({ address: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <PresetImageUploader
                label="Mã QR Chỉ Đường Google Maps"
                currentUrl={element.customData?.qrUrl || "https://api.vietqr.io/image/970422-0988888888-compact2.jpg?amount=0&addInfo=ChiDuong"}
                onImageChange={(url) => updateCustomData({ qrUrl: url })}
              />
              <input
                type="text"
                placeholder="Ghi chú dưới QR (QUÉT MỞ MAPS)"
                value={element.customData?.qrNote ?? ""}
                onChange={(e) => updateCustomData({ qrNote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO THỰC ĐƠN TIỆC CƯỚI (p-wedding-menu) ── */}
        {element.presetId === "p-wedding-menu" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🍽️ Thực Đơn Bàn Tiệc
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Tiêu đề (THỰC ĐƠN TIỆC CƯỚI)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <input
                type="text"
                placeholder="Tiêu đề phụ (WEDDING BANQUET MENU)"
                value={element.customData?.subtitle ?? ""}
                onChange={(e) => updateCustomData({ subtitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono text-[11px]"
              />
              <div className="space-y-1.5 pt-1">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <input
                    key={i}
                    type="text"
                    placeholder={`Món ${i}...`}
                    value={element.customData?.[`dish${i}`] ?? ""}
                    onChange={(e) => updateCustomData({ [`dish${i}`]: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                  />
                ))}
              </div>
              <input
                type="text"
                placeholder="Lời chúc cuối (Chúc quý khách ngon miệng!)"
                value={element.customData?.footerNote ?? ""}
                onChange={(e) => updateCustomData({ footerNote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LỊCH KHOANH TRÒN (p-calendar-countdown) ── */}
        {element.presetId === "p-calendar-countdown" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              📅 Lịch Ngày Cưới
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Dòng chữ chào mừng"
                value={element.customData?.header ?? ""}
                onChange={(e) => updateCustomData({ header: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif"
              />
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="text-[10px] text-stone-500 block mb-0.5">Ngày khoanh</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={element.customData?.selectedDay ?? 12}
                    onChange={(e) => updateCustomData({ selectedDay: Number(e.target.value) || 1 })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-500 block mb-0.5">Tháng</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={element.customData?.month ?? 12}
                    onChange={(e) => updateCustomData({ month: Number(e.target.value) || 1 })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-500 block mb-0.5">Năm</label>
                  <input
                    type="number"
                    value={element.customData?.year ?? 2026}
                    onChange={(e) => updateCustomData({ year: Number(e.target.value) || 2026 })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono font-bold"
                  />
                </div>
              </div>
              <input
                type="text"
                placeholder="Lời nhắn dưới lịch"
                value={element.customData?.note ?? ""}
                onChange={(e) => updateCustomData({ note: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO ĐẾM NGƯỢC (p-wedding-countdown) ── */}
        {element.presetId === "p-wedding-countdown" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              ⏳ Đếm Ngược Ngày Cưới
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Tiêu đề (CÙNG ĐẾM NGƯỢC THỜI GIAN)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <input
                type="text"
                placeholder="Lời dẫn"
                value={element.customData?.subtitle ?? ""}
                onChange={(e) => updateCustomData({ subtitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <div className="grid grid-cols-4 gap-1">
                <div>
                  <label className="text-[9px] text-stone-400 block">Ngày</label>
                  <input
                    type="text"
                    value={element.customData?.days ?? "28"}
                    onChange={(e) => updateCustomData({ days: e.target.value })}
                    className="w-full px-2 py-1 text-xs text-center rounded border border-stone-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-stone-400 block">Giờ</label>
                  <input
                    type="text"
                    value={element.customData?.hours ?? "14"}
                    onChange={(e) => updateCustomData({ hours: e.target.value })}
                    className="w-full px-2 py-1 text-xs text-center rounded border border-stone-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-stone-400 block">Phút</label>
                  <input
                    type="text"
                    value={element.customData?.mins ?? "35"}
                    onChange={(e) => updateCustomData({ mins: e.target.value })}
                    className="w-full px-2 py-1 text-xs text-center rounded border border-stone-200 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-stone-400 block">Giây</label>
                  <input
                    type="text"
                    value={element.customData?.secs ?? "59"}
                    onChange={(e) => updateCustomData({ secs: e.target.value })}
                    className="w-full px-2 py-1 text-xs text-center rounded border border-stone-200 font-mono font-bold text-rose-600"
                  />
                </div>
              </div>
              <input
                type="text"
                placeholder="Lời nhắn kết"
                value={element.customData?.footerNote ?? ""}
                onChange={(e) => updateCustomData({ footerNote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LỊCH TRÌNH TIỆC (p-timeline-flow / p3) ── */}
        {(element.presetId === "p-timeline-flow" || element.presetId === "p3") && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🕒 Lịch Trình Hôn Lễ
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tiêu đề"
                  value={element.customData?.title ?? ""}
                  onChange={(e) => updateCustomData({ title: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
                />
                <input
                  type="text"
                  placeholder="Phụ đề"
                  value={element.customData?.subtitle ?? ""}
                  onChange={(e) => updateCustomData({ subtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono text-[11px]"
                />
              </div>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    placeholder="Giờ"
                    value={element.customData?.[`item${i}Time`] ?? (i === 1 ? "17:30" : i === 2 ? "18:00" : i === 3 ? "18:30" : "19:30")}
                    onChange={(e) => updateCustomData({ [`item${i}Time`]: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded border border-stone-200 focus:outline-blue-500 font-mono font-bold text-amber-800"
                  />
                  <input
                    type="text"
                    placeholder={`Hoạt động ${i}`}
                    value={element.customData?.[`item${i}Label`] ?? (i === 1 ? "Đón Khách" : i === 2 ? "Làm Lễ" : i === 3 ? "Khai Tiệc" : "Chụp Hình")}
                    onChange={(e) => updateCustomData({ [`item${i}Label`]: e.target.value })}
                    className="col-span-2 w-full px-2 py-1 text-xs rounded border border-stone-200 focus:outline-blue-500"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO DRESS CODE (p-dress-code) ── */}
        {element.presetId === "p-dress-code" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              👗 Quy Định Trang Phục (Dress Code)
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Tiêu đề"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <textarea
                rows={2}
                placeholder="Lời dẫn hướng dẫn trang phục"
                value={element.customData?.desc ?? ""}
                onChange={(e) => updateCustomData({ desc: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold text-stone-500 block">5 Tông màu trang phục:</span>
                {[
                  { id: "c1", defName: "Trắng", defColor: "#FFFFFF" },
                  { id: "c2", defName: "Kem Be", defColor: "#F5E6D3" },
                  { id: "c3", defName: "Pastel", defColor: "#FCE7F3" },
                  { id: "c4", defName: "Xanh Mint", defColor: "#D1FAE5" },
                  { id: "c5", defName: "Nâu ấm", defColor: "#5C3D2E" },
                ].map((item) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <input
                      type="color"
                      value={element.customData?.[`${item.id}Color`] ?? item.defColor}
                      onChange={(e) => updateCustomData({ [`${item.id}Color`]: e.target.value })}
                      className="size-7 rounded-lg border border-stone-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      placeholder="Tên màu"
                      value={element.customData?.[`${item.id}Name`] ?? item.defName}
                      onChange={(e) => updateCustomData({ [`${item.id}Name`]: e.target.value })}
                      className="flex-1 px-2 py-1 text-xs rounded border border-stone-200 focus:outline-blue-500"
                    />
                  </div>
                ))}
              </div>
              <input
                type="text"
                placeholder="Lời cảm ơn chân trang"
                value={element.customData?.footerNote ?? ""}
                onChange={(e) => updateCustomData({ footerNote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO POLAROID WASHI (p-polaroid-washi) ── */}
        {element.presetId === "p-polaroid-washi" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              📸 Ảnh Polaroid Kỷ Niệm
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <PresetImageUploader
                label="Ảnh Polaroid"
                currentUrl={element.customData?.photoUrl || element.imageUrl || "https://images.unsplash.com/photo-1519741497674-611481863552?w=500&auto=format&fit=crop&q=80"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), photoUrl: url },
                  });
                }}
              />
              <input
                type="text"
                placeholder="Tiêu đề ảnh (Khoảnh Khắc Hạnh Phúc)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif font-bold"
              />
              <input
                type="text"
                placeholder="Phụ đề (Sweet Memories)"
                value={element.customData?.subtitle ?? ""}
                onChange={(e) => updateCustomData({ subtitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO POLAROIDS 3 TẤM (p2) ── */}
        {element.presetId === "p2" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🎞️ Bộ 3 Tấm Ảnh Polaroid
            </span>
            <div className="space-y-2.5">
              {[
                { id: "1", defCaption: "Tình Đầu", defUrl: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=300&auto=format&fit=crop&q=80" },
                { id: "2", defCaption: "Hẹn Ước", defUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?w=300&auto=format&fit=crop&q=80" },
                { id: "3", defCaption: "Trọn Đời", defUrl: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=300&auto=format&fit=crop&q=80" },
              ].map((p) => (
                <div key={p.id} className="p-2.5 bg-white rounded-xl border border-stone-200 space-y-1.5">
                  <PresetImageUploader
                    label={`Ảnh ${p.id}`}
                    currentUrl={element.customData?.[`photo${p.id}`] || p.defUrl}
                    onImageChange={(url) => updateCustomData({ [`photo${p.id}`]: url })}
                  />
                  <input
                    type="text"
                    placeholder={`Chú thích ảnh ${p.id}`}
                    value={element.customData?.[`caption${p.id}`] ?? p.defCaption}
                    onChange={(e) => updateCustomData({ [`caption${p.id}`]: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded border border-stone-200 focus:outline-blue-500 font-serif"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO CỔNG VÒM HOÀNG GIA (p-arch-portrait / p1-arch) ── */}
        {(element.presetId === "p-arch-portrait" || element.presetId === "p1-arch") && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🏛️ Cổng Vòm Chân Dung Hoàng Gia
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <PresetImageUploader
                label="Ảnh Cưới Khung Vòm"
                currentUrl={element.customData?.photoUrl || element.imageUrl || element.content || "/images/demo/couple-cover.png"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), photoUrl: url },
                  });
                }}
              />
              <input
                type="text"
                placeholder="Dòng chữ trên ảnh (HOÀNG GIA Á ĐÔNG)"
                value={element.customData?.caption ?? ""}
                onChange={(e) => updateCustomData({ caption: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO KHUNG VÒM HOA LAN (p-orchid-arch) ── */}
        {element.presetId === "p-orchid-arch" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🌸 Khung Vòm Hoa Lan Hoàng Gia
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <PresetImageUploader
                label="Ảnh cưới bên trong vòm lan"
                currentUrl={element.imageUrl || element.customData?.photoUrl || "/images/presets/arch-orchid-sample.jpg"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), photoUrl: url },
                  });
                }}
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO PHONG BÌ HỒNG (p-envelope-pink / p-envelope-sweet / p1) ── */}
        {(element.presetId === "p-envelope-pink" || element.presetId === "p-envelope-sweet" || element.presetId === "p1") && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              💌 Phong Bì Hồng Mở Có Thiệp
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <PresetImageUploader
                label="Ảnh Cưới Trong Thiệp"
                currentUrl={element.customData?.photoUrl || element.imageUrl || "/images/demo/templates/t03-sweet-pink/cover.jpg"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), photoUrl: url },
                  });
                }}
              />
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <div>
                  <label className="text-[10px] font-bold text-stone-600 block mb-0.5">Vị trí lấy nét</label>
                  <select
                    value={element.customData?.objectPosition || "center top"}
                    onChange={(e) => updateCustomData({ objectPosition: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded-lg border border-stone-200 bg-stone-50 focus:outline-blue-500"
                  >
                    <option value="center top">Gương mặt / Phía trên (Khuyên dùng)</option>
                    <option value="center 20%">Gần trên (20%)</option>
                    <option value="center center">Chính giữa</option>
                    <option value="center bottom">Phía dưới</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-stone-600 block mb-0.5">Chế độ ảnh</label>
                  <select
                    value={element.customData?.objectFit || "cover"}
                    onChange={(e) => updateCustomData({ objectFit: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded-lg border border-stone-200 bg-stone-50 focus:outline-blue-500"
                  >
                    <option value="cover">Lấp đầy khung (Cover)</option>
                    <option value="contain">Trọn vẹn ảnh (Contain)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  placeholder="Tên Chú Rể"
                  value={element.customData?.groomName ?? ""}
                  onChange={(e) => updateCustomData({ groomName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
                <input
                  type="text"
                  placeholder="Tên Cô Dâu"
                  value={element.customData?.brideName ?? ""}
                  onChange={(e) => updateCustomData({ brideName: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
                />
              </div>
              <input
                type="text"
                placeholder="Tiêu đề (THIỆP MỜI CƯỚI)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <input
                type="text"
                placeholder="Tiêu đề phụ (WEDDING INVITATION)"
                value={element.customData?.subtitle ?? ""}
                onChange={(e) => updateCustomData({ subtitle: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono text-[11px]"
              />
              <input
                type="text"
                placeholder="Dòng chạm mở (Chạm để mở thiệp)"
                value={element.customData?.note ?? ""}
                onChange={(e) => updateCustomData({ note: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO PHONG BÌ XANH (p-envelope-green) ── */}
        {element.presetId === "p-envelope-green" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🌿 Phong Bì Xanh Sáp
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <PresetImageUploader
                label="Ảnh Cưới Trong Phong Bì"
                currentUrl={element.customData?.photoUrl || element.imageUrl || "https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&auto=format&fit=crop&q=80"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), photoUrl: url },
                  });
                }}
              />
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <div>
                  <label className="text-[10px] font-bold text-stone-600 block mb-0.5">Vị trí lấy nét</label>
                  <select
                    value={element.customData?.objectPosition || "center top"}
                    onChange={(e) => updateCustomData({ objectPosition: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded-lg border border-stone-200 bg-stone-50 focus:outline-blue-500"
                  >
                    <option value="center top">Gương mặt / Phía trên (Khuyên dùng)</option>
                    <option value="center 20%">Gần trên (20%)</option>
                    <option value="center center">Chính giữa</option>
                    <option value="center bottom">Phía dưới</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-stone-600 block mb-0.5">Chế độ ảnh</label>
                  <select
                    value={element.customData?.objectFit || "cover"}
                    onChange={(e) => updateCustomData({ objectFit: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded-lg border border-stone-200 bg-stone-50 focus:outline-blue-500"
                  >
                    <option value="cover">Lấp đầy khung (Cover)</option>
                    <option value="contain">Trọn vẹn ảnh (Contain)</option>
                  </select>
                </div>
              </div>
              <input
                type="text"
                placeholder="Tiêu đề (We got married)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif italic"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO NHẪN CƯỚI & LỜI HẸN ƯỚC (p-rings-vow) ── */}
        {element.presetId === "p-rings-vow" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              💍 Cặp Nhẫn Cưới & Lời Thề Nguyện
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Tiêu đề (Lời Thề Nguyện Trăm Năm)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <textarea
                rows={3}
                placeholder="Lời thề ước trăm năm"
                value={element.customData?.vowText ?? ""}
                onChange={(e) => updateCustomData({ vowText: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif italic"
              />
              <input
                type="text"
                placeholder="Dòng kết (FOREVER & ALWAYS)"
                value={element.customData?.footerNote ?? ""}
                onChange={(e) => updateCustomData({ footerNote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono text-[11px]"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO THƯ CẢM ƠN (p-thank-you-note / p-thank-you-chibi) ── */}
        {(element.presetId === "p-thank-you-note" || element.presetId === "p-thank-you-chibi") && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              💌 Thư Cảm Ơn Quan Khách
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <input
                type="text"
                placeholder="Tiêu đề (THANK YOU FOR COMING)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <textarea
                rows={3}
                placeholder="Lời cảm ơn chân thành"
                value={element.customData?.message ?? ""}
                onChange={(e) => updateCustomData({ message: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
              <input
                type="text"
                placeholder="Ký tên (With Love • Dâu & Rể)"
                value={element.customData?.sign ?? ""}
                onChange={(e) => updateCustomData({ sign: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif italic"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO HỘP MỪNG CƯỚI & QR (p-banking-qr) ── */}
        {element.presetId === "p-banking-qr" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              🎁 Hộp Mừng Cưới & Mã QR
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <PresetImageUploader
                label="Mã QR Mừng Cưới"
                currentUrl={element.customData?.qrUrl || element.imageUrl || "https://api.vietqr.io/image/970422-0988888888-compact2.jpg?amount=0&addInfo=MungCuoi"}
                onImageChange={(url) => {
                  updateCanvasElement(element.id, {
                    imageUrl: url,
                    content: url,
                    customData: { ...(element.customData || {}), qrUrl: url },
                  });
                }}
              />
              <input
                type="text"
                placeholder="Thẻ (MỪNG CƯỚI ONLINE)"
                value={element.customData?.tag ?? ""}
                onChange={(e) => updateCustomData({ tag: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-mono text-[11px]"
              />
              <input
                type="text"
                placeholder="Tiêu đề (Gửi Lời Chúc & Hồng Bao)"
                value={element.customData?.title ?? ""}
                onChange={(e) => updateCustomData({ title: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-bold"
              />
              <textarea
                rows={2}
                placeholder="Lời dẫn hướng dẫn chuyển khoản"
                value={element.customData?.desc ?? ""}
                onChange={(e) => updateCustomData({ desc: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO LỜI NGỎ TRĂM NĂM (p-love-quote) ── */}
        {(element.presetId === "p-love-quote" || (!element.presetId && element.type === "preset")) && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              💬 Lời Ngỏ & Trích Dẫn Yêu Thương
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <textarea
                rows={2}
                placeholder="Câu nói ý nghĩa trăm năm"
                value={element.customData?.quote ?? ""}
                onChange={(e) => updateCustomData({ quote: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500 font-serif italic"
              />
              <input
                type="text"
                placeholder="Lời nhắn kèm theo"
                value={element.customData?.note ?? ""}
                onChange={(e) => updateCustomData({ note: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-blue-500"
              />
            </div>
          </div>
        )}

        {/* ── BỘ CHỈNH SỬA CHO CON DẤU SÁP (p-wax-seal) ── */}
        {element.presetId === "p-wax-seal" && (
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
            <span className="text-xs font-bold text-stone-800 uppercase tracking-wide block pb-1 border-b border-stone-200">
              💮 Ký Tự Con Dấu Sáp
            </span>
            <div className="space-y-2 p-2.5 bg-white rounded-xl border border-stone-200">
              <div>
                <label className="text-[10px] text-stone-500 block mb-1">Chữ cái lồng (Monogram - tối đa 3 ký tự)</label>
                <input
                  type="text"
                  maxLength={3}
                  placeholder="ML"
                  value={element.customData?.monogram ?? "ML"}
                  onChange={(e) => updateCustomData({ monogram: e.target.value.toUpperCase() })}
                  className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-stone-200 focus:outline-blue-500 font-serif italic font-bold text-center"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ ĐIỀU KHIỂN KÍCH THƯỚC & THU PHÓNG (SIZE & SCALE CONTROLS) ── */}
        <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
              <Maximize2 className="size-3.5 text-blue-600" />
              Kích thước & Thu phóng
            </span>
            <button
              type="button"
              onClick={() => setKeepAspectRatio((v) => !v)}
              className={`text-[10px] px-2 py-0.5 rounded-md font-medium border flex items-center gap-1 transition ${keepAspectRatio
                  ? "bg-blue-50 border-blue-200 text-blue-700 font-semibold"
                  : "bg-white border-stone-200 text-stone-500 hover:bg-stone-100"
                }`}
              title="Khóa giữ nguyên tỷ lệ rộng / cao khi co giãn"
            >
              {keepAspectRatio ? <Lock className="size-2.5" /> : <Unlock className="size-2.5" />}
              {keepAspectRatio ? "Khóa tỷ lệ" : "Tự do"}
            </button>
          </div>

          {/* Ô nhập Rộng (W) và Cao (H) */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] text-stone-500 font-medium block mb-1">Rộng (px)</span>
              <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleWidthChange(element.width - 15)}
                  className="px-2 py-1 text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition"
                  title="Giảm 15px"
                >
                  <Minus className="size-3" />
                </button>
                <input
                  type="number"
                  value={element.width}
                  onChange={(e) => handleWidthChange(Number(e.target.value) || 30)}
                  className="w-full text-center text-xs font-bold font-mono py-1.5 outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => handleWidthChange(element.width + 15)}
                  className="px-2 py-1 text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition"
                  title="Tăng 15px"
                >
                  <Plus className="size-3" />
                </button>
              </div>
            </div>

            <div>
              <span className="text-[10px] text-stone-500 font-medium block mb-1">Cao (px)</span>
              <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleHeightChange(element.height - 15)}
                  className="px-2 py-1 text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition"
                  title="Giảm 15px"
                >
                  <Minus className="size-3" />
                </button>
                <input
                  type="number"
                  value={element.height}
                  onChange={(e) => handleHeightChange(Number(e.target.value) || 20)}
                  className="w-full text-center text-xs font-bold font-mono py-1.5 outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => handleHeightChange(element.height + 15)}
                  className="px-2 py-1 text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition"
                  title="Tăng 15px"
                >
                  <Plus className="size-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Nút thu phóng nhanh theo % */}
          <div>
            <div className="flex items-center justify-between text-[10px] text-stone-500 font-medium mb-1.5">
              <span>Thu phóng nhanh:</span>
              <span className="text-blue-600 font-semibold">{element.width} × {element.height} px</span>
            </div>
            <div className="grid grid-cols-5 gap-1 text-[11px]">
              {[
                { label: "−25%", ratio: 0.75 },
                { label: "−10%", ratio: 0.9 },
                { label: "100%", ratio: 1.0 },
                { label: "+10%", ratio: 1.1 },
                { label: "+25%", ratio: 1.25 },
              ].map((scaleOpt) => (
                <button
                  key={scaleOpt.label}
                  type="button"
                  onClick={() => handleScaleMultiplier(scaleOpt.ratio)}
                  className="py-1 rounded-lg border border-stone-200 bg-white hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 text-stone-700 font-semibold text-center transition cursor-pointer text-[10px]"
                >
                  {scaleOpt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── TEXT EDITING CONTROLS (NẾU LÀ VĂN BẢN) ── */}
        {isTextElement && (
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-stone-600 block mb-1">Nội dung văn bản</label>
              <textarea
                rows={2}
                value={element.content}
                onChange={(e) => updateCanvasElement(element.id, { content: e.target.value })}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 focus:border-amber-500 focus:outline-none bg-stone-50/50 resize-none font-sans"
                placeholder="Nhập nội dung chữ..."
              />
            </div>

            {/* Kiểu chữ */}
            <div>
              <span className="text-[11px] font-bold text-stone-600 block mb-1">Kiểu chữ & Căn lề</span>
              <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl overflow-x-auto">
                <button
                  type="button"
                  onClick={() => updateCanvasElement(element.id, { isBold: !element.isBold })}
                  className={`p-1.5 rounded-lg text-xs font-bold transition ${element.isBold ? "bg-white text-stone-900 shadow-2xs font-extrabold" : "text-stone-500 hover:text-stone-900"
                    }`}
                  title="In đậm (B)"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => updateCanvasElement(element.id, { isItalic: !element.isItalic })}
                  className={`p-1.5 rounded-lg text-xs font-serif italic transition ${element.isItalic ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-900"
                    }`}
                  title="In nghiêng (I)"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => updateCanvasElement(element.id, { isUnderline: !element.isUnderline })}
                  className={`p-1.5 rounded-lg text-xs underline transition ${element.isUnderline ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-900"
                    }`}
                  title="Gạch chân (U)"
                >
                  U
                </button>
                <div className="w-[1px] h-4 bg-stone-300 mx-0.5" />
                <button
                  type="button"
                  onClick={() => updateCanvasElement(element.id, { textAlign: "left" })}
                  className={`p-1.5 rounded-lg transition ${element.textAlign === "left" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-900"
                    }`}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateCanvasElement(element.id, { textAlign: "center" })}
                  className={`p-1.5 rounded-lg transition ${element.textAlign === "center" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-900"
                    }`}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateCanvasElement(element.id, { textAlign: "right" })}
                  className={`p-1.5 rounded-lg transition ${element.textAlign === "right" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-500 hover:text-stone-900"
                    }`}
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Cỡ chữ & Font */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[11px] font-bold text-stone-600 block mb-1">Cỡ chữ</span>
                <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden bg-stone-50">
                  <button
                    type="button"
                    onClick={() => updateCanvasElement(element.id, { fontSize: Math.max(10, (element.fontSize || 28) - 2) })}
                    className="px-2 py-1 text-stone-600 hover:bg-stone-200 transition font-bold"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={element.fontSize || 28}
                    onChange={(e) => updateCanvasElement(element.id, { fontSize: Number(e.target.value) || 28 })}
                    className="w-10 text-center text-xs font-bold bg-transparent outline-none py-1"
                  />
                  <button
                    type="button"
                    onClick={() => updateCanvasElement(element.id, { fontSize: Math.min(120, (element.fontSize || 28) + 2) })}
                    className="px-2 py-1 text-stone-600 hover:bg-stone-200 transition font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-stone-600 block mb-1">Font</span>
                <select
                  value={element.fontFamily || "Playfair Display"}
                  onChange={(e) => updateCanvasElement(element.id, { fontFamily: e.target.value })}
                  className="w-full text-xs font-medium py-1.5 px-2 rounded-xl border border-stone-200 bg-stone-50 focus:outline-none focus:border-amber-400"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Màu chữ */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-bold text-stone-600 block">Màu chữ</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={element.color || "#000000"}
                  onChange={(e) => updateCanvasElement(element.id, { color: e.target.value })}
                  className="size-8 rounded-lg cursor-pointer border border-stone-300 p-0 overflow-hidden shrink-0"
                />
                <div className="flex items-center gap-1.5 flex-wrap">
                  {["#000000", "#BE944E", "#8B1E2D", "#3E5343", "#C084FC", "#FFFFFF"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateCanvasElement(element.id, { color: c })}
                      className={`size-6 rounded-full border transition hover:scale-110 cursor-pointer shadow-2xs ${element.color === c ? "ring-2 ring-blue-500 ring-offset-1 border-white" : "border-stone-300"
                        }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── BỘ ACCORDION CHUẨN (KHỚP HOÀN TOÀN VỚI NGAYCHUNGDOI) ── */}
        <div className="space-y-1.5 pt-1 border-t border-stone-200">
          {/* 1. Màu sắc */}
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandColor((v) => !v)}
              className="w-full px-3 py-2 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 transition"
            >
              <span>Màu sắc</span>
              <span className="text-stone-400 font-bold">{expandColor ? "−" : "+"}</span>
            </button>
            {expandColor && (
              <div className="p-3 bg-white space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600">Màu viền / Chi tiết</span>
                  <input
                    type="color"
                    value={element.color || element.borderColor || "#BE944E"}
                    onChange={(e) => updateCanvasElement(element.id, { color: e.target.value, borderColor: e.target.value })}
                    className="size-7 rounded-lg cursor-pointer border border-stone-300 p-0 overflow-hidden"
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600">Màu nền</span>
                  <input
                    type="color"
                    value={element.backgroundColor && element.backgroundColor !== "transparent" ? element.backgroundColor : "#ffffff"}
                    onChange={(e) => updateCanvasElement(element.id, { backgroundColor: e.target.value })}
                    className="size-7 rounded-lg cursor-pointer border border-stone-300 p-0 overflow-hidden"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-600">Trong suốt</span>
                    <span className="w-12 text-center text-xs border border-stone-200 rounded-lg py-0.5 font-mono text-stone-700 bg-stone-50">
                      {element.opacity ?? 1}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={element.opacity ?? 1}
                    onChange={(e) => updateCanvasElement(element.id, { opacity: parseFloat(e.target.value) })}
                    className="w-full accent-[#0091FF] h-1.5 bg-stone-200 rounded-lg cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 2. Đối xứng (Flip) */}
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandFlip((v) => !v)}
              className="w-full px-3 py-2 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 transition"
            >
              <span>Đối xứng</span>
              <span className="text-stone-400 font-bold">{expandFlip ? "−" : "+"}</span>
            </button>
            {expandFlip && (
              <div className="p-3 bg-white grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => updateCanvasElement(element.id, { flipX: !element.flipX })}
                  className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 transition cursor-pointer ${element.flipX ? "border-[#0091FF] bg-blue-50 text-[#0091FF] font-bold" : "border-stone-200 text-stone-600 hover:bg-stone-50"
                    }`}
                >
                  <FlipHorizontal className="size-4" />
                  <span>Lật ngang</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateCanvasElement(element.id, { flipY: !element.flipY })}
                  className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 transition cursor-pointer ${element.flipY ? "border-[#0091FF] bg-blue-50 text-[#0091FF] font-bold" : "border-stone-200 text-stone-600 hover:bg-stone-50"
                    }`}
                >
                  <FlipVertical className="size-4" />
                  <span>Lật dọc</span>
                </button>
              </div>
            )}
          </div>

          {/* Khoảng đệm (Padding) - Khớp 100% Screenshot 1 */}
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandPadding((v) => !v)}
              className="w-full px-3 py-2 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 transition"
            >
              <span>Khoảng đệm</span>
              <span className="text-stone-400 font-bold">{expandPadding ? "−" : "+"}</span>
            </button>
            {expandPadding && (
              <div className="p-3 bg-white space-y-3 text-xs">
                <div>
                  <div className="flex items-center justify-between text-stone-600 mb-1">
                    <span>Đệm bên trong</span>
                    <span className="font-mono text-stone-700 font-semibold">{element.padding || 0}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="48"
                    value={element.padding || 0}
                    onChange={(e) => updateCanvasElement(element.id, { padding: Number(e.target.value) })}
                    className="w-full accent-[#0091FF] h-1.5 bg-stone-200 rounded-lg cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 8, 16, 24].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => updateCanvasElement(element.id, { padding: p })}
                      className={`py-1 rounded-lg border text-center font-bold text-xs transition cursor-pointer ${(element.padding || 0) === p
                          ? "border-[#0091FF] bg-blue-50 text-[#0091FF]"
                          : "border-stone-200 text-stone-600 hover:bg-stone-50"
                        }`}
                    >
                      {p === 0 ? "0px" : `${p}px`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Đường viền & Bo góc */}
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandBorder((v) => !v)}
              className="w-full px-3 py-2 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 transition"
            >
              <span>Đường viền & Bo góc</span>
              <span className="text-stone-400 font-bold">{expandBorder ? "−" : "+"}</span>
            </button>
            {expandBorder && (
              <div className="p-3 bg-white space-y-3 text-xs">
                <div>
                  <div className="flex items-center justify-between text-stone-600 mb-1">
                    <span>Bo góc</span>
                    <span className="font-mono text-stone-700 font-semibold">{element.borderRadius || 0}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={element.borderRadius || 0}
                    onChange={(e) => updateCanvasElement(element.id, { borderRadius: Number(e.target.value) })}
                    className="w-full accent-[#0091FF] h-1.5 bg-stone-200 rounded-lg cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-stone-600 mb-1">
                    <span>Độ dày viền</span>
                    <span className="font-mono text-stone-700 font-semibold">{element.borderWidth || 0}px</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 4].map((bw) => (
                      <button
                        key={bw}
                        type="button"
                        onClick={() => updateCanvasElement(element.id, { borderWidth: bw })}
                        className={`py-1 rounded-lg border text-center font-bold text-xs transition cursor-pointer ${(element.borderWidth || 0) === bw
                            ? "border-[#0091FF] bg-blue-50 text-[#0091FF]"
                            : "border-stone-200 text-stone-600 hover:bg-stone-50"
                          }`}
                      >
                        {bw === 0 ? "Không" : `${bw}px`}
                      </button>
                    ))}
                  </div>
                </div>
                {(element.borderWidth || 0) > 0 && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-stone-600">Màu viền</span>
                    <input
                      type="color"
                      value={element.borderColor || "#BE944E"}
                      onChange={(e) => updateCanvasElement(element.id, { borderColor: e.target.value })}
                      className="size-7 rounded-lg cursor-pointer border border-stone-300 p-0 overflow-hidden"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4. Đổ bóng */}
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandShadow((v) => !v)}
              className="w-full px-3 py-2 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 transition"
            >
              <span>Đổ bóng</span>
              <span className="text-stone-400 font-bold">{expandShadow ? "−" : "+"}</span>
            </button>
            {expandShadow && (
              <div className="p-2.5 bg-white grid grid-cols-2 gap-1.5 text-[11px]">
                {[
                  { label: "Không", val: "none" },
                  { label: "Nhẹ", val: "0 2px 8px rgba(0,0,0,0.1)" },
                  { label: "Vừa", val: "0 6px 16px rgba(0,0,0,0.18)" },
                  { label: "Nổi khối", val: "0 12px 28px rgba(0,0,0,0.22)" },
                  { label: "Ánh Kim", val: "0 4px 14px rgba(190,148,78,0.4)" },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => updateCanvasElement(element.id, { shadow: s.val })}
                    className={`p-1.5 rounded-lg border text-center transition cursor-pointer ${element.shadow === s.val ? "border-amber-500 bg-amber-50 font-bold text-amber-900" : "border-stone-200 text-stone-600 hover:bg-stone-50"
                      }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 5. Liên kết */}
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandLink((v) => !v)}
              className="w-full px-3 py-2 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 transition"
            >
              <span>Liên kết</span>
              <span className="text-stone-400 font-bold">{expandLink ? "−" : "+"}</span>
            </button>
            {expandLink && (
              <div className="p-3 bg-white space-y-2">
                <input
                  type="url"
                  placeholder="https://maps.google.com/..."
                  value={element.linkUrl || ""}
                  onChange={(e) => updateCanvasElement(element.id, { linkUrl: e.target.value })}
                  className="w-full text-xs p-2 rounded-lg border border-stone-200 bg-stone-50/50 outline-none focus:border-amber-400"
                />
                <p className="text-[10px] text-stone-400">Khách bấm vào phần tử sẽ mở liên kết này.</p>
              </div>
            )}
          </div>

          {/* 6. Hiệu ứng chuyển động */}
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandMotion((v) => !v)}
              className="w-full px-3 py-2 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 transition"
            >
              <span>Hiệu ứng chuyển động</span>
              <span className="text-stone-400 font-bold">{expandMotion ? "−" : "+"}</span>
            </button>
            {expandMotion && (
              <div className="p-2.5 bg-white space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  {[
                    { label: "Không", val: "none" },
                    { label: "Mờ dần (Fade)", val: "fade-in" },
                    { label: "Bay lên (Slide Up)", val: "slide-up" },
                    { label: "Hạ xuống (Slide Down)", val: "slide-down" },
                    { label: "Bay từ phải (Slide L)", val: "slide-left" },
                    { label: "Bay từ trái (Slide R)", val: "slide-right" },
                    { label: "Phóng to (Zoom)", val: "zoom-in" },
                    { label: "Nhảy nhẹ (Bounce)", val: "bounce-in" },
                    { label: "Lật 3D (Flip)", val: "flip-3d" },
                    { label: "Ánh kim (Shimmer)", val: "shimmer" },
                  ].map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => updateCanvasElement(element.id, { animation: m.val })}
                      className={`p-1.5 rounded-lg border text-center transition cursor-pointer text-[10px] ${element.animation === m.val ? "border-amber-500 bg-amber-50 font-bold text-amber-900" : "border-stone-200 text-stone-600 hover:bg-stone-50"
                        }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Timing sliders when an animation is selected */}
                {element.animation && element.animation !== "none" && (
                  <div className="pt-2 border-t border-stone-100 space-y-2">
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-stone-500 mb-1">
                        <span>Độ trễ xuất hiện (Delay)</span>
                        <span className="font-mono font-bold text-amber-800">{element.animationDelay ?? 0}s</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="2"
                        step="0.1"
                        value={element.animationDelay ?? 0}
                        onChange={(e) => updateCanvasElement(element.id, { animationDelay: parseFloat(e.target.value) })}
                        className="w-full accent-amber-600 h-1.5 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-stone-500 mb-1">
                        <span>Thời lượng chạy (Duration)</span>
                        <span className="font-mono font-bold text-amber-800">{element.animationDuration ?? 0.8}s</span>
                      </div>
                      <input
                        type="range"
                        min="0.3"
                        max="3"
                        step="0.1"
                        value={element.animationDuration ?? 0.8}
                        onChange={(e) => updateCanvasElement(element.id, { animationDuration: parseFloat(e.target.value) })}
                        className="w-full accent-amber-600 h-1.5 cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 7. Chuyển động liên tục */}
          <div className="rounded-xl border border-stone-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setExpandLoopMotion((v) => !v)}
              className="w-full px-3 py-2 bg-stone-50 hover:bg-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 transition"
            >
              <span>Chuyển động liên tục</span>
              <span className="text-stone-400 font-bold">{expandLoopMotion ? "−" : "+"}</span>
            </button>
            {expandLoopMotion && (
              <div className="p-2.5 bg-white grid grid-cols-2 gap-1.5 text-[11px]">
                {[
                  { label: "Không", val: "none" },
                  { label: "Nhấp nhô (Float)", val: "float" },
                  { label: "Nhịp đập (Pulse)", val: "pulse" },
                  { label: "Lắc lư (Swing)", val: "swing" },
                  { label: "Tỏa sáng (Glow)", val: "glow" },
                ].map((l) => (
                  <button
                    key={l.label}
                    type="button"
                    onClick={() => updateCanvasElement(element.id, { loopAnimation: l.val })}
                    className={`p-1.5 rounded-lg border text-center transition cursor-pointer text-[10px] ${element.loopAnimation === l.val ? "border-amber-500 bg-amber-50 font-bold text-amber-900" : "border-stone-200 text-stone-600 hover:bg-stone-50"
                      }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── THỨ TỰ LỚP & THAO TÁC NHANH ── */}
        <div className="pt-3 border-t border-stone-200 space-y-2">
          <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
            Thao tác phần tử
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => reorderElementLayer(element.id, "up")}
              className="py-1.5 px-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center gap-1 transition font-medium cursor-pointer"
            >
              <span>Lên 1 lớp</span>
            </button>
            <button
              type="button"
              onClick={() => reorderElementLayer(element.id, "down")}
              className="py-1.5 px-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center gap-1 transition font-medium cursor-pointer"
            >
              <span>Xuống 1 lớp</span>
            </button>
            <button
              type="button"
              onClick={() => duplicateCanvasElement(element.id)}
              className="py-1.5 px-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center gap-1 transition font-medium cursor-pointer"
            >
              <span>Nhân bản</span>
            </button>
            <button
              type="button"
              onClick={() => removeCanvasElement(element.id)}
              className="py-1.5 px-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center gap-1 transition font-medium cursor-pointer"
            >
              <span>Xóa</span>
            </button>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="p-4 border-t border-stone-100 bg-stone-50/50">
        <button
          type="button"
          onClick={triggerSave}
          disabled={saveState === "saving"}
          className="w-full min-h-11 rounded-xl bg-gradient-to-r from-[#BE944E] to-[#D4AF37] text-white text-xs font-bold uppercase tracking-wider shadow-md hover:opacity-95 transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          {saveState === "saving" ? "Đang lưu..." : "Lưu Bản Nháp"}
        </button>
      </div>

      {/* ── CROP MODAL CHO PHẦN TỬ CANVAS ── */}
      {showCropModal && (
        <CanvasCropModal
          imageUrl={element.imageUrl || (typeof previewThumbnail === "string" ? previewThumbnail : "")}
          onApply={(croppedUrl) => {
            updateCanvasElement(element.id, { imageUrl: croppedUrl, content: croppedUrl });
            setShowCropModal(false);
          }}
          onClose={() => setShowCropModal(false)}
        />
      )}
    </aside>
  );
}

// ── CANVAS CROP MODAL COMPONENT ──
function CanvasCropModal({
  imageUrl,
  onApply,
  onClose,
}: {
  imageUrl: string;
  onApply: (croppedUrl: string) => void;
  onClose: () => void;
}) {
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "4:3" | "16:9" | "free">("1:1");
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  const handleConfirm = () => {
    if (!imageUrl) {
      onClose();
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const w = img.width;
      const h = img.height;
      if (aspectRatio === "1:1") {
        const size = Math.min(w, h);
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, (w - size) / 2, (h - size) / 2, size, size, 0, 0, size, size);
          onApply(canvas.toDataURL("image/jpeg", 0.9));
        }
      } else if (aspectRatio === "4:3") {
        canvas.width = 800;
        canvas.height = 600;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, 800, 600);
          onApply(canvas.toDataURL("image/jpeg", 0.9));
        }
      } else if (aspectRatio === "16:9") {
        canvas.width = 800;
        canvas.height = 450;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, 800, 450);
          onApply(canvas.toDataURL("image/jpeg", 0.9));
        }
      } else {
        onApply(imageUrl);
      }
      onClose();
    };
    img.onerror = () => {
      onClose();
    };
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <h4 className="text-sm font-bold text-stone-800">Cắt & Điều chỉnh ảnh</h4>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100">
            <X className="size-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="w-full h-56 bg-stone-900 rounded-2xl overflow-hidden flex items-center justify-center relative p-2">
            <img
              src={imageUrl}
              alt="Crop preview"
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                aspectRatio: aspectRatio === "1:1" ? "1/1" : aspectRatio === "4:3" ? "4/3" : aspectRatio === "16:9" ? "16/9" : "auto",
              }}
              className="max-h-full max-w-full object-contain rounded-lg transition-transform duration-100"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-stone-600 block mb-1.5">Tỉ lệ khung hình</label>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-stone-100 rounded-xl text-xs font-semibold">
              {(["1:1", "4:3", "16:9", "free"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setAspectRatio(r)}
                  className={`py-1.5 rounded-lg transition cursor-pointer text-center ${aspectRatio === r ? "bg-white text-stone-900 shadow-2xs font-bold" : "text-stone-500 hover:text-stone-800"
                    }`}
                >
                  {r === "free" ? "Tự do" : r}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2 flex-1">
              <span className="text-[11px] text-stone-500 font-medium">Thu/Phóng:</span>
              <input
                type="range"
                min="0.8"
                max="2.0"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-full accent-amber-600 h-1.5 bg-stone-200 rounded-lg cursor-pointer"
              />
            </div>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="px-2.5 py-1 text-xs border border-stone-200 rounded-lg text-stone-600 hover:bg-stone-50 font-medium shrink-0 cursor-pointer"
            >
              Xoay 90°
            </button>
          </div>
        </div>
        <div className="px-5 py-3.5 bg-stone-50 border-t border-stone-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-200 transition cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition cursor-pointer"
          >
            Áp dụng cắt ảnh
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}


