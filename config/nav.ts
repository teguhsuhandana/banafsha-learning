import {
  BarChart3Icon,
  BookOpenIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  UsersIcon,
  LibraryIcon,
  HistoryIcon,
  SparklesIcon,
  PrinterIcon,
  FileTextIcon,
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
    label: "Menu Belajar",
    items: [
      { title: "Katalog Keterampilan", href: "/skills", icon: LibraryIcon, shortcut: "k" }, 
      { title: "Bank Soal", href: "/tasks", icon: BookOpenIcon, shortcut: "t" },
      { title: "Profil Siswa", href: "/users", icon: UsersIcon, shortcut: "u" },
      { title: "Riwayat Belajar", href: "/history", icon: HistoryIcon, shortcut: "h" }, 
      { title: "Laporan Orang Tua", href: "/report", icon: FileTextIcon, shortcut: "r" },
      { title: "Buat Soal Baru", href: "/generator", icon: SparklesIcon, shortcut: "g" },
      { title: "Cetak Lembar Soal", href: "/print", icon: PrinterIcon, shortcut: "p" },
    ],
  },
]

export const SECONDARY_NAV: NavLink[] = [
  { title: "Pengaturan", href: "/settings", icon: SettingsIcon, shortcut: "s" },
]
