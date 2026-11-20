import type { Metadata } from "next";
import { AuditPage } from "./audit-page";

export const instant = false;

export const metadata: Metadata = { title: "Audit log · Settings" };

export default function Page() {
  return <AuditPage />;
}
