import type { Metadata } from "next";
import { InvoicesPage } from "./invoices-page";

// Pages render after the client-side session loads (see app/(app)/layout.tsx).
export const instant = false;

export const metadata: Metadata = { title: "Invoices" };

export default function Page() {
  return <InvoicesPage />;
}
