/**
 * Service Agreement (PMC PDF Appendix A) and Privacy Policy (Appendix B),
 * transcribed from Ralf's PMC PDF (2026-10-14).
 *
 * - Contract page: full Service Agreement (sections 1–12) + Acceptance.
 * - Terms of Service page: the Service Agreement minus section 12
 *   (Governing Law), as Arun requested.
 * - Fee amounts are shown in CAD (the PDF used a bare "$").
 */

export type LegalBlock = string | { list: string[] } | { lettered: string[] };
export type LegalSection = {
  /** Section number; omitted for unnumbered sections (e.g. Deliverables). */
  n?: number;
  /** Anchor id when there is no number. */
  id?: string;
  title: string;
  blocks: LegalBlock[];
  /** Shown as a badge next to the title (e.g. draft notice). */
  draft?: string;
};

export function legalSectionId(s: LegalSection): string {
  return s.n != null ? `section-${s.n}` : s.id ?? s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/**
 * Version of the Service Agreement text that gets signed. Each signature
 * stores its own full text snapshot + SHA-256, so older signed records stay
 * valid when the text changes; bump this whenever the signed text changes.
 */
export const SERVICE_AGREEMENT_VERSION = "2026-12-12 (Global Digital Media Marketing Agreement)";

export const DELIVERABLES_DRAFT_LABEL = "Draft — pending Ralf’s approval";

/**
 * Deliverables — drafted only from the PMC PDF pitch (pages 1–6). Marketing
 * tools only; no new guarantees. ToS variant has no fees; the contract
 * variant references the section 7 fee schedule in CAD.
 */
export function deliverablesSection(variant: "tos" | "contract"): LegalSection {
  const items = [
    "Mapsite presence: a presence on a proprietary Tsplits™ Mapsite for the Customer’s account, on which the Customer can place PINs (Place of Interest Nodes).",
    "PIN flags: when selected, a PIN opens a flag revealing URL, RES, TEB and TTV links. URL can be a document repository or an outside location where anything can be linked. RES, if entered, leads to that listing on real estate sites, MLS®, a brokerage site or any other traditional site.",
    "TEB (Talis eBook): Provider’s proprietary means to generate flip-books from PDF quickly and easily.",
    "Auto-syndication: PINs from Tsplits™ Mapsites are auto-syndicated to the publications listed in the Media Directory, in cycles of 10 days on and 3 days off to keep listings fresh. The Media Directory lists outlets in which Provider either already has automatic exposure or is in negotiations, and may change over time.",
    "TTV (Talis TV) — optional extra at additional cost: Provider’s in-house online TV station, which requires set-up at additional cost. If selected, Provider acts as the Customer’s production department, generating content from source material the Customer provides (such as photography, audio and video) for formats such as virtual open houses, virtual walk-throughs, infomercials and green screen talk shows.",
    "Account types: Root Account, Derivative Account (subordinate agent listings under a Root Account), FSBO Account and Adpro Account. The deliverables available depend on the Customer’s account type.",
  ];
  if (variant === "contract") {
    items.push(
      "Fees: deliverables are provided against the fees for the Customer’s account type set out in section 7 (Fees and Payment Schedule), in CAD — Root Account CAD 1,000 annually or CAD 100 monthly; Derivative Account CAD 200 annually or CAD 100 monthly, pin CAD 7 weekly; FSBO Account CAD 1,000 annually or CAD 100 monthly; Adpro Account CAD 1,000 annually or CAD 100 monthly. TTV set-up is charged separately.",
    );
  }
  return {
    id: "deliverables",
    title: "Deliverables",
    draft: DELIVERABLES_DRAFT_LABEL,
    blocks: [
      "Subject to this Agreement and the Customer’s account type, the Services include the following deliverables:",
      { list: items },
      "These deliverables are marketing tools only. Nothing in this section guarantees any visibility, placement, reach, traffic, leads or transactions; sections 3 to 5 apply.",
    ],
  };
}

const FORM_LINE = "________________________________________________________________";
const SHORT_LINE = "____________________";

export const SERVICE_AGREEMENT_INTRO =
  "Tsplits Inc. WWW.TSPLITS.COM. Global Digital Media Marketing & Promotional Services Agreement. Real Estate Asset Marketing: International Distribution.";

export const SERVICE_AGREEMENT: LegalSection[] = [
  {
    n: 1,
    title: "Services",
    blocks: [
      "Provider operates an online software-as-a-service platform (“Platform”) that uses interactive maps, geographic information, digital content, and related tools to promote real estate properties, developments, businesses, and related services.",
      "Provider grants Customer a limited, non-exclusive, non-transferable right to access and use the Platform for its intended marketing purposes, subject to this Agreement.",
    ],
  },
  {
    n: 2,
    title: "Customer Responsibilities",
    blocks: [
      "Customer is solely responsible for all information, listings, photographs, videos, descriptions, links, logos, trademarks, advertisements, and other materials submitted to, uploaded to, or displayed through the Platform (“Customer Content”).",
      "Customer represents and warrants that:",
      {
        list: [
          "Customer has all necessary rights, permissions, and authorizations to publish its Customer Content.",
          "All submitted information is accurate and not misleading to the best of Customer’s knowledge.",
          "Customer Content complies with applicable laws, regulations, advertising standards, real estate licensing requirements, and third-party intellectual property rights.",
          "Customer will promptly correct or remove inaccurate, unauthorized, unlawful, or outdated content.",
        ],
      },
      "Customer is responsible for obtaining any necessary consent from property owners, listing agents, image owners, and other relevant parties.",
    ],
  },
  {
    n: 3,
    title: "Platform Role and No Endorsement",
    blocks: [
      "The Platform is a technology and marketing service only. Provider does not act as a real estate broker, agent, property manager, appraiser, legal adviser, or transaction intermediary by providing the Services.",
      "The display of a property, listing, business, product, service, advertisement, link, or other content does not constitute an endorsement, verification, recommendation, or guarantee by Provider.",
      "Unless expressly agreed in writing, Provider does not independently verify property ownership, listing authority, measurements, pricing, availability, property condition, legal status, investment performance, or the accuracy of information supplied by Customer or third parties.",
    ],
  },
  {
    n: 4,
    title: "Disclaimer of Warranties",
    blocks: [
      "To the maximum extent permitted by applicable law, the Platform and Services are provided on an “as is” and “as available” basis.",
      "Provider makes no express or implied warranty regarding:",
      {
        list: [
          "The accuracy, completeness, currency, legality, or reliability of any listing, map, data, or content.",
          "The visibility, placement, reach, impressions, engagement, leads, or commercial results of any marketing material.",
          "The uninterrupted availability, security, compatibility, or error-free operation of the Platform.",
          "The suitability of any property, product, service, listing, or other content displayed through the Platform.",
        ],
      },
      "Customer acknowledges that online mapping, geographic information, third-party data, internet connectivity, and external services may be inaccurate, unavailable, or subject to change.",
      "Customer furthermore acknowledges that Provider does not guarantee that any property, listing, product, advertisement, or other content will be displayed, remain available, receive traffic, generate leads, or result in a transaction as a result of being listed, pinned, featured or promoted.",
    ],
  },
  {
    n: 5,
    title: "Limitation of Liability and Content Exposure",
    blocks: [
      "To the maximum extent permitted by applicable law, Provider shall not be liable for any loss, damage, claim, cost, or expense arising from or relating to:",
      {
        lettered: [
          "The publication, display, distribution, visibility, ranking, promotion, omission, or removal of any property, product, service, listing, advertisement, or other content through the Platform.",
          "Any inaccurate, incomplete, outdated, misleading, unauthorized, defamatory, infringing, unlawful, or otherwise objectionable content supplied by Customer or any third party.",
          "Any reliance on information, representations, photographs, maps, descriptions, pricing, availability, or other material displayed through the Platform.",
          "Any property transaction, investment decision, negotiation, contract, dispute, or interaction between Customer and a prospective buyer, seller, tenant, landlord, agent, developer, advertiser, or other third party.",
          "Any loss of data, business opportunities, revenue, profits, goodwill, leads, anticipated savings, or business interruption.",
          "Any interruption, outage, technical failure, cyber incident, third-party service failure, or unauthorized access, except to the extent liability cannot lawfully be excluded.",
        ],
      },
      "To the maximum extent permitted by law, Provider shall not be liable for indirect, incidental, special, consequential, exemplary, or punitive damages, or for loss of profits, revenue, business, or opportunity, whether arising in contract, tort (including negligence), statute, or otherwise.",
      "Aggregate Liability Cap. To the maximum extent permitted by applicable law, Provider’s total aggregate liability arising out of or relating to this Agreement or the Services shall not exceed the fees paid or payable by Customer to Provider for the Services during the twelve (12) months immediately preceding the event giving rise to the claim.",
      "The exclusions and limitations in this section apply regardless of the legal basis of the claim, subject to any liability that cannot lawfully be excluded or limited.",
    ],
  },
  {
    n: 6,
    title: "Indemnification",
    blocks: [
      "To the extent permitted by applicable law, Customer shall indemnify and hold harmless Provider and its officers, employees, and contractors against third-party claims, liabilities, damages, and reasonable legal expenses arising from:",
      {
        list: [
          "Customer Content or materials supplied by Customer.",
          "Customer’s breach of this Agreement or applicable law.",
          "Customer’s infringement of third-party rights.",
          "Customer’s representations, advertisements, listings, or dealings with third parties.",
        ],
      },
      "This obligation does not apply to the extent a claim results from Provider’s own wrongful conduct or other circumstances for which Customer cannot lawfully be required to provide indemnification.",
    ],
  },
  {
    n: 7,
    title: "Fees and Payment Schedule",
    blocks: [
      "Customer shall pay the subscription fees and any applicable charges agreed in the applicable order form, subscription plan, or written quotation.",
      "Fees are payable in advance and non-refundable to the extent permitted by law.",
      "Fee Schedule (all amounts in CAD):",
      {
        list: [
          "Root Account: CAD 1,000 annually; CAD 100 monthly*.",
          "Derivative Account: CAD 200 annually; CAD 100 monthly; pin: CAD 7 weekly* **.",
          "FSBO Account: CAD 1,000 annually; CAD 100 monthly*.",
          "Adpro Account: CAD 1,000 annually; CAD 100 monthly*.",
        ],
      },
      "* No long term commitment required. Just stop paying annual, monthly or weekly instalments and all obligation stops.",
      "** Weekly pin schedules ensure that no sold listings will remain on the system past their next instalment date.",
      "Reward Schedule:",
      {
        list: [
          "Root Accounts: 70% of monthly account and pin revenue derived from Derivative Account Holders.",
          "Derivative Accounts: none; benefit derives from exposure and relationship marketing advantages.",
          "FSBO Accounts: none; benefit derives from savings in brokerage fees.",
          "Adpro Accounts: none; benefit derives from increased levels of exposure to highly targeted and differentiated user groups.",
        ],
      },
      "Pay-outs:",
      {
        list: [
          "The 1st or 16th of every month, two months deferred to allow for charge-backs and other adjustments to be processed.",
        ],
      },
      "Provider may suspend access for overdue payments after providing three days notice in accordance with this Agreement, or by applicable law.",
    ],
  },
  {
    n: 8,
    title: "Intellectual Property",
    blocks: [
      "Provider retains all rights, title, and interest in the Platform, software, mapping interface, design, underlying technology, and Provider-owned materials.",
      "Customer retains ownership of Customer Content, subject to the rights necessary for Provider to deliver the Services.",
      "Customer grants Provider a non-exclusive, worldwide, royalty-free licence to host, reproduce, display, transmit, and technically process Customer Content to operate, maintain, support, and provide the Services.",
      "No ownership of the Platform is transferred to Customer.",
    ],
  },
  {
    n: 9,
    title: "Suspension and Termination",
    blocks: [
      "Either party may terminate this Agreement in accordance with the applicable subscription terms or written notice period agreed between the parties.",
      "Provider may suspend or terminate access where reasonably necessary to address content violations, non-payment, unlawful activity, security risks, material breach, or misuse of the Platform, subject to applicable law and any required notice.",
      "Upon termination, Customer’s right to access and use the Platform ends. Provider may remove Customer Content in accordance with its retention policies and applicable legal obligations.",
    ],
  },
  {
    n: 10,
    title: "Privacy and Data Protection",
    blocks: [
      "Each party shall comply with applicable privacy and data protection laws.",
      "Provider may process personal information as reasonably necessary to provide and maintain the Services, administer accounts, protect the Platform, and meet legal obligations. Further details may be set out in Provider’s privacy policy or a separate data processing agreement.",
      "Customer is responsible for ensuring that its collection and submission of personal information through the Platform is lawful.",
    ],
  },
  {
    n: 11,
    title: "General Provisions",
    blocks: [
      "This Agreement constitutes the entire agreement between the parties concerning the Services and supersedes prior agreements on the same subject, except for any separately executed terms expressly incorporated herein.",
      "Any amendment must be agreed upon in writing by the parties.",
      "Neither party shall be liable for a delay or failure caused by circumstances beyond its reasonable control, subject to applicable law.",
      "If any provision is found unenforceable, the remaining provisions shall remain in effect to the full extent permitted by law.",
      "This Agreement does not create a partnership, joint venture, agency, fiduciary relationship, or employment relationship between the parties.",
    ],
  },
  {
    n: 12,
    title: "Governing Law",
    blocks: [
      "This Agreement shall be governed by the laws of Nova Scotia, Canada, and the parties agree to submit to the jurisdiction of the courts located in Nova Scotia, Canada, subject to any mandatory legal rights or rules that apply.",
    ],
  },
];

/** Insert the Deliverables section right after section 1 (Services). */
function withDeliverables(sections: LegalSection[], variant: "tos" | "contract"): LegalSection[] {
  const i = sections.findIndex((s) => s.n === 1);
  return [...sections.slice(0, i + 1), deliverablesSection(variant), ...sections.slice(i + 1)];
}

/**
 * Agreement shown and signed at /talisu/contract (12 Dec 2026).
 * Public Terms of Service stay on the earlier text above.
 * Blank lines are the PDF form fields. The visitor signs in the existing form.
 */
export const SERVICE_AGREEMENT_SIGNED: LegalSection[] = [
  {
    id: "parties",
    title: "Parties",
    blocks: [
      "This Agreement is made effective as of the ________ day of _____________________, 20 ________.",
      "BETWEEN:",
      "CLIENT / PROPERTY OWNER",
      `Name: ${FORM_LINE}`,
      `Address: ${FORM_LINE}`,
      "AND",
      "TSPLITS INC.",
      "Address: 342 Eskasoni Road, Northside East Bay, Nova Scotia, Canada, B1J 1K8.",
      "Hereinafter referred to as \"Tsplits\".",
      "Collectively referred to as \"the Parties\".",
    ],
  },
  {
    n: 1,
    title: "Purpose of Agreement",
    blocks: [
      "The Client engages Tsplits Inc. to provide global digital media marketing, advertising and promotional services relating to the following asset:",
      `Property Identification / Location / Description: ${FORM_LINE}`,
      FORM_LINE,
      "The objective is to increase international visibility and exposure through digital publishing, electronic media and online promotional channels.",
    ],
  },
  {
    n: 2,
    title: "Scope of Marketing Services",
    blocks: [
      "Tsplits Inc. may promote the asset through one or more of the following:",
      {
        lettered: [
          "Standard: electronic publications and other digital asset presentations;",
          "Standard: mapsites and other digital advertising methods;",
          "Standard: social media and other digital distribution networks;",
          "Optional: in-house online audio programming;",
          "Optional: in-house online TV broadcasts;",
          "Optional: alternative transaction structures, including lease-to-own, fractionalization and tokenization.",
        ],
      },
      "Tsplits Inc. facilitates the development, production, publishing and distribution of promotional content using mutually approved asset information and materials.",
    ],
  },
  {
    n: 3,
    title: "Marketing and Promotional Services Fee",
    blocks: [
      "In consideration of the Section 2 optional marketing and promotional services provided under this Agreement, the Client agrees to compensate Tsplits Inc. in accordance with the following mutually agreed upon amounts in Canadian dollars, or in percent:",
      `FEE: ${FORM_LINE}`,
      `OPTIONAL SERVICES: ${FORM_LINE}`,
      `Client Initials: ${SHORT_LINE}`,
      `Tsplits Inc. Initials: ${SHORT_LINE}`,
      "The following terms apply:",
      {
        lettered: [
          "If expressed as a percentage, the amount shall be based upon the gross purchase price received or payable to the Client upon completion of a sale of the asset.",
          "The selected fee level shall be confirmed by the initials of both Parties above.",
          "Payment shall be made upon completion of the transaction, subject to applicable law and the agreed contractual terms.",
          "Payment may be made from closing proceeds where authorized and legally permissible, or directly by the Client following closing.",
          "Applicable sales taxes shall be additional where required by law.",
        ],
      },
    ],
  },
  {
    n: 4,
    title: "International Marketing Authorization",
    blocks: [
      "The Client authorizes Tsplits Inc. to promote the asset internationally through digital media channels and as identified in this Agreement.",
      "The Client grants Tsplits Inc. a non-exclusive right to use approved asset descriptions, photographs, videos and related information for the purposes of this Agreement.",
      "Tsplits Inc. shall not knowingly publish materially inaccurate information, or make unauthorized representations concerning the asset.",
    ],
  },
  {
    n: 5,
    title: "Limitation of Role",
    blocks: [
      "Tsplits Inc. acts as independent digital media marketing and promotional services provider.",
      "Tsplits Inc. is not authorized under this Agreement to:",
      {
        lettered: [
          "Act as a real estate broker or agent;",
          "Negotiate purchase prices or transaction terms;",
          "Accept purchase offers, deposits or purchase funds;",
          "Make binding representations or warranties on behalf of the Client; or",
          "Execute purchase agreements on behalf of the Client.",
        ],
      },
      "All negotiations, offers, due diligence and transaction arrangements remain the sole responsibility of the Client, or appropriately licensed professionals engaged by the Client.",
    ],
  },
  {
    n: 6,
    title: "Client Responsibilities",
    blocks: [
      "The Client agrees to:",
      {
        lettered: [
          "Provide accurate asset information and promotional materials;",
          "Ensure it has the necessary rights to authorize the use of supplied materials;",
          "Prepare, or cooperate reasonably in the preparation of marketing content;",
          "Review and approve promotional content where reasonably required; and",
          "Honour all lawful payment obligations under this Agreement.",
        ],
      },
    ],
  },
  {
    n: 7,
    title: "Term and Termination",
    blocks: [
      "This Agreement shall commence on the date of execution and remain in effect for twelve (12) months. It can be renewed an unlimited number of times.",
      "Either Party may terminate this Agreement by refusing renewal in writing, or letting it lapse, annually.",
      "Termination shall not affect outstanding lawful payment obligations for services performed or other rights accrued before termination.",
    ],
  },
  {
    n: 8,
    title: "Confidentiality and Intellectual Property",
    blocks: [
      "Both Parties agree to maintain the confidentiality of non-public commercial, financial and Property information received under this Agreement, except where disclosure is required by law or necessary for the marketing engagement.",
      "Tsplits Inc. retains ownership of its original marketing formats, production materials and intellectual property.",
      "The Client assigns a permanent and unlimited licence of its asset information, photographs, video and all other materials supplied to Tsplits Inc.",
    ],
  },
  {
    n: 9,
    title: "Independent Contractor",
    blocks: [
      "Tsplits Inc. operates as an independent contractor. Nothing in this Agreement creates an employment relationship, partnership, joint venture or real estate agency relationship between the Parties.",
    ],
  },
  {
    n: 10,
    title: "Regulatory Compliance",
    blocks: [
      "The Parties intend that the services contemplated herein shall be performed in compliance with applicable laws in the jurisdictions where the services are provided and where Properties are located.",
      `Client legal representation: ${FORM_LINE}`,
      `Client Initials: ${SHORT_LINE}`,
      `Tsplits Inc. Initials: ${SHORT_LINE}`,
    ],
  },
  {
    n: 11,
    title: "General Provisions",
    blocks: [
      "This Agreement constitutes the entire understanding between the Parties concerning the services described herein. Amendments must be made in writing and signed by both Parties.",
      "If any provision is found unenforceable, the remaining provisions shall continue in effect to the extent permitted by law.",
      "GOVERNING LAW:",
      `Province / State: ${FORM_LINE}`,
      `Country: ${FORM_LINE}`,
      "Additionally, the mandatory laws of the jurisdiction where the Property is located may also apply. It is the Client's responsibility to ensure these are satisfied through his or her solicitor / closing entity.",
      `Client Initials: ${SHORT_LINE}`,
      `Tsplits Inc. Initials: ${SHORT_LINE}`,
    ],
  },
  {
    n: 12,
    title: "Acceptance and Signatures",
    blocks: [
      "The Parties acknowledge that they have read, understood and agreed to the terms of this Agreement, including the selected fee level in Section 3.",
      "CLIENT / PROPERTY OWNER",
      `Name: ${SHORT_LINE} Signature: ${SHORT_LINE}`,
      `Date: ${SHORT_LINE}`,
      "TSPLITS INC.",
      "Authorizing Representative: Ralf P. Meyer, CEO",
      `Name: ${SHORT_LINE} Signature: ${SHORT_LINE}`,
      `Date: ${SHORT_LINE}`,
    ],
  },
];

/**
 * Terms of Service = Service Agreement minus section 12 (Governing Law), with
 * Deliverables (no fees). The contract preamble (“the undersigned”) is not used.
 */
export const TERMS_OF_SERVICE: LegalSection[] = withDeliverables(
  SERVICE_AGREEMENT.filter((s) => s.n !== 12),
  "tos",
);

export const SERVICE_AGREEMENT_PROVIDER = {
  business: "Tsplits Inc.",
  representative: "Ralf P. Meyer, CEO",
  signedOn: "____________________",
};

export const SERVICE_AGREEMENT_ACCEPTANCE =
  "The Parties acknowledge that they have read, understood and agreed to the terms of this Agreement, including the selected fee level in Section 3.";

/** Tick on the existing sign form. Stored with each signature. Not new agreement text. */
export const SERVICE_AGREEMENT_NOT_A_BROKERAGE =
  "I acknowledge that Tsplits™ is not a brokerage.";

export const PRIVACY_POLICY_META = {
  effectiveDate: "October 14, 2026",
  company: "TalisALL",
  websites: "talisu.com; talispros.com; taliswebs.com; talishouse.com",
};

export const PRIVACY_POLICY: LegalSection[] = [
  {
    n: 1,
    title: "Introduction",
    blocks: [
      "TalisALL (“Company,” “we,” “us,” or “our”) operates a software-as-a-service (“SaaS”) platform designed to promote real estate, properties, locations, real estate professionals, and related services.",
      "This Privacy Policy explains how we collect, use, disclose, and protect information when you access or use our website, platform, and related services (collectively, the “Service”).",
      "By using the Service, you acknowledge this Privacy Policy.",
    ],
  },
  {
    n: 2,
    title: "Information We Collect",
    blocks: [
      "We may collect the following categories of information:",
      {
        list: [
          "Account Information: Name, email address, telephone number, company name, login credentials, and other information provided when creating an account.",
          "Property and Promotional Information: Property descriptions, photographs, videos, map locations, links, marketing materials, and other content submitted or published through the Service.",
          "Usage Information: Pages visited, features used, device information, browser type, IP address, and general interaction data.",
          "Communications: Information provided when contacting us for support, making inquiries, or providing feedback.",
          "Transaction Information: Subscription details and billing records. Payment card information may be processed by third-party payment providers rather than stored directly by us.",
        ],
      },
    ],
  },
  {
    n: 3,
    title: "How We Use Information",
    blocks: [
      "We use collected information to:",
      {
        list: [
          "Operate, maintain, and improve the Service.",
          "Create and administer user accounts.",
          "Display and distribute property listings, promotional materials, and map-based information.",
          "Facilitate connections between users, real estate professionals, property owners, and prospective customers.",
          "Process subscriptions and payments.",
          "Communicate service announcements, respond to inquiries, and provide technical support.",
          "Detect fraud, prevent misuse, maintain security, and enforce our agreements.",
          "Comply with legal obligations and protect our legitimate business interests.",
        ],
      },
      "We do not sell personal information in exchange for money. Where applicable law defines certain advertising-related disclosures or data sharing as a “sale” or “sharing,” we will comply with the requirements applicable to those activities.",
    ],
  },
  {
    n: 4,
    title: "Publicly Displayed Content",
    blocks: [
      "The Service may permit users, property owners, real estate professionals, agencies, and other third parties to submit and publish information, photographs, videos, descriptions, links, contact details, and other materials.",
      "Content published publicly may be accessible to other users, searchable online, copied, or redistributed by third parties.",
      "Users are responsible for ensuring that they have the necessary rights, permissions, and legal authority to submit and publish such content. Please do not submit confidential or sensitive personal information for public display unless appropriate and lawful.",
      "We may remove, restrict, or disable access to content where reasonably necessary or required by law, but we do not guarantee that all content will be reviewed or removed immediately.",
    ],
  },
  {
    n: 5,
    title: "Property Information and Third-Party Content",
    blocks: [
      "The Service may display information obtained from users, third-party websites, public sources, mapping providers, real estate databases, advertisers, and other external sources.",
      "We do not guarantee the accuracy, completeness, reliability, currency, availability, ownership status, legal status, pricing, dimensions, location, or other characteristics of any property or related content displayed through the Service.",
      "The Service is intended for promotional and informational purposes only. Users should independently verify property information and obtain appropriate professional advice before making purchasing, selling, leasing, investment, or other decisions.",
      "We are not responsible for the acts, omissions, representations, products, services, or content of third parties, subject to applicable law.",
    ],
  },
  {
    n: 6,
    title: "Cookies and Similar Technologies",
    blocks: [
      "We may use cookies, pixels, analytics tools, and similar technologies to maintain sessions, remember preferences, understand platform usage, improve performance, and support permitted marketing activities.",
      "You may be able to manage cookies through your browser settings or available privacy controls. Disabling certain cookies may affect the functionality of the Service.",
      "Where required by law, we will obtain consent before using non-essential cookies or similar technologies.",
    ],
  },
  {
    n: 7,
    title: "Sharing and Disclosure of Information",
    blocks: [
      "We may disclose information to:",
      {
        list: [
          "Hosting providers, cloud services, analytics providers, payment processors, and other service providers.",
          "Mapping, advertising, communications, and technical service partners, where necessary for the Service.",
          "Business partners or other users when required to provide a feature you request or when you authorize the disclosure.",
          "Legal, regulatory, or governmental authorities when required by law or reasonably necessary to protect rights, safety, and security.",
          "A successor entity in connection with a merger, acquisition, restructuring, financing, or sale of business assets, subject to applicable law.",
        ],
      },
      "Service providers are permitted to process information as necessary to provide their contracted services and in accordance with applicable requirements.",
    ],
  },
  {
    n: 8,
    title: "Data Retention and Security",
    blocks: [
      "We retain personal information for as long as reasonably necessary to provide the Service, maintain accounts, fulfill contractual obligations, resolve disputes, enforce agreements, and comply with legal requirements.",
      "We use reasonable administrative, technical, and organizational safeguards designed to protect information against unauthorized access, loss, misuse, or disclosure.",
      "However, no system, internet transmission, or electronic storage method is completely secure. We cannot guarantee absolute security.",
    ],
  },
  {
    n: 9,
    title: "Third-Party Websites and Services",
    blocks: [
      "The Service may contain links to third-party websites, mapping services, listing platforms, or other external resources. Those services operate under their own privacy policies and terms.",
      "We do not control and are not responsible for the privacy practices, security, availability, or content of third-party services. Users should review the applicable policies before providing information to them.",
    ],
  },
  {
    n: 10,
    title: "Your Privacy Rights",
    blocks: [
      "Depending on your location and applicable law, you may have the right to request access to, correction of, deletion of, or a copy of certain personal information, or to object to or restrict certain processing.",
      "You may also have rights relating to consent, data portability, targeted advertising, or the sale or sharing of personal information where applicable.",
      "To submit a privacy request, contact us using the details below. We may need to verify your identity before processing your request. We will respond in accordance with applicable law.",
    ],
  },
  {
    n: 11,
    title: "Children's Privacy",
    blocks: [
      "The Service is not intended for children under the age at which they may lawfully use the Service in the applicable jurisdiction. We do not knowingly collect personal information from children in violation of applicable law. If we become aware that such information has been collected unlawfully, we will take appropriate steps to address it.",
    ],
  },
  {
    n: 12,
    title: "International Data Transfers",
    blocks: [
      "Your information may be processed or stored in countries other than your country of residence, where our service providers or business operations are located. Those countries may have different data protection laws.",
      "Where required, we will implement appropriate safeguards for international transfers of personal information.",
    ],
  },
  {
    n: 13,
    title: "Changes to This Policy",
    blocks: [
      "We may update this Privacy Policy from time to time. Changes will be posted on the Service with an updated effective date. Where required by law, we will provide additional notice or obtain consent.",
      "Your continued use of the Service after an updated policy becomes effective will be subject to applicable law and any consent requirements.",
    ],
  },
  {
    n: 14,
    title: "Contact Information",
    blocks: [
      "For questions, concerns, or requests relating to this Privacy Policy, contact: TalisALL PMC — Email: welcome@talispros.com — Website: Talisall.com",
    ],
  },
];

/** Plain-text Service Agreement (stored with each signature + hashed). */
export function serviceAgreementPlainText(): string {
  const lines: string[] = [
    "SERVICE AGREEMENT",
    `Version: ${SERVICE_AGREEMENT_VERSION}`,
    "",
    SERVICE_AGREEMENT_INTRO,
    "",
  ];
  for (const s of SERVICE_AGREEMENT_SIGNED) {
    lines.push(s.n != null ? `${s.n}. ${s.title}` : `${s.title}${s.draft ? ` (${s.draft})` : ""}`);
    for (const b of s.blocks) {
      if (typeof b === "string") lines.push(b);
      else if ("list" in b) b.list.forEach((item) => lines.push(`  • ${item}`));
      else b.lettered.forEach((item, i) => lines.push(`  ${String.fromCharCode(97 + i)}. ${item}`));
    }
    lines.push("");
  }
  lines.push(SERVICE_AGREEMENT_ACCEPTANCE, "");
  lines.push(
    `Provider: ${SERVICE_AGREEMENT_PROVIDER.business}. Authorized Representative: ${SERVICE_AGREEMENT_PROVIDER.representative}. Date: ${SERVICE_AGREEMENT_PROVIDER.signedOn}`,
  );
  return lines.join("\n");
}
