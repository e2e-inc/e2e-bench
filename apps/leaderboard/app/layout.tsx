import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "e2e bench",
  description: "How well AI models test a real web app: score, cost and time for agents that drive a browser with e2e.",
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
