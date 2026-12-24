import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Almendra } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const display = Almendra({ weight: ["700"], subsets: ["latin"], variable: "--font-display" });
const body = Alegreya_Sans({ weight: ["400", "500", "700"], subsets: ["latin"], variable: "--font-body" });

const title = "Last Light";
const description = "You can't save the village. You can only choose what breaks last.";

export const metadata: Metadata = {
  metadataBase: new URL("https://last-light-lac.vercel.app"),
  title,
  description,
  openGraph: { title, description, siteName: title, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#cfd8a4" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
