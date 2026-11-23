import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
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
