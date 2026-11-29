import type { Metadata, Viewport } from "next";
import { PUBLIC_URL } from "@/lib/base-path";
import "./globals.css";

export const metadata: Metadata = {
  // Readers reach the page at e2e.com/bench, whichever host serves it.
  alternates: { canonical: PUBLIC_URL },
  title: "e2e bench",
  description: "A benchmark for AI models on browser tests with and without bugs. Compare accuracy, cost, and speed with e2e bench.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "rgb(0, 0, 0)",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
