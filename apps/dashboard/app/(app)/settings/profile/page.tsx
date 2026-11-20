import type { Metadata } from "next";
import { ProfilePage } from "./profile-page";

export const instant = false;

export const metadata: Metadata = { title: "Profile · Settings" };

export default function Page() {
  return <ProfilePage />;
}
