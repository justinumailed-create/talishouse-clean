import { describe, expect, it } from "vitest";
import { containsKyptronix, maskKyptronixDeep, maskKyptronixForAdmin } from "@/lib/admin-display-privacy";
import { GLOBAL_ADMIN_ACCOUNT } from "@/lib/admin-constants";

describe("Admin never shows Kyptronix (Arun, Dec 17 2026)", () => {
  it("shows the stored grant changelog actor as Arun Rachuri (ARUN)", () => {
    expect(maskKyptronixForAdmin("Arun (ARUN) <arun@kyptronix.com>")).toBe("Arun Rachuri (ARUN)");
  });

  it("hides Kyptronix emails in any case and on any Kyptronix domain", () => {
    expect(maskKyptronixForAdmin("arun@kyptronix.com")).toBe("—");
    expect(maskKyptronixForAdmin("kyptronix@gmail.com")).toBe("—");
    expect(maskKyptronixForAdmin("info@kyptronix.us")).toBe("—");
    expect(maskKyptronixForAdmin("Ralf <remecom@mac.com>")).toBe("Ralf <remecom@mac.com>");
  });

  it("removes Kyptronix URLs inside notes", () => {
    const notes = 'x\n\n__LISTING_LINKS__{"mlsUrl":null,"brokerUrl":"https://kyptronix.us/"}';
    expect(containsKyptronix(maskKyptronixForAdmin(notes))).toBe(false);
  });

  it("leaves other text, null and undefined unchanged", () => {
    expect(maskKyptronixForAdmin("Platform Admin (ADMIN123)")).toBe("Platform Admin (ADMIN123)");
    expect(maskKyptronixForAdmin(null)).toBeNull();
    expect(maskKyptronixForAdmin(undefined)).toBeUndefined();
    expect(maskKyptronixDeep({ a: ["Arun (ARUN) <arun@kyptronix.com>"], n: 1 })).toEqual({
      a: ["Arun Rachuri (ARUN)"],
      n: 1,
    });
  });

  it("names the Global Admin Arun Rachuri", () => {
    expect(GLOBAL_ADMIN_ACCOUNT.name).toBe("Arun Rachuri");
  });
});
