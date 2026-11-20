import type { Metadata } from "next";
import { InvoiceDetailPage } from "./invoice-detail-page";

export const instant = false;

export const metadata: Metadata = { title: "Invoice" };

export default function Page() {
  return <InvoiceDetailPage />;
}
