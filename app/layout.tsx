import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClearBrief — AI Text Summarizer",
  description: "Turn long text into clear, useful summaries with AI.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
