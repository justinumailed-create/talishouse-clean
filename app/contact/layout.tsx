import type { ReactNode } from "react";
import TalisUChrome from "@/components/talisu/TalisUChrome";

/** Same blue Tsplits™ header and footer as the other public pages. */
export default function ContactLayout({ children }: { children: ReactNode }) {
  return <TalisUChrome>{children}</TalisUChrome>;
}
