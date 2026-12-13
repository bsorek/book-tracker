import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Book tracker",
  description: "Track the books you want to read and the ones you have read.",
};

// System fonts: next/font/google downloads fonts at build time, which the offline sandbox blocks.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
