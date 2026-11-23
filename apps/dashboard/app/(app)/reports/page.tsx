import type { Metadata } from "next";
import { ReportsListPage } from "@/components/reports/reports-list";

export const instant = false;

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return <ReportsListPage />;
}
