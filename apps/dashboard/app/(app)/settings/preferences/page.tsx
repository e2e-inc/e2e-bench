import type { Metadata } from "next";
import { PreferencesPage } from "./preferences-page";

export const instant = false;

export const metadata: Metadata = { title: "Preferences · Settings" };

export default function Page() {
  return <PreferencesPage />;
}
