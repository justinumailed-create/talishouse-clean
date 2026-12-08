import type { ReactNode } from "react";
import TalisUChrome from "@/components/talisu/TalisUChrome";

export default function WebsterVisionLayout({ children }: { children: ReactNode }) {
  return <TalisUChrome>{children}</TalisUChrome>;
}
