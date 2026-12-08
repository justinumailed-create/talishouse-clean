import RegisterProductCheckout from "@/components/talisu/RegisterProductCheckout";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/register/teb");
}

export default function TEBCheckoutPage() {
  return <RegisterProductCheckout product="teb" />;
}
