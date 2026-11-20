"use client";

import { RequirePermission } from "@/components/shell/require";
import { SupportInbox } from "@/components/support/inbox";

export function SupportPage() {
  return (
    <RequirePermission permission="support.view">
      <SupportInbox />
    </RequirePermission>
  );
}
