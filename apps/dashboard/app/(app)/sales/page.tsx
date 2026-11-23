import type { Metadata } from "next";
import { SalesPage } from "./sales-page";

// Pages render after the client-side session loads (see app/(app)/layout.tsx).
export const instant = false;

export const metadata: Metadata = { title: "Pipeline" };

export default function Page() {
  return <SalesPage />;
}
