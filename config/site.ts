import { BRAND } from "@/config/brand"
import type { ShellConfig } from "@/kit/shell/types"

import { NAV, SECONDARY_NAV } from "./nav"

/** The shell around every dashboard page. The name and mark come from config/brand.ts. */
export const SITE: ShellConfig = {
  brand: { name: BRAND.name, logo: BRAND.mark },
  nav: NAV,
  secondary: SECONDARY_NAV,
  workspaces: [
    { id: "production", name: BRAND.name, description: "Learning Centre", logo: BRAND.mark },
  ],
  workspaceLabels: { group: "Workspaces", add: "Add workspace" },
  user: { name: "Banafsha", email: "banafsha@sekolah.id" },
}