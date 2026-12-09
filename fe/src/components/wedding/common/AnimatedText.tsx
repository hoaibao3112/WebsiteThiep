"use client";

import React from "react";
import { motion, type Variants } from "framer-motion";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const STAGGER_SECONDS = 0.045;

interface LetterCustom {
  index: number;
  delay: number;
}

const containerVariants: Variants = {
  hidden: {},
  visible: {},
};

const letterVariants: Variants = {
  hidden: { opacity: 0, y: "0.55em", filter: "blur(6px)" },
  visible: ({ index, delay }: LetterCustom) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: EASE, delay: delay + index * STAGGER_SECONDS },
  }),
};

interface AnimatedTextProps {
  text: string;
  className?: string;
  /** "mount": chạy ngay khi render. "view": chạy khi cuộn tới. */
  mode?: "mount" | "view";
  /** Độ trễ (giây) trước khi bắt đầu chuỗi hiệu ứng. */
  delay?: number;
  /** Nhấp nhô nhẹ liên tục sau khi xuất hiện. */
  float?: boolean;
  /** Giữ nguyên data-editable-* để trình chỉnh sửa vẫn nhận diện được. */
  wrapperProps?: Record<string, string>;
}

export function AnimatedText({
  text,
  className,
  mode = "mount",
  delay = 0,
  float = false,
  wrapperProps,
}: AnimatedTextProps) {
  const normalized = text.normalize("NFC");
  const words = normalized.split(" ");
  let letterIndex = 0;

  const triggerProps =
    mode === "view"
      ? { whileInView: "visible" as const, viewport: { once: true, amount: 0.6 } }
      : { animate: "visible" as const };

  return (
    <motion.span
      className={className}
      style={{ display: "inline-block", maxWidth: "100%" }}
      aria-label={normalized}
      initial="hidden"
      variants={containerVariants}
      {...triggerProps}
      {...wrapperProps}
    >
      {words.map((word, wordIndex) => (
        <React.Fragment key={`${wordIndex}-${word}`}>
          {wordIndex > 0 && " "}
          {/* Mỗi từ là một khối không ngắt dòng; chỉ xuống dòng giữa các từ */}
          <span style={{ display: "inline-block", whiteSpace: "nowrap" }}>
            {Array.from(word).map((char) => {
              const index = letterIndex++;
              const custom: LetterCustom = { index, delay };
              const glyph = float ? (
                <motion.span
                  aria-hidden="true"
                  style={{ display: "inline-block" }}
                  animate={{ y: [0, -3, 0] }}
                  transition={{
                    duration: 2.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: index * 0.12,
                  }}
                >
                  {char}
                </motion.span>
              ) : (
                <span aria-hidden="true" style={{ display: "inline-block" }}>
                  {char}
                </span>
              );

              return (
                <motion.span
                  key={`${index}-${char}`}
                  variants={letterVariants}
                  custom={custom}
                  style={{ display: "inline-block" }}
                >
                  {glyph}
                </motion.span>
              );
            })}
          </span>
        </React.Fragment>
      ))}
    </motion.span>
  );
}