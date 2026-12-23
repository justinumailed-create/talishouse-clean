import type { RalfLegalDocument } from "./ralf-document";

/** Ralf's Privacy Policy, copied from the December 23, 2026 PDF. */
export const RALF_PRIVACY: RalfLegalDocument = {
  testId: "privacy-page",
  blocks: [
    { kind: "h1", text: "PRIVACY POLICY" },
    { kind: "h2", text: "1. INTRODUCTION" },
    {
      kind: "p",
      text: 'Tsplits Inc. ("Tsplits", "we", "us" or "our") respects the privacy of individuals who access or use our website, software-as-a-service platform and associated promotional services (collectively, the "Platform").',
    },
    {
      kind: "p",
      text: "This Privacy Policy explains how we collect, use, store, disclose and protect personal information in connection with the operation of our Platform.",
    },
    {
      kind: "p",
      text: "This Policy should be read together with the Tsplits Terms of Service, which govern the use of the Platform and the promotional services provided by Tsplits.",
    },
    {
      kind: "p",
      text: "By accessing or using the Platform, users acknowledge that they have had the opportunity to review this Privacy Policy.",
    },
    { kind: "h2", text: "2. INFORMATION WE COLLECT" },
    {
      kind: "p",
      text: "Depending on the nature of a user's interaction with the Platform, Tsplits may collect the following categories of information:",
    },
    { kind: "h3", text: "A. Account and Contact Information" },
    {
      kind: "bullets",
      items: [
        "Name and business names.",
        "Mailing and business addresses.",
        "Email addresses and telephone numbers.",
        "Account registration details and login credentials.",
      ],
    },
    { kind: "h3", text: "B. Subscription and Transaction Information" },
    {
      kind: "bullets",
      items: [
        "Subscription selections and account status.",
        "Promotional service selections and pin exposure purchases.",
        "Billing records, payment confirmations and transaction history.",
        "Information necessary to administer renewals and account services.",
      ],
    },
    {
      kind: "p",
      text: "Payment card and banking information may be processed by third-party payment service providers. Tsplits does not intend to retain complete payment card numbers or banking credentials on its own systems.",
    },
    { kind: "h3", text: "C. Property and Promotional Information" },
    {
      kind: "p",
      text: "Information submitted by users for publication or promotion may include:",
    },
    {
      kind: "bullets",
      items: [
        "Property addresses and geographic coordinates.",
        "Property descriptions and identifying details.",
        "Photographs, videos and other digital media.",
        "Advertisements, logos, business information and website links.",
        "Other promotional or descriptive material supplied by users.",
      ],
    },
    {
      kind: "p",
      text: "Some property information may identify an owner, agent, representative or other individual. Users are responsible for ensuring they have the necessary authority to submit such information.",
    },
    { kind: "h3", text: "D. Technical and Usage Information" },
    {
      kind: "p",
      text: "When users access the Platform, certain technical information may be collected automatically, including:",
    },
    {
      kind: "bullets",
      items: [
        "IP addresses and general geographic information.",
        "Browser type and device information.",
        "Access dates, usage activity and pages visited.",
        "Cookies and similar technologies, where used.",
        "Technical information relating to Platform performance and security.",
      ],
    },
    { kind: "h2", text: "3. HOW WE USE INFORMATION" },
    { kind: "p", text: "Tsplits may use collected information for the following purposes:" },
    {
      kind: "bullets",
      items: [
        "Creating, maintaining and administering user accounts.",
        "Providing access to the Platform and its services.",
        "Displaying property pins, promotional material and geographic exposure.",
        "Processing subscriptions, payments and promotional purchases.",
        "Managing account renewals, billing and customer service.",
        "Communicating service announcements and administrative notices.",
        "Responding to inquiries and resolving disputes.",
        "Maintaining Platform security, functionality and performance.",
        "Detecting unauthorized access, misuse or fraudulent activity.",
        "Improving the Platform and developing additional services.",
        "Meeting applicable legal, regulatory and contractual obligations.",
      ],
    },
    {
      kind: "p",
      text: "Tsplits may also use non-identifying or aggregated information for statistical, analytical and business development purposes.",
    },
    { kind: "h2", text: "4. PUBLICATION AND DISPLAY OF USER CONTENT" },
    {
      kind: "p",
      text: "The principal purpose of the Platform is to provide geographic and digital marketing exposure for real estate and related opportunities.",
    },
    {
      kind: "p",
      text: "Accordingly, information and materials intentionally submitted for promotional publication may be displayed publicly through the Platform.",
    },
    {
      kind: "p",
      text: "Such information may include property descriptions, photographs, videos, geographic locations, business details, advertisements and external website links.",
    },
    {
      kind: "p",
      text: "Users acknowledge that promotional content published through the Platform may be viewed, accessed, copied, shared or otherwise used by third parties beyond the direct control of Tsplits.",
    },
    {
      kind: "p",
      text: "Users should not submit confidential, sensitive or personal information for public display unless they have the necessary authority and have considered the consequences of publication.",
    },
    {
      kind: "p",
      text: "Tsplits does not independently guarantee the accuracy, completeness, ownership or legality of user-submitted promotional material. Responsibility for such content remains with the submitting user, as further described in the Terms of Service.",
    },
    { kind: "h2", text: "5. DISCLOSURE TO THIRD PARTIES" },
    { kind: "p", text: "Tsplits does not sell personal information as a business practice." },
    {
      kind: "p",
      text: "However, information may be disclosed to third parties where reasonably necessary to operate the Platform or provide requested services, including:",
    },
    {
      kind: "bullets",
      items: [
        "Website hosting and cloud storage providers.",
        "Payment processing and billing providers.",
        "Technical support and software service providers.",
        "Website analytics and security providers.",
        "Professional advisers, including legal and accounting professionals.",
        "Government authorities or regulatory bodies where disclosure is legally required.",
      ],
    },
    {
      kind: "p",
      text: "Third-party service providers may process information on behalf of Tsplits and may be located outside Canada.",
    },
    {
      kind: "p",
      text: "Where third parties process personal information for Tsplits, we will take reasonable steps to require appropriate confidentiality and safeguards, subject to applicable law.",
    },
    {
      kind: "p",
      text: "Tsplits is not responsible for the independent privacy practices of external websites, advertisers or third-party services accessed through links displayed on the Platform.",
    },
    { kind: "h2", text: "6. COOKIES AND SIMILAR TECHNOLOGIES" },
    {
      kind: "p",
      text: "The Platform may use cookies, pixels, analytics tools and similar technologies to facilitate access, maintain sessions, remember user preferences, improve functionality and understand general usage patterns.",
    },
    {
      kind: "p",
      text: "Users may be able to manage or disable cookies through their browser settings. However, disabling certain cookies may affect the availability or functionality of some Platform features.",
    },
    {
      kind: "p",
      text: "Where required by applicable law, Tsplits will obtain consent for non-essential cookies or similar technologies.",
    },
    { kind: "h2", text: "7. DATA STORAGE AND SECURITY" },
    {
      kind: "p",
      text: "Tsplits will take reasonable administrative, technical and physical measures to protect personal information against unauthorized access, collection, use, disclosure, alteration, loss or destruction.",
    },
    {
      kind: "p",
      text: "Such measures may include access controls, password protection, encryption where appropriate, secure hosting arrangements and restricted access to personal information.",
    },
    {
      kind: "p",
      text: "Notwithstanding these precautions, no electronic transmission, website, database or storage system can be guaranteed to be completely secure.",
    },
    {
      kind: "p",
      text: "Users acknowledge that information transmitted over the internet involves inherent security risks.",
    },
    { kind: "h2", text: "8. RETENTION OF INFORMATION" },
    {
      kind: "p",
      text: "Tsplits may retain personal information for as long as reasonably necessary to:",
    },
    {
      kind: "bullets",
      items: [
        "Maintain user accounts and provide services.",
        "Administer subscriptions and financial records.",
        "Address inquiries, complaints and disputes.",
        "Enforce the Terms of Service.",
        "Meet applicable legal and regulatory requirements.",
      ],
    },
    {
      kind: "p",
      text: "When information is no longer required for these purposes, Tsplits will take reasonable steps to securely destroy, delete or anonymize it, subject to applicable legal retention obligations.",
    },
    {
      kind: "p",
      text: "Promotional content may remain accessible for a reasonable period following account termination or service discontinuation where necessary for administrative, technical or legal purposes.",
    },
    { kind: "h2", text: "9. ACCESS, CORRECTION AND WITHDRAWAL OF CONSENT" },
    {
      kind: "p",
      text: "Subject to applicable privacy legislation, individuals may request access to personal information held by Tsplits and request correction of inaccurate or incomplete information.",
    },
    {
      kind: "p",
      text: "Individuals may also withdraw consent to certain uses or disclosures of their personal information, subject to legal or contractual restrictions and reasonable notice.",
    },
    {
      kind: "p",
      text: "Requests should be submitted using the contact information provided in this Policy.",
    },
    {
      kind: "p",
      text: "Tsplits may need to verify the identity of the individual making a request before providing access or making changes.",
    },
    { kind: "h2", text: "10. INTERNATIONAL USERS AND DATA TRANSFERS" },
    {
      kind: "p",
      text: "The Platform may be accessed by users located in Canada and other jurisdictions.",
    },
    {
      kind: "p",
      text: "Personal information may be stored or processed in Canada or other countries through Tsplits or its service providers.",
    },
    {
      kind: "p",
      text: "Where information is processed outside an individual's jurisdiction, it may be subject to the laws and lawful disclosure requirements of that jurisdiction.",
    },
    {
      kind: "p",
      text: "Tsplits will take reasonable steps to ensure that personal information receives appropriate protection in accordance with applicable Canadian privacy requirements.",
    },
    { kind: "h2", text: "11. THIRD-PARTY WEBSITES AND LINKS" },
    {
      kind: "p",
      text: "The Platform may contain links to external websites, property listings, brokerages, businesses and other online resources.",
    },
    {
      kind: "p",
      text: "These external websites are not necessarily owned, operated or controlled by Tsplits.",
    },
    {
      kind: "p",
      text: "Once a user accesses an external website, the privacy policies, security practices and terms of that third party apply.",
    },
    {
      kind: "p",
      text: "Users are encouraged to review the privacy policies of external websites before submitting personal information or engaging in transactions with them.",
    },
    { kind: "h2", text: "12. CHILDREN'S PRIVACY" },
    {
      kind: "p",
      text: "The Platform is intended for business, professional and adult promotional use.",
    },
    {
      kind: "p",
      text: "Tsplits does not knowingly seek to collect personal information directly from children under the age of 13 without appropriate parental or legal authorization.",
    },
    {
      kind: "p",
      text: "If Tsplits becomes aware that such information has been collected improperly, reasonable steps will be taken to address the matter.",
    },
    { kind: "h2", text: "13. CHANGES TO THIS PRIVACY POLICY" },
    {
      kind: "p",
      text: "Tsplits reserves the right to amend or update this Privacy Policy from time to time to reflect changes in the Platform, its services, business practices or applicable legal requirements.",
    },
    {
      kind: "p",
      text: "The revised Policy will be made available through the Tsplits website or Platform.",
    },
    {
      kind: "p",
      text: "Continued use of the Platform following publication of an updated Policy constitutes acknowledgement of the revised Policy, subject to any consent requirements imposed by applicable law.",
    },
    { kind: "h2", text: "14. GOVERNING PRIVACY LEGISLATION" },
    {
      kind: "p",
      text: "This Privacy Policy is intended to operate in accordance with applicable privacy legislation, including Canada's Personal Information Protection and Electronic Documents Act (PIPEDA), where applicable, and relevant provincial privacy laws.",
    },
    {
      kind: "p",
      text: "Nothing in this Policy is intended to exclude or restrict any privacy right or obligation that cannot legally be excluded or restricted.",
    },
    { kind: "h2", text: "15. CONTACT INFORMATION" },
    {
      kind: "p",
      text: "Questions, concerns, access requests or complaints concerning this Privacy Policy or the handling of personal information may be directed to:",
    },
    { kind: "h3", text: "Tsplits Inc." },
    {
      kind: "lines",
      items: [
        "342 Eskasoni Road",
        "Northside East Bay, Nova Scotia",
        "Canada",
        "Telephone: +1-902-317-2223",
        "Website: www.tsplits.com",
      ],
    },
    { kind: "h3", text: "Privacy Inquiries:" },
    {
      kind: "p",
      text: "Please direct privacy-related correspondence to Tsplits Inc. at the address or telephone number above.",
    },
  ],
};
