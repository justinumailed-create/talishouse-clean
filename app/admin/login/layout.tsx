import type { Metadata } from "next";
import type { ReactNode } from "react";
import TalisUChrome from "@/components/talisu/TalisUChrome";
import { ADMIN_LOGIN_METADATA } from "@/lib/admin-seo";

export const metadata: Metadata = ADMIN_LOGIN_METADATA;
export const dynamic = "force-dynamic";

/** Same blue Tsplits™ header and footer as /contact and the other public pages. */
export default function AdminLoginLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <TalisUChrome>{children}</TalisUChrome>;
}
