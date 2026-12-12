import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/app/talisu/contract/actions", () => ({ signPmcContractAction: vi.fn() }));

import { ContractSigner } from "../components/talisu/pmc/ContractSigner";
import { LocaleProvider } from "../lib/i18n/client";
import {
  SERVICE_AGREEMENT_INTRO,
  SERVICE_AGREEMENT_SIGNED,
  SERVICE_AGREEMENT_VERSION,
} from "../lib/talisu/pmc-legal";
import { contractFieldsText, validateContractSignature } from "../lib/talispros/mapsite-contract";
import { en } from "../lib/i18n/dictionaries/en";
import { de } from "../lib/i18n/dictionaries/de";

const render = (locale: "en" | "de" = "en") =>
  renderToStaticMarkup(
    <LocaleProvider locale={locale}>
      <ContractSigner
        sections={SERVICE_AGREEMENT_SIGNED}
        intro={SERVICE_AGREEMENT_INTRO}
        version={SERVICE_AGREEMENT_VERSION}
        fastCode={null}
      />
    </LocaleProvider>,
  );

describe("DocuSign-style Service Agreement signing view", () => {
  const html = render();

  it("shows the agreement with fillable tags in place of the client's blanks", () => {
    for (const id of ["clientName", "clientAddress", "property", "printedName", "signature", "init3"]) {
      expect(html).toContain('data-sign-tag="' + id + '"');
    }
    // Section 10 and 11 initials are optional tags.
    expect(html).toContain('data-sign-tag="init10" data-required="false"');
    expect(html).toContain('data-sign-tag="init11" data-required="false"');
    // Six required tags, in document order.
    const order = ["clientName", "clientAddress", "property", "init3", "printedName", "signature"].map((id) =>
      html.indexOf('data-sign-tag="' + id + '"'),
    );
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain("Marketing and Promotional Services Fee");
    expect(html).toContain("Acceptance and Signatures");
  });

  it("leaves Fee, Optional services and the Tsplits Inc. lines blank for Tsplits", () => {
    expect(html).toContain("FEE: ________");
    expect(html).toContain("OPTIONAL SERVICES: ________");
    expect(html).toContain("Tsplits Inc. Initials: ____");
    expect(html).toContain("Authorizing Representative: Ralf P. Meyer, CEO");
  });

  it("has the top bar and no left rail, agent pill, or old fields", () => {
    expect(html).toContain('data-testid="pmc-contract-bar"');
    expect(html).toContain(en.pmc.contract.sign.barHint);
    expect(html).toContain(">" + en.pmc.contract.sign.start + "<");
    expect(html).toContain(">" + en.pmc.contract.sign.finish + "<");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*data-testid="pmc-contract-finish"/);
    expect(html).not.toContain("Authorised by agent");
    expect(html).not.toContain("Use a different agent code");
    expect(html).not.toContain("FAST Code");
    expect(html).not.toContain("Draw signature");
    expect(html).not.toContain("Authorized Representative (full name)");
  });

  it("renders in German and keeps copy free of em dashes and dev notes", () => {
    const de = render("de");
    expect(de).toContain("Lesen Sie den Vertrag");
    for (const dict of [en.pmc.contract.sign, de_sign()]) {
      for (const value of Object.values(dict)) {
        expect(value).not.toContain("\u2014");
        expect(value).not.toMatch(/PLACEHOLDER|TODO|TBD/);
      }
    }
    expect(Object.keys(de_sign())).toEqual(Object.keys(en.pmc.contract.sign));
  });

  it("validates without a FAST Code and records the filled fields", () => {
    const base = {
      signerName: "Jordan Meyer",
      signatureType: "typed" as const,
      signatureText: "Jordan Meyer",
      notABrokerage: true,
      consent: true,
    };
    expect(validateContractSignature(base)).toBeNull();
    expect(validateContractSignature({ ...base, fastCode: "" })).toBeNull();
    expect(validateContractSignature({ ...base, fastCode: "bad code!" })).toBe("needFastCode");
    expect(validateContractSignature({ ...base, consent: false })).toBe("needConsent");
    expect(contractFieldsText(null)).toBe("");
    expect(contractFieldsText({ clientName: "  A   B  ", initials: "AB" })).toBe(
      "Completed by the Client:\nClient / Property Owner name: A B\nClient initials: AB",
    );
  });
});

function de_sign() {
  return de.pmc.contract.sign;
}
