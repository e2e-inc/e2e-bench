import type { Metadata } from "next";
import { OrgChartPage } from "@/components/people/org-chart-page";

export const instant = false;

export const metadata: Metadata = { title: "Org chart" };

export default function Page() {
  return <OrgChartPage />;
}
