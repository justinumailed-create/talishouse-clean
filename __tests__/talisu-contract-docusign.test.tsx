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
import {
  contractFieldsText,
  normalizeEffectiveDate,
  normalizeSignatureDate,
  validateContractSignature,
} from "../lib/talispros/mapsite-contract";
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
        unlockToken="test-token"
        onExit={() => {}}
      />
    </LocaleProvider>,
  );

describe("DocuSign-style Service Agreement signing view", () => {
  const html = render();

  it("shows the agreement with fillable tags in place of the client's blanks", () => {
    for (const id of ["clientName", "clientAddress", "property", "printedName", "signature", "init3"]) {
      expect(html).toContain('data-sign-tag="' + id + '"');
    }
    // Section 10 and 11 initials are required too: every blank must be filled (Dec 13).
    expect(html).toContain('data-sign-tag="init10" data-required="true"');
    expect(html).toContain('data-sign-tag="init11" data-required="true"');
    // Six required tags, in document order.
    const order = ["clientName", "clientAddress", "property", "init3", "printedName", "signature"].map((id) =>
      html.indexOf('data-sign-tag="' + id + '"'),
    );
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain("Marketing and Promotional Services Fee");
    expect(html).toContain("Acceptance and Signatures");
  });

  it("makes Fee and Optional services fillable and fixes the Tsplits Inc. lines for Tsplits", () => {
    expect(html).toContain('data-sign-tag="fee"');
    expect(html).toContain('data-sign-tag="optionalServices"');
    expect(html).not.toContain("FEE: ________");
    expect(html).not.toContain("OPTIONAL SERVICES: ________");
    expect(html).toContain('data-testid="pmc-fixed-tsplits-initials-3"');
    expect(html).toContain('data-testid="pmc-fixed-tsplits-signature"');
    expect(html).toContain('data-testid="pmc-fixed-tsplits-date"');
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


  it("makes the effective date and the signature date editable, required fields", () => {
    for (const part of ["day", "month", "year", "signature"]) {
      expect(html).toContain('data-testid="pmc-date-' + part + '"');
      expect(html).toContain('data-sign-tag="date-' + part + '" data-required="true"');
    }
    expect(html).not.toContain('data-testid="pmc-date-chip"');
    // The dates sit before the fields that follow them in the document.
    expect(html.indexOf('data-sign-tag="date-day"')).toBeLessThan(html.indexOf('data-sign-tag="clientName"'));
    expect(html.indexOf('data-sign-tag="date-signature"')).toBeGreaterThan(html.indexOf('data-sign-tag="signature"'));
  });

  it("requires the section 10 and 11 initials and every other client blank", () => {
    expect(html).toContain('data-sign-tag="init10" data-required="true"');
    expect(html).toContain('data-sign-tag="init11" data-required="true"');
    for (const id of ["legalRep", "province", "country"]) {
      expect(html).toContain('data-sign-tag="' + id + '" data-required="true"');
    }
    expect(html).not.toMatch(/_{6,}/);
  });

  it("shows both acknowledgements below the agreement and a Close and exit button", () => {
    expect(html).toContain('data-testid="pmc-contract-acks"');
    expect(html.indexOf('data-testid="pmc-contract-acks"')).toBeGreaterThan(html.indexOf('data-testid="pmc-contract-document"'));
    expect(html).toContain('data-testid="pmc-contract-brokerage-ack"');
    expect(html).toContain('data-testid="pmc-contract-consent"');
    expect(html).toContain('data-testid="pmc-contract-exit"');
    expect(html).toContain("Close and exit");
    const deHtml = render("de");
    expect(deHtml).toContain("Schließen und beenden");
  });

  it("validates edited dates and stores both of them", () => {
    expect(normalizeEffectiveDate("12", "December", "26")).toBe("December 12, 2026");
    expect(normalizeEffectiveDate("3rd", "dec", "26")).toBe("December 3, 2026");
    expect(normalizeEffectiveDate("31", "February", "26")).toBeNull();
    expect(normalizeEffectiveDate("29", "February", "27")).toBeNull();
    expect(normalizeEffectiveDate("29", "February", "28")).toBe("February 29, 2028");
    expect(normalizeEffectiveDate("1", "Smarch", "26")).toBeNull();
    expect(normalizeEffectiveDate("", "December", "26")).toBeNull();
    expect(normalizeEffectiveDate("1", "December", "2026")).toBeNull();
    expect(normalizeSignatureDate("December 12, 2026")).toBe("December 12, 2026");
    expect(normalizeSignatureDate("jan 5 2027")).toBe("January 5, 2027");
    expect(normalizeSignatureDate("February 30, 2026")).toBeNull();
    expect(normalizeSignatureDate("12/12/2026")).toBeNull();
    expect(normalizeSignatureDate("")).toBeNull();
    expect(
      contractFieldsText({ effectiveDate: "January 3, 2027", signatureDate: "January 4, 2027" }),
    ).toBe("Completed by the Client:\nEffective date: January 3, 2027\nClient signature date: January 4, 2027");
  });
});

function de_sign() {
  return de.pmc.contract.sign;
}
