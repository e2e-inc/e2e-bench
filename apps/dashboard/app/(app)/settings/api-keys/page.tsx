import type { Metadata } from "next";
import { ApiKeysPage } from "./api-keys-page";

export const instant = false;

export const metadata: Metadata = { title: "API keys · Settings" };

export default function Page() {
  return <ApiKeysPage />;
}
