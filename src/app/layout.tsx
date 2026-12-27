import type { Metadata } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";

import { SiteFooter } from "@/components/site-footer";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "WorkBot", template: "%s | WorkBot" },
  description:
    "An AI assistant and workflow engine for operations, finance and support teams. It is being built to do the routine steps and wait for your sign-off on the ones that matter.",
  // Next.js fills in each page's own title and description.
  openGraph: { type: "website", siteName: "WorkBot", locale: "en_US" },
  twitter: { card: "summary" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
