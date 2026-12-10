"use client"

import { SITE } from "@/config/site"
import { AppShell } from "@/kit/shell/app-shell"

/** Bingkai aplikasi: menu samping dan judul halaman saja (tanpa pencarian, notifikasi, atau data contoh). */
export function BANAFSHAShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShell config={SITE} badges={{}}>
      {children}
    </AppShell>
  )
}
