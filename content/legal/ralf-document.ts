export type RalfBlock =
  | { kind: "h1"; text: string }
  | { kind: "p"; text: string; strong?: boolean }
  | { kind: "h2"; text: string }
  | { kind: "h3"; text: string }
  | { kind: "letters"; items: string[] }
  | { kind: "bullets"; items: string[] }
  | { kind: "numbers"; items: string[] }
  | { kind: "lines"; items: string[] };

export type RalfLegalDocument = {
  testId: "terms-page" | "privacy-page";
  blocks: RalfBlock[];
};
