import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { opinlyConfig } from "@opinly/next";
import { blogPath } from "@opinly/shared";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(opinlyConfig.siteUrl),
  title: opinlyConfig.siteName,
  description: "A demo blog rendering posts from Opinly through the Opinly SDK.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {process.env.OPINLY_SHOW_DRAFT === "true" ? (
          <p role="status" className="bg-amber-300 px-4 py-2 text-center text-sm font-medium text-amber-950">
            Preview: showing unpublished drafts. This deployment is not the live site.
          </p>
        ) : null}
        <header className="border-b border-neutral-200 dark:border-neutral-800">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4">
            <Link href={blogPath(opinlyConfig)} className="font-semibold tracking-tight">
              {opinlyConfig.siteName}
            </Link>
            <a href={blogPath(opinlyConfig, "rss.xml")} className="text-sm text-neutral-500 hover:underline">
              RSS
            </a>
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">{children}</main>
        <footer className="border-t border-neutral-200 dark:border-neutral-800">
          <p className="mx-auto max-w-3xl px-4 py-6 text-sm text-neutral-500">
            Posts are written in Opinly and rendered here with the Opinly SDK.
          </p>
        </footer>
      </body>
    </html>
  );
}
