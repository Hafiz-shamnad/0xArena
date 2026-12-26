import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

import NavbarWrapper from "./components/NavbarWrapper";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"], // headings use the wide cut, like the wordmark
  variable: "--font-archivo",
});

// Only for flag strings, join codes, URLs and countdowns
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "0xArena - CTF Platform",
  description: "Capture The Flag hacking challenges",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${archivo.variable} ${plexMono.variable}`}>
      <body className="font-sans">
        <NavbarWrapper />
        {children}
      </body>
    </html>
  );
}
