import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Playfair_Display,
  Inter,
  Outfit,
  Quicksand,
  Great_Vibes,
  Dancing_Script,
  Cormorant_Garamond,
  Cinzel,
  Montserrat,
  Be_Vietnam_Pro,
} from "next/font/google";
import { LanguageProvider } from "@/context/LanguageContext";
import { AuthProvider } from "@/context/AuthContext";
import { AuthModal } from "@/components/auth/AuthModal";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { AiConsultantWidget } from "@/components/ai/AiConsultantWidget";
import { CookieConsent } from "@/components/shared/CookieConsent";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const quicksand = Quicksand({
  subsets: ["latin", "vietnamese"],
  variable: "--font-quicksand",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin", "vietnamese"],
  weight: ["400"],
  variable: "--font-great-vibes",
  display: "swap",
});

const dancingScript = Dancing_Script({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-dancing-script",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-cinzel",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://cardvite.vn"),
  title: "CardVite | Nền Tảng Thiệp Điện Tử Đa Danh Mục",
  description:
    "Tạo thiệp cưới, sinh nhật, thôi nôi online sang trọng, hiệu ứng phong bì 3D, đa ngôn ngữ Việt - Anh - Trung.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body
        className={`${playfair.variable} ${inter.variable} ${outfit.variable} ${quicksand.variable} ${greatVibes.variable} ${dancingScript.variable} ${cormorant.variable} ${cinzel.variable} ${montserrat.variable} ${beVietnamPro.variable} antialiased`}
      >
        <AuthProvider>
          <LanguageProvider>
            <ErrorBoundary>
              {children}
            </ErrorBoundary>
            <Suspense fallback={null}>
              <AuthModal />
            </Suspense>
            <Suspense fallback={null}>
              <AiConsultantWidget />
            </Suspense>
            <Suspense fallback={null}>
              <CookieConsent />
            </Suspense>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
