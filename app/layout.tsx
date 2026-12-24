import type { Metadata, Viewport } from "next";
import { Noto_Sans_Devanagari, Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ApnaPan — Apno ke liye, har din.",
  description:
    "A private personal assistant to remember the people you love, keep your promises, and show up.",
};

export const viewport: Viewport = {
  themeColor: "#F3EEE4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${nunito.variable} ${devanagari.variable}`}>
      <body className="min-h-screen bg-cream font-sans text-ink antialiased selection:bg-leafsoft selection:text-leaf">
        {children}
      </body>
    </html>
  );
}
