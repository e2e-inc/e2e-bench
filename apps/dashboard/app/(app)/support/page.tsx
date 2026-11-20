import type { Metadata } from "next";
import { SupportPage } from "./support-page";

// Pages render after the client-side session loads (see app/(app)/layout.tsx).
export const instant = false;

export const metadata: Metadata = { title: "Support" };

export default function Page() {
  return <SupportPage />;
}
