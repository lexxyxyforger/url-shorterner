import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snip — URL Shortener",
  description: "Persingkat link kamu dengan gaya",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}