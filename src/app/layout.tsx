import type { Metadata } from "next";
import { Hanken_Grotesk, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const bodyFace = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-body-face",
  display: "swap",
});

const displayFace = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-display-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Outreach 3D",
  description: "Autonomous B2B outbound: campaigns, first-email testing, replies, and mailbox health.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bodyFace.variable} ${displayFace.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
