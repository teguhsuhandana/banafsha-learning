import {
  BarChart3Icon,
  CheckSquareIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  UsersIcon,
  BookOpenIcon,
} from "lucide-react"

import { BRAND } from "@/config/brand"
import type { NavGroup, NavLink } from "@/kit/shell/types"

export const NAV: NavGroup[] = [
  {
    items: [
      { title: "Dashboard", href: "/", icon: LayoutDashboardIcon, shortcut: "o" },
      { title: "Latihan Interaktif", href: "/analytics", icon: BarChart3Icon, shortcut: "a" },
    ],
  },
  {
    label: "Manajemen Belajar",
    items: [
      { title: "Data Siswa", href: "/users", icon: UsersIcon, shortcut: "u" },
      { title: "Bank Soal", href: "/tasks", icon: BookOpenIcon, shortcut: "t" },
    ],
  },
]

export const SECONDARY_NAV: NavLink[] = [
  { title: "Pengaturan", href: "/settings", icon: SettingsIcon, shortcut: "s" },
]