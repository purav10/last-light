import type { Metadata, Viewport } from "next";
import { Barlow, Lilita_One } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const display = Lilita_One({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const body = Barlow({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Last Light",
  description: "You can't save the village. You can only choose what breaks last.",
};

export const viewport: Viewport = { themeColor: "#38a5d8" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
