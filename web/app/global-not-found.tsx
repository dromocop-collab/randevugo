import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { I18nProvider } from "@/i18n/client";
import { DEFAULT_LOCALE } from "@/i18n/config";
import NotFound, { generateMetadata as notFoundMetadata } from "./[lang]/not-found";
import "./globals.css";

/*
 * Hiçbir rotaya uymayan adresler için markalı 404 (Next 16 global-not-found, next.config experimental.globalNotFound).
 * [lang] düzeninde dynamicParams=false olduğundan /sehir/<bilinmeyen il>, /ilce/... gibi adresler rota eşleşmesinde
 * düşüyor ve [lang]/not-found yerine Next'in markasız 404'ü çıkıyordu. Burası kök düzeni atladığı için html/body,
 * stiller ve yazı tipleri burada; içerik [lang]/not-found ile aynı bileşen (aynı metin, aynı noindex). Durum 404 kalır.
 * Kök parametre yok: dil varsayılan (Türkçe). Tema (açık/koyu) [lang] ile aynı ThemeProvider'dan.
 */
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin", "latin-ext"], display: "swap", preload: false });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin", "latin-ext"], display: "swap", preload: false });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ec" },
    { media: "(prefers-color-scheme: dark)", color: "#081b13" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const meta = await notFoundMetadata();
  return {
    ...meta,
    title: `${String(meta.title)} | SeninRandevun`,
    icons: { icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }], apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }] },
  };
}

export default function GlobalNotFound() {
  return (
    <html lang={DEFAULT_LOCALE} suppressHydrationWarning className={`${jakarta.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <body className="min-h-full">
        <I18nProvider locale={DEFAULT_LOCALE}>
          <ThemeProvider><NotFound /></ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
