import type { Metadata, Viewport } from "next";
import { BottomNav } from "@/components/shell/BottomNav";
import { ServiceWorkerRegistrar } from "@/components/shell/ServiceWorkerRegistrar";
import { TopBar } from "@/components/shell/TopBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shobha's Kitchen",
  description:
    "Mobile-first kitchen operations, POS, Udhar, and payroll PWA for Shobha's Kitchen.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Shobha's Kitchen",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#15803d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-stone-100 text-stone-900">
        <TopBar />
        <main className="mx-auto max-w-3xl px-4 pt-4 pb-24">{children}</main>
        <BottomNav />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
