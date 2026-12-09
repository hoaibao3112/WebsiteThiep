"use client";

import React from "react";
import { motion, type Variants } from "framer-motion";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const containerVariants: Variants = {
  hidden: {},
  visible: (delay: number) => ({
    transition: { delayChildren: delay, staggerChildren: 0.045 },
  }),
};

const letterVariants: Variants = {
  hidden: { opacity: 0, y: "0.55em", filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: EASE },
  },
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
  const chars = Array.from(normalized);

  const triggerProps =
    mode === "view"
      ? { whileInView: "visible" as const, viewport: { once: true, amount: 0.6 } }
      : { animate: "visible" as const };

  return (
    <motion.span
      className={className}
      style={{ display: "inline-block" }}
      aria-label={normalized}
      initial="hidden"
      custom={delay}
      variants={containerVariants}
      {...triggerProps}
      {...wrapperProps}
    >
      {chars.map((char, index) => {
        const glyph = float ? (
          <motion.span
            aria-hidden="true"
            style={{ display: "inline-block", whiteSpace: "pre" }}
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
          <span aria-hidden="true" style={{ display: "inline-block", whiteSpace: "pre" }}>
            {char}
          </span>
        );

        return (
          <motion.span
            key={`${index}-${char}`}
            variants={letterVariants}
            style={{ display: "inline-block", whiteSpace: "pre" }}
          >
            {glyph}
          </motion.span>
        );
      })}
    </motion.span>
  );
}