import { ParentGate } from "@/components/kid/parent-gate";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ParentGate>{children}</ParentGate>;
}
