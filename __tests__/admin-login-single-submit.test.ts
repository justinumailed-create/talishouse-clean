import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { de } from "../lib/i18n/dictionaries/de";
import { en } from "../lib/i18n/dictionaries/en";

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
    expect(form).toContain("loading ? copy.signingIn : copy.continue");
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
    expect(form).toContain("setError(copy.emptyError)");
    expect(en.adminLogin.emptyError).toBe("Enter your FAST code");
    expect(form).toContain("{error ? (");
    expect(form).toContain("{error}");
  });

  it("does not show an associate sign-in link on the admin login form", () => {
    expect(form).not.toContain("Associate?");
    expect(form).not.toContain("Sign in with your login ID");
    expect(form).not.toContain('href="/associate"');
    expect(form).not.toContain("Back to Tsplits™");
    expect(form).toContain("{copy.title}");
    expect(en.adminLogin.title).toBe("Admin Login");
  });

  it("shows an error and unlocks when the login action throws", () => {
    const thrown = handler.slice(handler.indexOf("} catch {"));
    expect(thrown).toContain("setError(copy.failedError)");
    expect(en.adminLogin.failedError).toBe("Could not sign in. Please try again.");
    expect(thrown).toContain("unlock()");
  });

  it("uses the public Tsplits shell and EN / DE login copy", () => {
    const layout = read("app/admin/login/layout.tsx");
    const page = read("app/admin/login/page.tsx");
    const contactPhoto = read("components/talispros/ContactSplitPhoto.tsx");
    const loginPhoto = read("components/admin/AdminLoginSplitPhoto.tsx");
    const contact = read("app/contact/page.tsx");
    expect(layout).toContain("TalisUChrome");
    expect(page).toContain("talis-discuss-surface");
    expect(page).toContain("style={{ maxWidth: 560 }}");
    expect(page).toContain("grid w-full lg:grid-cols-2");
    expect(page).toContain("AdminLoginSplitPhoto");
    expect(page).not.toContain("ContactSplitPhoto");
    expect(contact).toContain("ContactSplitPhoto");
    expect(contactPhoto).toContain("ASSISTANT_PERSONAS.webster.portraitSrc");
    expect(contactPhoto).toContain("object-cover object-[center_18%]");
    expect(loginPhoto).toContain("/admin-login/tsplits-balloons-portrait.jpg");
    expect(loginPhoto).not.toContain("talisall-balloons-portrait.jpg");
    expect(loginPhoto).toContain("object-contain object-center");
    expect(loginPhoto).toContain("aspect-[3/4]");
    expect(loginPhoto).toContain("lg:h-[calc(100dvh-68px)]");
    expect(loginPhoto).not.toContain("object-cover");
    expect(en.adminLogin.photoAlt).toBe("Tsplits™ hot air balloons");
    expect(de.adminLogin.photoAlt).toBe("Tsplits™ Heissluftballons");
    expect(form).toContain("tsplits-btn tsplits-btn-blue");
    expect(form).toContain("rounded-md");
    expect(form).not.toContain("btn-primary");
    expect(form).toContain("SecretTextField");
    expect(form).toContain("loginAdminWithFastCodeAction(fastCode.trim())");
    expect(en.adminLogin.title).toBe("Admin Login");
    expect(de.adminLogin.title).toBe("Admin-Anmeldung");
    expect(en.adminLogin.continue).toBe("Continue");
    expect(de.adminLogin.continue).toBe("Weiter");
    for (const value of Object.values(en.adminLogin)) {
      expect(value).not.toContain("\u2014");
    }
    for (const value of Object.values(de.adminLogin)) {
      expect(value).not.toContain("\u2014");
    }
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
