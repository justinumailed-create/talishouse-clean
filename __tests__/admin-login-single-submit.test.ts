import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(resolve(path), "utf8");

function sliceBetween(source: string, start: string, end: string) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  expect(from).toBeGreaterThanOrEqual(0);
  expect(to).toBeGreaterThan(from);
  return source.slice(from, to);
}

describe("admin FAST code login submits once", () => {
  const form = read("components/admin/AdminLoginForm.tsx");
  const handler = sliceBetween(form, "const handleSubmit", "return (");

  it("locks on the first Continue or Enter submit and ignores later submits", () => {
    expect(form).toContain("const submittingRef = useRef(false)");
    expect(handler).toContain("e.preventDefault()");
    expect(handler).toContain("if (submittingRef.current) return");
    expect(handler.indexOf("if (submittingRef.current) return")).toBeLessThan(
      handler.indexOf("loginAdminWithFastCodeAction"),
    );
    expect(handler).toContain("submittingRef.current = true");
    expect(handler).toContain("setLoading(true)");
    expect(form).toContain('method="post" onSubmit={handleSubmit}');
    expect(form).toContain("disabled={loading}");
    expect(form).toContain('loading ? "Signing in..." : "Continue"');
    expect(form).toContain("aria-busy={loading}");
  });

  it("keeps the original dashboard navigation and stays locked after success", () => {
    const success = sliceBetween(handler, "setAdminSession(result.fastCode)", "} catch {");
    expect(success).toContain('safeAdminLoginNextPath(nextPath) || "/admin/dashboard"');
    expect(success).toContain("router.replace(");
    expect(success).toContain("router.refresh()");
    expect(success.indexOf("router.replace(")).toBeLessThan(
      success.indexOf("router.refresh()"),
    );
    expect(success).not.toContain("unlock()");
    expect(success).not.toContain("setLoading(false)");
    expect(handler).not.toContain("finally");
  });

  it("unlocks after a failed login and keeps the existing error", () => {
    const failure = sliceBetween(handler, "if (!result.ok)", "setAdminSession");
    expect(failure).toContain("setError(result.error)");
    expect(failure).toContain("unlock()");
    expect(form).toContain("Enter your FAST code");
    expect(form).toContain("{error && <p className=\"text-red-500 text-sm text-center font-medium\">{error}</p>}");
  });

  it("shows an error and unlocks when the login action throws", () => {
    const thrown = handler.slice(handler.indexOf("} catch {"));
    expect(thrown).toContain('setError("Could not sign in. Please try again.")');
    expect(thrown).toContain("unlock()");
  });
});

describe("associate admin login submits once", () => {
  const form = read("app/agent/AgentAuthForm.tsx");
  const loginForm = sliceBetween(form, "export function AgentLoginForm", "const PASSWORD_RULES");

  it("locks on the first Sign in or Enter submit and ignores later submits", () => {
    expect(loginForm).toContain("const submittingRef = useRef(false)");
    expect(loginForm).toContain("if (submittingRef.current) return");
    expect(loginForm.indexOf("if (submittingRef.current) return")).toBeLessThan(
      loginForm.indexOf("agentLoginAction"),
    );
    expect(loginForm).toContain("submittingRef.current = true");
    expect(loginForm).toContain("setPending(true)");
    expect(loginForm).toContain("disabled={pending}");
    expect(loginForm).toContain("Signing in…");
  });

  it("keeps the original post-login navigation and stays locked after success", () => {
    const success = sliceBetween(loginForm, "Stay locked until this page unmounts", "} catch {");
    expect(success).toContain("router.replace(result.next)");
    expect(success).toContain("router.refresh()");
    expect(success.indexOf("router.replace(result.next)")).toBeLessThan(
      success.indexOf("router.refresh()"),
    );
    expect(success).not.toContain("unlock()");
  });

  it("unlocks after a failed associate login and keeps the existing error", () => {
    const failure = sliceBetween(loginForm, "if (!result.ok)", "router.replace(result.next)");
    expect(failure).toContain("setError(friendlyLoginError(result.error))");
    expect(failure).toContain("unlock()");
    expect(loginForm).toContain('setError("Could not sign in. Please try again.")');
  });

  it("leaves the associate Sign in button styling unchanged", () => {
    expect(form).toContain(
      "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E4ED8]",
    );
    expect(loginForm).toContain(
      '<button type="submit" disabled={pending} aria-busy={pending} className={`${primaryButton} mt-7`}>',
    );
    expect(loginForm).not.toContain("rounded-md");
  });
});

describe("login lock tests stay on the repo's node setup", () => {
  it("does not add jsdom or change package manifests", () => {
    const pkg = read("package.json");
    expect(pkg).not.toContain("jsdom");
    expect(read("vitest.config.ts")).toContain('environment: "node"');
  });
});
