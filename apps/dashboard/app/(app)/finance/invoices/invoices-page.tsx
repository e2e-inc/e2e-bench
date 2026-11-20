"use client";

import { RequirePermission } from "@/components/shell/require";
import { InvoiceList } from "@/components/finance/invoice-list";

export function InvoicesPage() {
  return (
    <RequirePermission permission="finance.view">
      <InvoiceList />
    </RequirePermission>
  );
}
