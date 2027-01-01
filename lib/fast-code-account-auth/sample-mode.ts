/**
 * Local sample data for screenshots and tests. Never enabled on Vercel or in
 * production, even if the env flag is set.
 */
export function isFastCodeAuthSampleMode(): boolean {
  if (process.env.VERCEL) return false;
  if (process.env.NODE_ENV === "production") return false;
  return process.env.FAST_CODE_AUTH_SAMPLE === "1";
}
