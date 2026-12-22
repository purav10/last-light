import type { Metadata, Viewport } from "next";
import { Barlow, Shrikhand } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const display = Shrikhand({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const body = Barlow({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Last Light",
  description: "You can't save the city. You can only choose what breaks last.",
};

export const viewport: Viewport = { themeColor: "#171d35" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
