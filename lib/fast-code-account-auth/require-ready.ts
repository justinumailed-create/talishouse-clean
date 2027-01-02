import { redirect } from "next/navigation";
import { ACCOUNT_CHANGE_PASSWORD_PATH } from "./constants";
import { readFastCodeAccountSession } from "./session";

/** Owner dashboards stay closed until a temporary password is replaced. */
export async function redirectIfPasswordChangeRequired(): Promise<void> {
  const session = await readFastCodeAccountSession();
  if (session?.mustChangePassword) {
    redirect(ACCOUNT_CHANGE_PASSWORD_PATH);
  }
}
