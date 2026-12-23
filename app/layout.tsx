import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "M5Stack",
  description: "Der Kameramonitor im Browser",
  appleWebApp: { capable: true, title: "M5Stack", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#2f5d7c", viewportFit: "cover" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="de"><body>{children}</body></html>;
}
