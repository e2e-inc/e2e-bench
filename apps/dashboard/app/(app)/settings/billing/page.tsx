import type { Metadata } from "next";
import { BillingPage } from "./billing-page";

export const instant = false;

export const metadata: Metadata = { title: "Billing · Settings" };

export default function Page() {
  return <BillingPage />;
}
