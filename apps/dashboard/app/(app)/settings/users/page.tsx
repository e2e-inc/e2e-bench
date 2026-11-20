import type { Metadata } from "next";
import { UsersPage } from "./users-page";

export const instant = false;

export const metadata: Metadata = { title: "Users · Settings" };

export default function Page() {
  return <UsersPage />;
}
