"use client"

import { SETTINGS_NAV } from "@/config/settings-nav"
import { SettingsLayout } from "@/kit/settings/settings-layout"

/** The settings frame with BANAFSHA's sections. A client component, because the section icons are components. */
export function SettingsFrame({ children }: { children: React.ReactNode }) {
  return (
    <SettingsLayout
      groups={SETTINGS_NAV}
      description="Your profile, how BANAFSHA looks and which alerts reach you."
    >
      {children}
    </SettingsLayout>
  )
}
