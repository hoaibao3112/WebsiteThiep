"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Gift, Copy, Check, Download, Sparkles, Heart } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface BankingInfo {
  bankCode: string;
  accountNumber: string;
  accountName: string;
  qrUrl?: string;
}

interface GiftQrBoxModalProps {
  isOpen: boolean;
  onClose: () => void;
  bankingPrimary?: BankingInfo | null;
  bankingSecondary?: BankingInfo | null;
  labelPrimary?: string;
  labelSecondary?: string;
  primaryColor?: string;
  isDemo?: boolean;
}

export const GiftQrBoxModal: React.FC<GiftQrBoxModalProps> = ({
  isOpen,
  onClose,
  bankingPrimary,
  bankingSecondary,
  labelPrimary,
  labelSecondary,
  primaryColor = "#D4AF37",
  isDemo = false,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"primary" | "secondary">("primary");
  const [copied, setCopied] = useState(false);

  const currentBanking = activeTab === "primary" ? bankingPrimary : bankingSecondary;

  const tab1Label = labelPrimary || t("groomGiftTab") || "Nhà Trai (Chú Rể)";
  const tab2Label = labelSecondary || t("brideGiftTab") || "Nhà Gái (Cô Dâu)";

  const qrImageUrl = currentBanking
    ? currentBanking.qrUrl ||
      `https://img.vietqr.io/image/${currentBanking.bankCode}-${currentBanking.accountNumber}-compact2.png?accountName=${encodeURIComponent(
        currentBanking.accountName
      )}`
    : "";

  const handleCopy = (text: string) => {
    try {
      navigator.clipboard.writeText(text);
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(40);
      }
    } catch {
      // fallback
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQr = () => {
    if (!qrImageUrl) return;
    const link = document.createElement("a");
    link.href = qrImageUrl;
    link.download = `VietQR-${currentBanking?.bankCode || "MungCuoi"}.png`;
    link.target = "_blank";
    link.click();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3.5 sm:p-4 overflow-y-auto"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
      >
        <motion.div
          className="relative w-full max-w-sm sm:max-w-[420px] bg-gradient-to-b from-[#FFF9FA] via-white to-[#FFFDFD] rounded-[28px] p-5 sm:p-6 shadow-[0_24px_60px_-12px_rgba(168,98,116,0.35)] border border-[#F2DCE3] overflow-x-hidden overflow-y-auto max-h-[92vh] my-auto text-center"
          initial={{ scale: 0.88, y: 28, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.9, y: 20, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Dải ánh sáng trang trí phía trên */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#FCEEF2]/80 via-[#FDF6F8]/40 to-transparent"
          />

          {/* Họa tiết lấp lánh nhẹ */}
          <motion.div
            aria-hidden="true"
            animate={{ opacity: [0.35, 0.85, 0.35], scale: [0.95, 1.08, 0.95] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute top-5 left-6 text-[#D494A3]/60"
          >
            <Sparkles className="w-4 h-4" />
          </motion.div>
          <motion.div
            aria-hidden="true"
            animate={{ y: [0, -4, 0], opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
            className="pointer-events-none absolute top-14 right-7 text-[#D494A3]/45"
          >
            <Heart className="w-3.5 h-3.5 fill-current" />
          </motion.div>

          {/* Nút đóng */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.08, rotate: 90 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-label="Đóng hộp mừng cưới"
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 w-8 h-8 rounded-full bg-white/90 border border-[#EFE0E5] text-[#755860] hover:text-[#4A3339] shadow-xs flex items-center justify-center cursor-pointer z-10"
          >
            <X className="w-4 h-4" />
          </motion.button>

          {/* Header */}
          <div className="relative flex flex-col items-center pt-1">
            <motion.div
              animate={{ y: [0, -3, 0], rotate: [0, -4, 4, 0] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              className="w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5 shadow-[0_8px_20px_-4px_rgba(212,148,163,0.45)] border border-white"
              style={{ background: `linear-gradient(135deg, ${primaryColor}28, ${primaryColor}12)` }}
            >
              <Gift className="w-6 h-6" style={{ color: primaryColor }} />
            </motion.div>
            <h2 className="text-lg sm:text-xl font-bold font-serif tracking-wide text-[#4A3339]">
              {t("giftTitle") || "Hộp Mừng Cưới / Gửi Quà"}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#8C6D75] mt-1 max-w-xs leading-relaxed">
              {t("giftSubtitle") || "Món quà của bạn là lời chúc phúc quý giá nhất dành cho chúng mình."}
            </p>
          </div>

          {/* Banner thông báo chế độ demo */}
          {isDemo && (
            <div className="mt-3 px-3.5 py-2 rounded-xl bg-amber-50/90 border border-amber-200/80 text-amber-900 text-[11px] text-left leading-relaxed">
              <span className="font-semibold">💡 Chế độ xem trước mẫu:</span> Khi bạn tạo thiệp của riêng mình, mã QR này sẽ hiển thị thông tin tài khoản ngân hàng chính chủ của bạn.
            </div>
          )}

          {/* TAB CHUYỂN ĐỔI CHÚ RỂ / CÔ DÂU VỚI HIỆU ỨNG TRƯỢT */}
          {bankingSecondary && (
            <div className="relative flex p-1 bg-[#F7ECEF] rounded-2xl my-3.5 gap-1 border border-[#EFE0E5]">
              {(
                [
                  { key: "primary", label: tab1Label },
                  { key: "secondary", label: tab2Label },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative flex-1 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer min-h-[38px] z-10 ${
                      isActive ? "text-[#4A3339]" : "text-[#8C6D75] hover:text-[#4A3339]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="gift-modal-active-tab"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-white shadow-sm border border-[#EFE0E5]/70 -z-10"
                      />
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* MÃ QR & THÔNG TIN TÀI KHOẢN (CHUYỂN TAB MƯỢT MÀ) */}
          <AnimatePresence mode="wait">
            {currentBanking ? (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center mt-1"
              >
                <div className="relative p-2.5 bg-white rounded-2xl border border-[#EFE0E5] shadow-[0_10px_28px_-8px_rgba(168,98,116,0.22)] group">
                  {/* Góc khung trang trí */}
                  <span aria-hidden="true" className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D494A3]/60 rounded-tl-md" />
                  <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D494A3]/60 rounded-tr-md" />
                  <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D494A3]/60 rounded-bl-md" />
                  <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D494A3]/60 rounded-br-md" />

                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrImageUrl}
                    alt="VietQR Code"
                    className={
                      currentBanking.qrUrl
                        ? "w-48 max-h-60 sm:w-52 sm:max-h-64 object-contain rounded-xl transition-transform duration-300 group-hover:scale-[1.02]"
                        : "w-40 h-40 sm:w-44 sm:h-44 object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.02]"
                    }
                  />
                </div>

                {/* ACTION: LƯU ẢNH QR */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleDownloadQr}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-semibold text-[#7A4A58] bg-[#FDF4F6] hover:bg-[#F9E6EB] border border-[#F0D5DD] rounded-full transition cursor-pointer shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5 text-[#B67283]" />
                  <span>{t("downloadQrBtn") || "Tải ảnh QR về máy"}</span>
                </motion.button>

                {(currentBanking.bankCode || currentBanking.accountName || currentBanking.accountNumber) && (
                  <div className="w-full mt-3 p-3.5 bg-gradient-to-br from-[#FFF9FA] to-white rounded-2xl border border-[#F0DCE2] text-left space-y-2 shadow-2xs">
                    {currentBanking.bankCode && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#8C6D75]">{t("bank") || "Ngân hàng"}:</span>
                        <span className="font-bold text-[#4A3339] px-2 py-0.5 rounded-md bg-[#FDF4F6] border border-[#F2DCE3]">
                          {currentBanking.bankCode}
                        </span>
                      </div>
                    )}
                    {currentBanking.accountName && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#8C6D75]">{t("accountHolder") || "Chủ tài khoản"}:</span>
                        <span className="font-bold text-[#4A3339] truncate max-w-[190px]">
                          {currentBanking.accountName}
                        </span>
                      </div>
                    )}
                    {currentBanking.accountNumber && (
                      <div className={`flex items-center justify-between text-xs ${currentBanking.bankCode || currentBanking.accountName ? "pt-2 border-t border-[#F4E4E9]" : ""}`}>
                        <span className="text-[#8C6D75]">{t("accountNumber") || "Số tài khoản"}:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[#7A3E4E] text-sm tracking-tight">
                            {currentBanking.accountNumber}
                          </span>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => handleCopy(currentBanking.accountNumber)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F9E6EB] hover:bg-[#F3D5DE] text-[#7A3E4E] text-[11px] font-bold transition cursor-pointer"
                            title={t("copyAccountBtn") || "Sao chép"}
                          >
                            {copied ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-emerald-700">{t("copiedSuccessToast") || "Đã chép"}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>{t("copyAccountBtn") || "Sao chép"}</span>
                              </>
                            )}
                          </motion.button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-8 text-sm text-[#967880]"
              >
                {t("noBankInfoText") || "Chưa có thông tin tài khoản"}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

