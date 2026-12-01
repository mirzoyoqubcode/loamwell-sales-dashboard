import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ThemeSync } from "@/lib/theme";
import { THEME_INIT_SCRIPT } from "@/lib/theme-script";
import "./globals.css";

const uiFont = localFont({
  src: "../node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wdth-normal.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-ui",
  display: "swap",
});

const headingFont = localFont({
  src: "../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-heading",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Loamwell Admin",
    template: "%s | Loamwell Admin",
  },
  description:
    "Sales dashboard for a fictional home and lifestyle shop. Portfolio demo with generated data, built with Next.js, TypeScript, Tailwind CSS and Recharts.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef1ed" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1211" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${uiFont.variable} ${headingFont.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
