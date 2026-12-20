import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Shang Gold | Investor Portal",
  description: "Shang Gold investor portfolio",
  manifest: "/manifest.json",
  icons: { apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Shang Gold" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#0b0a09", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#0b0a09", color: "#f6f0e4" }}>{children}</body>
    </html>
  );
}
