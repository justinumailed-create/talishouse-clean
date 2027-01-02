import { redirect } from "next/navigation";
import { ACCOUNT_LOGIN_PATH } from "@/lib/fast-code-account-auth/constants";

export default function ClientLoginPage() {
  redirect(ACCOUNT_LOGIN_PATH);
}
