import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { adminMetadata } from "@/lib/seo/page-metadata";
import { getAdminSessionAccount, requireAdminPage } from "@/lib/admin-auth";
import { isValidSignatureImage } from "@/lib/talispros/mapsite-contract";
import { getSignedNdaById, loadTebNdaStoredLocation } from "@/lib/talisbooks/teb-nda-server";
import { formatTebNdaLocation } from "@/lib/talisbooks/teb-nda-location";

export const dynamic = "force-dynamic";

const SCRIPT_FONT =
  "'Snell Roundhand','Apple Chancery','Segoe Script','Brush Script MT','Lucida Handwriting',cursive";

export async function generateMetadata() {
  return adminMetadata("Signed NDA");
}

function dash(value: string | null | undefined): string {
  return value?.trim() || "-";
}

export default async function AdminSignedNdaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const account = await getAdminSessionAccount();
  if (account?.access === "agent") redirect("/admin/contracts");

  const { id } = await params;
  const record = await getSignedNdaById(id);
  if (!record) notFound();

  const location = await loadTebNdaStoredLocation({
    id: record.id,
    signedAt: record.signedAt,
    recordPath: record.recordPath,
  });
  const locationLabel = formatTebNdaLocation(location);
  const drawn =
    record.signatureType === "drawn" && isValidSignatureImage(record.signatureImage)
      ? record.signatureImage
      : null;
  const typed = record.signatureText?.trim() || "";

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/contracts" className="text-sm text-[#1E4ED8] underline">
          Back to Contracts
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-neutral-900">Signed NDA</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Complete copy of the signed TEB Non-Disclosure Agreement, including the signature, IP
          address, and IP-based location.
        </p>
      </div>

      <section className="rounded-md border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-900">Agreement</h2>
        <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-6 text-neutral-800">
          {record.contractText}
        </pre>
      </section>

      <section className="rounded-md border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-900">Signature</h2>
        {drawn ? (
          // Signature is a stored PNG data URL from the in-app pad.
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="Signature" src={drawn} className="mt-3 max-h-32 rounded-md border border-neutral-200 bg-white" />
        ) : typed ? (
          <p className="mt-3 text-3xl text-neutral-900" style={{ fontFamily: SCRIPT_FONT }}>
            {typed}
          </p>
        ) : (
          <p className="mt-3 text-sm text-neutral-500">-</p>
        )}
      </section>

      <section className="rounded-md border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-900">Signing details</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-neutral-500">Signer</dt>
          <dd>{record.signerName}</dd>
          <dt className="text-neutral-500">Email</dt>
          <dd>{dash(record.signerEmail)}</dd>
          <dt className="text-neutral-500">TEB</dt>
          <dd className="font-mono">{dash(record.tebSlug)}</dd>
          <dt className="text-neutral-500">FAST Code</dt>
          <dd className="font-mono">{record.fastCode ? record.fastCode.toUpperCase() : "-"}</dd>
          <dt className="text-neutral-500">Date and time</dt>
          <dd>
            {new Date(record.signedAt).toLocaleString("en-CA")} ({record.signedAt} UTC)
          </dd>
          <dt className="text-neutral-500">IP address</dt>
          <dd className="font-mono">{dash(record.ip)}</dd>
          <dt className="text-neutral-500">IP location</dt>
          <dd>{locationLabel || "-"}</dd>
        </dl>
      </section>
    </div>
  );
}
