import type { RalfLegalDocument } from "./ralf-document";

/** Ralf's Terms of Service, copied from the December 23, 2026 PDF. */
export const RALF_TERMS: RalfLegalDocument = {
  testId: "terms-page",
  blocks: [
    { kind: "h1", text: "TERMS OF SERVICE" },
    { kind: "h2", text: "1. ACCEPTANCE AND APPLICATION" },
    {
      kind: "p",
      text: "These Terms of Service (“Terms”) govern access to and use of the online software-as-a-service platform (“Platform”) operated by Tsplits Inc. (“Tsplits”).",
    },
    {
      kind: "p",
      text: "By registering an account, subscribing to services, purchasing promotional exposure, or otherwise using the Platform, users agree to be bound by these Terms.",
    },
    {
      kind: "p",
      text: "These Terms apply to all account holders, subscribers, advertisers, property promoters, and other authorized users (“Users”).",
    },
    { kind: "h2", text: "2. SERVICES" },
    {
      kind: "p",
      text: "Tsplits operates a proprietary, map-based online platform designed to promote, display, market, and provide geographic exposure to real estate properties, developments, businesses, and related opportunities.",
    },
    {
      kind: "p",
      text: "Services may include property pin placement, geographic exposure, digital presentation, and associated online promotional features.",
    },
    {
      kind: "p",
      text: "The specific services and exposure levels available shall be determined by the applicable subscription or service selection.",
    },
    { kind: "h2", text: "3. USER RESPONSIBILITIES" },
    {
      kind: "p",
      text: "Users are solely responsible for all information, photographs, videos, descriptions, property details, advertisements, links, logos, and other materials submitted to or displayed through the Platform (“User Content”).",
    },
    { kind: "p", text: "Users represent and warrant that:" },
    {
      kind: "bullets",
      items: [
        "They have the necessary authority and permissions to submit and publish all User Content.",
        "Information supplied is accurate and not misleading to the best of their knowledge.",
        "All content complies with applicable laws, advertising standards, real estate regulations, and third-party intellectual property rights.",
        "All necessary permissions have been obtained from property owners, listing agents, developers, and other relevant parties.",
        "Accounts containing inaccurate, unauthorized, or misleading information will be switched “blind” until corrected or the flagged contents are removed.",
      ],
    },
    { kind: "h2", text: "4. CONTENT EXPOSURE DISCLAIMER" },
    {
      kind: "p",
      text: "Tsplits provides a digital marketing and geographic exposure service only.",
    },
    {
      kind: "p",
      text: "Tsplits does not own, sell, broker, appraise, inspect, certify, manage, or otherwise represent any property, product, business, development, or service displayed through the Platform.",
    },
    {
      kind: "p",
      strong: true,
      text: "All content is supplied, authorized, and maintained by Users or other contributing third parties. Tsplits assumes no responsibility for the accuracy, completeness, legality, ownership, condition, availability, pricing, suitability, or representations associated with such content.",
    },
    {
      kind: "p",
      text: "The appearance of any property, listing, advertisement, product, service, or business on the Platform does not constitute an endorsement, recommendation, verification, or guarantee by Tsplits.",
    },
    { kind: "p", text: "Users acknowledge and accept that:" },
    {
      kind: "bullets",
      items: [
        "Tsplits does not independently verify property ownership, listing authority, measurements, boundaries, zoning, pricing, availability, or property condition.",
        "Tsplits does not guarantee that any content will attract prospective purchasers, generate inquiries, produce leads, or result in a transaction.",
        "Tsplits does not guarantee any particular number of impressions, views, visitors, clicks, inquiries, or other marketing results.",
        "Tsplits is not responsible for content inaccuracies, omissions, unauthorized submissions, misleading representations, or disputes arising between Users and third parties.",
        "Tsplits may remove, restrict, suspend, or decline to display content that it reasonably believes is unlawful, unauthorized, misleading, objectionable, or in breach of these Terms.",
      ],
    },
    {
      kind: "p",
      text: "Users accept full responsibility for the content they provide and authorize for exposure through the Platform.",
    },
    { kind: "h2", text: "5. DISCLAIMER OF WARRANTIES" },
    {
      kind: "p",
      text: "The Platform and Services are provided on an “as is” and “as available” basis, to the maximum extent permitted by applicable law.",
    },
    { kind: "p", text: "Tsplits makes no express or implied warranties concerning:" },
    {
      kind: "bullets",
      items: [
        "Continuous or uninterrupted Platform availability.",
        "Accuracy or reliability of mapping or geographic information.",
        "Marketing performance or commercial results.",
        "Compatibility with all devices, browsers, or external systems.",
        "The accuracy or completeness of User Content or third-party information.",
      ],
    },
    {
      kind: "p",
      text: "Tsplits will make commercially reasonable efforts to maintain the Platform but does not warrant uninterrupted or error-free operation.",
    },
    {
      kind: "p",
      text: "Nothing in these Terms excludes any warranty or statutory protection that cannot lawfully be excluded.",
    },
    { kind: "h2", text: "6. LIMITATION AND EXCLUSION OF LIABILITY" },
    {
      kind: "p",
      text: "To the maximum extent permitted by applicable law, Tsplits Inc., its directors, officers, employees, contractors, and service providers shall not be liable for losses, claims, damages, or expenses arising from or relating to:",
    },
    {
      kind: "letters",
      items: [
        "The publication, display, promotion, distribution, or exposure of any User Content or third-party content.",
        "Inaccurate, incomplete, outdated, misleading, unlawful, defamatory, unauthorized, or infringing content supplied by Users or third parties.",
        "Property ownership, listing authority, property condition, property values, pricing, availability, boundaries, measurements, or other property representations.",
        "Any transaction, negotiation, investment decision, contractual relationship, or dispute involving a property, User, or third party.",
        "The failure of any listing, advertisement, or pin to generate inquiries, interest, leads, sales, or revenue.",
        "Third-party websites, mapping services, hosting services, internet providers, or other external technologies.",
        "Service interruptions, technical failures, data loss, unauthorized access, or cybersecurity incidents, except where liability cannot lawfully be excluded.",
        "Indirect, incidental, consequential, exemplary, or special damages, including loss of profits, revenue, business opportunities, goodwill, or anticipated savings.",
      ],
    },
    {
      kind: "p",
      text: "Aggregate Liability Cap: To the maximum extent permitted by applicable law, the total aggregate liability of Tsplits arising from these Terms shall not exceed the total fees actually paid by the relevant User to Tsplits during the twelve (12) months immediately preceding the event giving rise to the claim.",
    },
    {
      kind: "p",
      text: "These exclusions and limitations apply regardless of the legal basis of a claim, including contract, negligence, or other civil liability, except to the extent prohibited by applicable law.",
    },
    { kind: "h2", text: "7. USER INDEMNIFICATION" },
    {
      kind: "p",
      text: "Users agree, to the extent permitted by law, to indemnify and hold harmless Tsplits Inc., its directors, officers, employees, and contractors against third-party claims, damages, liabilities, and reasonable legal expenses arising from:",
    },
    {
      kind: "bullets",
      items: [
        "User Content or materials supplied by Users.",
        "Unauthorized property listings or advertising.",
        "Infringement of intellectual property or other third-party rights.",
        "Misrepresentations or unlawful advertising.",
        "A User's breach of these Terms or applicable law.",
      ],
    },
    {
      kind: "p",
      text: "This indemnification does not extend to liability resulting from Tsplits' own wrongful conduct to the extent such liability cannot lawfully be transferred to a User.",
    },
    { kind: "h2", text: "8. SUBSCRIPTION AND FEE SCHEDULE" },
    {
      kind: "p",
      text: "Users agree to pay the following three categories of service fees, as applicable to their selected subscriptions and marketing exposure.",
    },
    { kind: "h3", text: "A. Annual Account Fee" },
    {
      kind: "p",
      text: "An annual account fee is payable for the establishment, registration, and continued availability of an account on the Tsplits Platform.",
    },
    { kind: "p", text: "Annual Account Fee: As published or otherwise agreed." },
    { kind: "p", text: "Billing Frequency: Annually." },
    {
      kind: "p",
      text: "Renewal: Automatically renews on each anniversary of the original account registration.",
    },
    { kind: "h3", text: "B. Monthly Maintenance Fee" },
    {
      kind: "p",
      text: "A monthly maintenance fee is payable for ongoing account administration, Platform maintenance, technical support, and the continued provision of subscribed services.",
    },
    { kind: "p", text: "Monthly Maintenance Fee: As published or otherwise agreed." },
    { kind: "p", text: "Billing Frequency: Monthly." },
    {
      kind: "p",
      text: "Renewal: Automatically renews on each monthly anniversary of the original account registration.",
    },
    { kind: "h3", text: "C. Weekly Pin Exposure Fee" },
    {
      kind: "p",
      text: "A weekly pin exposure fee is payable for the geographic placement and promotional exposure of each individual property, development, business, or other approved marketing pin on the Platform.",
    },
    { kind: "p", text: "Weekly Fee Per Pin: As published or otherwise agreed." },
    { kind: "p", text: "Number of Authorized Pins: As registered." },
    { kind: "p", text: "Billing Frequency: Weekly." },
    {
      kind: "p",
      text: "Renewal: Automatically renews on each seven-day anniversary of the individual pin's original registration.",
    },
    {
      kind: "p",
      text: "Each pin shall be treated as a separate registration for billing and renewal purposes.",
    },
    { kind: "h3", text: "Additional Fee Conditions" },
    {
      kind: "numbers",
      items: [
        "Annual account, monthly maintenance, and weekly pin exposure fees are separate charges and may be invoiced independently.",
        "All fees shall be invoiced in the currency specified by Tsplits or the applicable subscription.",
        "Applicable taxes, including GST/HST where required, shall be added.",
        "Additional pins or increased exposure may result in additional weekly fees.",
        "Changes to subscription levels or pin quantities shall be reflected in subsequent billing periods.",
        "Unless otherwise agreed, fees are payable in advance.",
        "Overdue payments may result in suspension of services following reasonable notice.",
        "Cancellation of an account, subscription, or individual pin does not automatically entitle a User to a refund of fees already paid, subject to applicable law.",
        "Cancellation of an individual pin shall not automatically cancel the associated account or other active pin registrations.",
        "Each registration shall maintain its own renewal anniversary, independent of other registrations or subscriptions.",
      ],
    },
    { kind: "h2", text: "9. INTELLECTUAL PROPERTY" },
    {
      kind: "p",
      text: "Tsplits retains all rights, title, and interest in its Platform, software, mapping interfaces, proprietary technology, branding, designs, and associated intellectual property.",
    },
    { kind: "p", text: "Users retain ownership of their User Content." },
    {
      kind: "p",
      text: "Users grant Tsplits a non-exclusive, worldwide, royalty-free licence to use, reproduce, display, transmit, and technically process User Content as reasonably necessary to provide, operate, maintain, and promote the subscribed Services.",
    },
    {
      kind: "p",
      text: "No ownership of the Platform or Tsplits intellectual property is transferred to Users.",
    },
    { kind: "h2", text: "10. SUSPENSION AND TERMINATION" },
    { kind: "p", text: "Tsplits may suspend or terminate access where a User:" },
    {
      kind: "bullets",
      items: [
        "Fails to pay applicable fees.",
        "Provides unauthorized, unlawful, or misleading content.",
        "Infringes third-party rights.",
        "Misuses the Platform.",
        "Materially breaches these Terms.",
      ],
    },
    {
      kind: "p",
      text: "Users may cancel their accounts or individual pin registrations by stopping payment, or by providing written notice to Tsplits.",
    },
    {
      kind: "p",
      text: "Upon termination, access to the Platform and associated promotional services shall cease. User Content may be removed in accordance with Tsplits' retention policies and applicable law.",
    },
    { kind: "h2", text: "11. PRIVACY AND DATA PROTECTION" },
    {
      kind: "p",
      text: "Tsplits shall handle personal information in accordance with applicable privacy and data protection legislation, including applicable Canadian privacy requirements.",
    },
    {
      kind: "p",
      text: "Users acknowledge that the Platform may be accessed internationally and that certain information may be processed or stored in jurisdictions outside their country of residence.",
    },
    {
      kind: "p",
      text: "Users are responsible for ensuring that personal information and materials submitted to the Platform have been lawfully obtained and may legally be shared.",
    },
    {
      kind: "p",
      text: "Further privacy provisions may be contained in Tsplits' separate Privacy Policy.",
    },
    { kind: "h2", text: "12. INTERNATIONAL USE" },
    {
      kind: "p",
      text: "The Platform may be accessed and used by individuals and businesses located in Canada and internationally.",
    },
    {
      kind: "p",
      text: "Users are responsible for ensuring that their use of the Platform, advertising, and submitted content comply with the laws and regulations applicable to them and their intended audience.",
    },
    {
      kind: "p",
      text: "Nothing in these Terms is intended to waive mandatory consumer, privacy, advertising, or other statutory protections applicable in a User's jurisdiction.",
    },
    { kind: "h2", text: "13. GOVERNING LAW AND JURISDICTION" },
    {
      kind: "p",
      text: "These Terms shall be governed by and interpreted in accordance with the laws of the Province of Nova Scotia, Canada.",
    },
  ],
};
