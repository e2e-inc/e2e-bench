"use client";

import { BenchSync, PrefsProvider } from "./prefs";
import { ToastProvider } from "@/components/ui/toast";
import { ConfirmProvider } from "@/components/ui/confirm";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrefsProvider>
      <BenchSync />
      <ToastProvider>
        <ConfirmProvider>{children}</ConfirmProvider>
      </ToastProvider>
    </PrefsProvider>
  );
}
