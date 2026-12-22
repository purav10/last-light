import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Almendra } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const display = Almendra({ weight: ["700"], subsets: ["latin"], variable: "--font-display" });
const body = Alegreya_Sans({ weight: ["400", "500", "700"], subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Last Light",
  description: "You can't save the village. You can only choose what breaks last.",
};

export const viewport: Viewport = { themeColor: "#cfd8a4" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
