import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DM_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "MemGit cockpit: Acme Corp finance agent",
  description:
    "Cryptographic provenance, blame tracing, and surgical rollback for AI agent memory.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${instrument.variable} ${dmMono.variable} h-full antialiased`}
    >
      <head>
        {/* The saved theme (shared with the landing page), else the OS preference, before first paint. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.dataset.theme=localStorage.getItem("memgit-theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")}catch(e){document.documentElement.dataset.theme="dark"}`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-canvas text-primary">
        {children}
      </body>
    </html>
  );
}
