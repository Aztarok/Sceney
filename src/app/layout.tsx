import type { Metadata } from "next";
import "./globals.css";
import "./landing.css";
import "./auth.css";

// Every HTML response needs the fresh script nonce supplied by the proxy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Sceney | Every clip. Right on cue.", template: "%s | Sceney" },
  description:
    "Arrange videos, play them in sequence, and jump between clips with your keyboard.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
