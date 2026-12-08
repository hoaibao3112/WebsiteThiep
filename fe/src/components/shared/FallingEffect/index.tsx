"use client";

import React, { useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import { FallingEffectType } from "@/types/card.types";

interface FallingEffectProps {
  effect?: FallingEffectType;
  scoped?: boolean;
}

export const FallingEffect: React.FC<FallingEffectProps> = ({
  effect = "PETAL",
  scoped = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (effect === "NONE") return;

    if (effect === "CONFETTI") {
      // Pháo hoa chào mừng lúc đầu
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
      return;
    }

    // Hiệu ứng rơi liên tục (Petals, Hearts, Snow, Balloon)
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const getDimensions = () => {
      if (scoped && canvas.parentElement) {
        return {
          w: canvas.parentElement.clientWidth || 390,
          h: canvas.parentElement.clientHeight || 780,
        };
      }
      return {
        w: window.innerWidth,
        h: window.innerHeight,
      };
    };

    let { w: width, h: height } = getDimensions();
    canvas.width = width;
    canvas.height = height;

    const handleResize = () => {
      if (!canvas) return;
      const dims = getDimensions();
      width = canvas.width = dims.w;
      height = canvas.height = dims.h;
    };
    window.addEventListener("resize", handleResize);

    const items: Array<{
      x: number;
      y: number;
      size: number;
      speedY: number;
      speedX: number;
      rotation: number;
      rotationSpeed: number;
      opacity: number;
      color: string;
    }> = [];

    const colors =
      effect === "PETAL"
        ? ["#FFB7C5", "#FFC0CB", "#FFD1DC", "#FFE4E1"]
        : effect === "HEART"
        ? ["#FF4D6D", "#FF758F", "#FF8FA3", "#FFB3C1"]
        : effect === "SNOW"
        ? ["#FFFFFF", "#E0F2FE", "#BAE6FD"]
        : ["#38BDF8", "#F472B6", "#FBBF24", "#34D399"]; // Balloon

    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      return;
    }

    const baseMaxItems = effect === "SNOW" ? 65 : 38;
    const maxItems = width < 640 ? Math.max(14, Math.round(baseMaxItems * 0.45)) : baseMaxItems;

    for (let i = 0; i < maxItems; i++) {
      items.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * (effect === "PETAL" ? 15 : 12) + 8,
        speedY: Math.random() * 1.6 + 0.9,
        speedX: (Math.random() - 0.5) * 1.2,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 1.8,
        opacity: Math.random() * 0.45 + 0.45,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    const draw = () => {
      if (typeof document !== "undefined" && document.hidden) {
        animationFrameId = requestAnimationFrame(draw);
        return;
      }
      ctx.clearRect(0, 0, width, height);

      items.forEach((item) => {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate((item.rotation * Math.PI) / 180);
        ctx.globalAlpha = item.opacity;
        ctx.fillStyle = item.color;

        if (effect === "PETAL") {
          // Vẽ hình cánh hoa hồng/hoa sen mềm mại
          ctx.beginPath();
          ctx.ellipse(0, 0, item.size, item.size * 0.55, Math.PI / 4, 0, 2 * Math.PI);
          ctx.fill();
        } else if (effect === "HEART") {
          // Vẽ hình trái tim
          ctx.beginPath();
          const topCurveHeight = item.size * 0.3;
          ctx.moveTo(0, topCurveHeight);
          ctx.bezierCurveTo(
            0,
            0,
            -item.size / 2,
            0,
            -item.size / 2,
            topCurveHeight
          );
          ctx.bezierCurveTo(
            -item.size / 2,
            (item.size + topCurveHeight) / 2,
            0,
            item.size,
            0,
            item.size * 1.2
          );
          ctx.bezierCurveTo(
            0,
            item.size,
            item.size / 2,
            (item.size + topCurveHeight) / 2,
            item.size / 2,
            topCurveHeight
          );
          ctx.bezierCurveTo(item.size / 2, 0, 0, 0, 0, topCurveHeight);
          ctx.fill();
        } else if (effect === "SNOW") {
          // Vẽ bông tuyết lung linh
          ctx.beginPath();
          ctx.arc(0, 0, item.size / 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Vẽ bóng bay
          ctx.beginPath();
          ctx.ellipse(0, 0, item.size * 0.8, item.size, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        // Update position với dao động gió hình sin tự nhiên
        item.y += item.speedY;
        item.x += item.speedX + Math.sin(item.y * 0.02) * 0.6;
        item.rotation += item.rotationSpeed;

        if (item.y > height + 20) {
          item.y = -20;
          item.x = Math.random() * width;
        }
        if (item.x > width + 20) item.x = -20;
        if (item.x < -20) item.x = width + 20;
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [effect]);

  if (effect === "NONE" || effect === "CONFETTI") return null;

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none ${scoped ? "absolute" : "fixed"} inset-0 z-10 h-full w-full overflow-hidden`}
    />
  );
};
