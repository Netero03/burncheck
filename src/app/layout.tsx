import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ShapeGridBackground } from "@/components/ShapeGridBackground";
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
  title: {
    default: "BurnCheck by Meterline — LLM API Spend Audit",
    template: "%s — BurnCheck by Meterline",
  },
  description:
    "Estimate monthly LLM API costs from your workloads and compare model and usage options.",
};

interface LayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: LayoutProps) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="relative isolate min-h-full flex flex-col">
        <ShapeGridBackground />
        <div className="relative z-10 flex min-h-full flex-col">{children}</div>
      </body>
    </html>
  );
}
