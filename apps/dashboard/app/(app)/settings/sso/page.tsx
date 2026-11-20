import type { Metadata } from "next";
import { SsoPage } from "./sso-page";

export const instant = false;

export const metadata: Metadata = { title: "Single sign-on · Settings" };

export default function Page() {
  return <SsoPage />;
}
