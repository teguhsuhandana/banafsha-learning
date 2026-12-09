import type { Metadata } from "next"

import { LandingPage } from "@/features/landing/landing-page"

export const metadata: Metadata = {
  title: "BANAFSHA: subscription analytics",
  description: "Frontier, the SaaS landing page that ships with BANAFSHA, shown selling BANAFSHA, a fictional subscription analytics product.",
}

export default function Page() {
  return <LandingPage />
}
