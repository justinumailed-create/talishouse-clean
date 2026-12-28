/** @vitest-environment jsdom */

import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
const refresh = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh, push }),
}));

const loginAdminWithFastCodeAction = vi.fn();
vi.mock("@/app/admin/actions", () => ({
  loginAdminWithFastCodeAction: (...args: unknown[]) => loginAdminWithFastCodeAction(...args),
}));

const agentLoginAction = vi.fn();
vi.mock("@/app/agent/actions", () => ({
  agentLoginAction: (...args: unknown[]) => agentLoginAction(...args),
  agentChangePasswordAction: vi.fn(),
}));

import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { AgentLoginForm } from "@/app/agent/AgentAuthForm";
import { LocaleProvider } from "@/lib/i18n/client";

const DUMMY_CODE = "dummy-entry";
const DUMMY_LOGIN_ID = "associate.demo";
const DUMMY_PASSWORD = "dummy-password";

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("admin FAST code login submits once", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    replace.mockReset();
    refresh.mockReset();
    push.mockReset();
    loginAdminWithFastCodeAction.mockReset();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function render(ui: ReactElement) {
    await act(async () => {
      root.render(<LocaleProvider locale="en">{ui}</LocaleProvider>);
    });
  }

  function codeInput() {
    return container.querySelector('[data-testid="admin-fast-code"]') as HTMLInputElement;
  }

  function continueButton() {
    return container.querySelector('[data-testid="admin-login-continue"]') as HTMLButtonElement;
  }

  function form() {
    return container.querySelector("form") as HTMLFormElement;
  }

  async function fillCode() {
    await act(async () => {
      setInputValue(codeInput(), DUMMY_CODE);
    });
  }

  it("sends one login when Continue is clicked repeatedly", async () => {
    const pending = deferred<{ ok: false; error: string }>();
    loginAdminWithFastCodeAction.mockReturnValue(pending.promise);

    await render(<AdminLoginForm />);
    await fillCode();

    await act(async () => {
      continueButton().click();
      continueButton().click();
      continueButton().click();
      form().requestSubmit();
    });

    expect(loginAdminWithFastCodeAction).toHaveBeenCalledTimes(1);
    expect(continueButton().disabled).toBe(true);
    expect(continueButton().textContent).toBe("Signing in...");
    expect(continueButton().getAttribute("aria-busy")).toBe("true");

    await act(async () => {
      pending.resolve({ ok: false, error: "Invalid FAST code" });
    });
  });

  it("sends one login when Enter is pressed repeatedly in the code field", async () => {
    const pending = deferred<{ ok: false; error: string }>();
    loginAdminWithFastCodeAction.mockReturnValue(pending.promise);

    await render(<AdminLoginForm />);
    await fillCode();

    await act(async () => {
      codeInput().focus();
      form().requestSubmit();
      form().requestSubmit();
      continueButton().click();
    });

    expect(loginAdminWithFastCodeAction).toHaveBeenCalledTimes(1);
    expect(continueButton().disabled).toBe(true);

    await act(async () => {
      pending.resolve({ ok: false, error: "Invalid FAST code" });
    });
  });

  it("keeps Continue locked after a successful login until navigation finishes", async () => {
    loginAdminWithFastCodeAction.mockResolvedValue({
      ok: true,
      fastCode: "TEST",
      name: "Test Admin",
      isGlobalAdmin: true,
    });

    await render(<AdminLoginForm />);
    await fillCode();

    await act(async () => {
      continueButton().click();
    });

    expect(loginAdminWithFastCodeAction).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/admin/dashboard");
    expect(refresh).not.toHaveBeenCalled();
    expect(continueButton().disabled).toBe(true);
    expect(continueButton().textContent).toBe("Signing in...");

    await act(async () => {
      continueButton().click();
      form().requestSubmit();
    });

    expect(loginAdminWithFastCodeAction).toHaveBeenCalledTimes(1);
    expect(continueButton().disabled).toBe(true);
  });

  it("unlocks Continue after a failed login and keeps the error", async () => {
    loginAdminWithFastCodeAction.mockResolvedValue({
      ok: false,
      error: "Invalid FAST code",
    });

    await render(<AdminLoginForm />);
    await fillCode();

    await act(async () => {
      continueButton().click();
    });

    expect(container.textContent).toContain("Invalid FAST code");
    expect(continueButton().disabled).toBe(false);
    expect(continueButton().textContent).toBe("Continue");

    loginAdminWithFastCodeAction.mockResolvedValue({
      ok: false,
      error: "Invalid FAST code",
    });

    await act(async () => {
      continueButton().click();
    });

    expect(loginAdminWithFastCodeAction).toHaveBeenCalledTimes(2);
  });
});

describe("associate admin login submits once", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    replace.mockReset();
    refresh.mockReset();
    agentLoginAction.mockReset();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function render() {
    await act(async () => {
      root.render(
        <LocaleProvider locale="en">
          <AgentLoginForm />
        </LocaleProvider>,
      );
    });
  }

  function loginIdInput() {
    return container.querySelector('input[name="username"]') as HTMLInputElement;
  }

  function passwordInput() {
    return container.querySelector('input[name="password"]') as HTMLInputElement;
  }

  function submitButton() {
    return container.querySelector('[data-testid="associate-login-submit"]') as HTMLButtonElement;
  }

  function form() {
    return container.querySelector("form") as HTMLFormElement;
  }

  async function fillCredentials() {
    await act(async () => {
      setInputValue(loginIdInput(), DUMMY_LOGIN_ID);
      setInputValue(passwordInput(), DUMMY_PASSWORD);
    });
  }

  it("sends one associate login when Sign in is clicked or Enter is pressed repeatedly", async () => {
    const pending = deferred<{ ok: false; error: string }>();
    agentLoginAction.mockReturnValue(pending.promise);

    await render();
    await fillCredentials();

    await act(async () => {
      submitButton().click();
      submitButton().click();
      form().requestSubmit();
    });

    expect(agentLoginAction).toHaveBeenCalledTimes(1);
    expect(submitButton().disabled).toBe(true);
    expect(submitButton().textContent).toContain("Signing in...");

    await act(async () => {
      pending.resolve({ ok: false, error: "Invalid login ID or password." });
    });
  });

  it("keeps Sign in locked after success and unlocks after failure", async () => {
    agentLoginAction.mockResolvedValue({ ok: true, next: "/admin/agent" });

    await render();
    await fillCredentials();

    await act(async () => {
      submitButton().click();
    });

    expect(replace).toHaveBeenCalledWith("/admin/agent");
    expect(submitButton().disabled).toBe(true);

    await act(async () => {
      submitButton().click();
      form().requestSubmit();
    });
    expect(agentLoginAction).toHaveBeenCalledTimes(1);

    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    agentLoginAction.mockReset();
    agentLoginAction.mockResolvedValue({ ok: false, error: "Invalid login ID or password." });

    await render();
    await fillCredentials();

    await act(async () => {
      submitButton().click();
    });

    expect(container.textContent).toContain("Invalid login ID or password.");
    expect(submitButton().disabled).toBe(false);
    expect(submitButton().textContent).toContain("Sign in");
  });
});
