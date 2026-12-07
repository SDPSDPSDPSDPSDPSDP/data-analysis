import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import OverlayScrollbar from "@/components/ui/overlay-scrollbar/OverlayScrollbar";
import { STORAGE_KEY } from "@/lib/darkModeKey";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "@/styles/global/colors.css";
import "@/styles/global/tokens.css";
import "@/styles/global/base.css";
import "@/styles/global/page.css";
import "@/styles/global/buttons.css";
import "@/styles/global/message-page.css";
import "@/styles/nav/nav.css";
import "@/styles/nav/nav-dropdown.css";
import "@/styles/global/code.css";
import "@/styles/global/copy-button.css";
import "@/styles/global/doc-tooltip.css";
import "@/styles/sections/terminal.css";
import "@/styles/sections/skill.css";
import "@/styles/sections/skill-markdown.css";
import "@/styles/sections/examples.css";
import "@/styles/sections/data-table.css";
import "@/styles/sections/more-examples.css";
import "@/styles/sections/home.css";
import "@/styles/chart-modal/chart-modal-motion.css";
import "@/styles/chart-modal/chart-modal.css";
import "@/styles/chart-modal/chart-modal-docs.css";

const futura = localFont({
  src: "../../public/fonts/FuturaND-Medium.woff2",
  variable: "--font-futura",
});

const satoshi = localFont({
  src: [
    { path: "../../public/fonts/Satoshi-Variable.woff2", weight: "300 900", style: "normal" },
    { path: "../../public/fonts/Satoshi-VariableItalic.woff2", weight: "300 900", style: "italic" },
  ],
  variable: "--font-satoshi",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s - ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "./" },
  openGraph: { url: "./", siteName: SITE_NAME, type: "website", locale: "en" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The inline script sets data-theme before hydration, React would otherwise flag the mismatch.
    <html lang="en" className={`${futura.variable} ${satoshi.variable}`} suppressHydrationWarning>
      <head>
        {/* Pyodide and its packages load from jsdelivr once a chart runs; module fetches use CORS. */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        {/* Blocked storage (Safari private mode, sandboxed iframes) throws; dark stays the default then. */}
        <Script id="theme-init" strategy="beforeInteractive">
          {`let saved = null; try { saved = localStorage.getItem("${STORAGE_KEY}"); } catch {} if (saved !== "0") document.documentElement.dataset.theme = "dark"; document.documentElement.dataset.js = "";`}
        </Script>
      </head>
      <body>
        {children}
        <OverlayScrollbar />
      </body>
    </html>
  );
}
