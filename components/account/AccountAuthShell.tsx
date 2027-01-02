import type { ReactNode } from "react";
import AdminLoginSplitPhoto from "@/components/admin/AdminLoginSplitPhoto";
import { isFastCodeAuthSampleMode } from "@/lib/fast-code-account-auth/sample-mode";

/** Same split layout as /admin/login and /contact. */
export default function AccountAuthShell({
  photoAlt,
  children,
  testId,
}: {
  photoAlt: string;
  children: ReactNode;
  testId: string;
}) {
  return (
    <div
      className="talis-discuss-surface text-[#1d1d1f] antialiased"
      style={{ minHeight: "calc(100dvh - 68px)" }}
      data-testid={testId}
    >
      {isFastCodeAuthSampleMode() ? (
        <p className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900" data-testid="sample-data-banner">
          Sample data for local screenshots. FAST Code RM22.
        </p>
      ) : null}
      <article className="grid w-full lg:grid-cols-2">
        <AdminLoginSplitPhoto alt={photoAlt} />
        <div className="min-w-0 px-6 pb-24 pt-12 sm:px-10 sm:pt-16 lg:px-14 lg:pb-28 lg:pt-20">
          <div className="mx-auto w-full max-w-[560px]" style={{ maxWidth: 560 }}>
            {children}
          </div>
        </div>
      </article>
    </div>
  );
}
