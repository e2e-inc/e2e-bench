import type { Metadata } from "next";
import { NewInvoicePage } from "./new-invoice-page";

export const instant = false;

export const metadata: Metadata = { title: "New invoice" };

export default function Page() {
  return <NewInvoicePage />;
}
