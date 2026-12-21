/** TalisU™ marketing content under /talisu. Sea-Can SKUs stay in source but are not routed. */

export const TALISU_BASE_PATH = "/talisu";

export const TALISU_SITE_URL = "https://www.talispros.com";

export type TalisUNavItem = {
  href: string;
  label: string;
  section?: "primary" | "seacans";
};

export const TALISU_PRIMARY_NAV: TalisUNavItem[] = [
  { href: "/talisu", label: "Welcome", section: "primary" },
  { href: "/markets", label: "Do More", section: "primary" },
  { href: "/catalogue/bookshelf", label: "E-Book", section: "primary" },
  { href: "/talisu/au", label: "Audio", section: "primary" },
  { href: "/register", label: "Register", section: "primary" },
  { href: "/mapsites", label: "Demo", section: "primary" },
  { href: "/catalogue", label: "Catalogue", section: "primary" },
  { href: "/talisu/engage", label: "Engage", section: "primary" },
];

export const TALISU_SEACANS_NAV: TalisUNavItem[] = [
  { href: "/talisu/sh", label: "Show Home", section: "seacans" },
  { href: "/talisu/cu", label: "Contact", section: "seacans" },
];

export const TALISU_WELCOME = {
  eyebrow: "Industry Adjacent Fulfilment Options",
  heading: "Explore Transaction Structures",
  structures: [
    {
      title: "Conventional",
      body: "We globally connect buyers or buyer's agents with sellers or seller's agents to complete transactions the old-fashioned way: find each other, have offers accepted and close them to earn percentage-based commissions. We do not charge referrals.",
    },
    {
      title: "Lease-to-Own",
      body: "We help formalize lease-to-own terms: a down payment plus instalment payments secured by lawyer-generated agreements until title changes hands.",
    },
    {
      title: "Fractionalization",
      body: "A single title gives multiple owners clearly defined usage rights and benefits involving a legal layer above the actual property or asset type. Best described as a business model that separates the dirt from what is done on or with it.",
    },
    {
      title: "Tokenization",
      body: "Tokenization converts physical real estate's ownership rights into digital tokens on a blockchain that allows investors to buy fractional shares of the asset and trade them with lower fees and higher liquidity. A great way to raise capital.",
    },
  ],
  aishaTitle: "Click PLAY to listen to a Summary…!",
  aishaArtist: "Aisha",
  aishaSrc: "/talisu/Aisha.mp3",
} as const;

/** FAQ item on /talisu — answer may be one string or several paragraphs, with optional bullets. */
export type TalisUFaqItem = {
  question: string;
  /** One or more answer paragraphs (string = single paragraph). */
  answer: string | readonly string[];
  /** Optional bullet list shown after the answer paragraph(s). */
  bullets?: readonly string[];
};

/** FAQ on /talisu — TalisU™ PMC Q&A (navbar FAQ → /talisu#faq). */
export const TALISU_FAQ: {
  title: string;
  items: readonly TalisUFaqItem[];
} = {
  title: "Frequently Asked Questions",
  items: [
    {
      question: "What is a Mapsite?",
      answer:
        "It is a map-based online navigation system that can be deployed industry adjacent and adds flexibility to how you promote major purchase products (those that typically exceed $10,000 per unit and are immobile, roll, float or fly).",
    },
    {
      question: "What does TSPLITS stand for?",
      answer:
        "Talisman Simple Project Lead & Income Tracking System. Talisman, because we want to be your good luck charms. SPLITS because we share advertising revenue generated from your account.",
    },
    {
      question: "What is the meaning of PMC?",
      answer:
        "Promote - Manage - Cooperate. Mapsites contain pins whose flags reveal URL, TEB™, TVA™ and TTV™ links for every pin:",
      bullets: [
        "URL: a means to advance narratives and shape external communication.",
        "MLS®: a link specifically for real estate professionals to bypass distractions en route to specific listings.",
        "TEB™: Talis EBooks™ are digital lead magnets and authority-building tools that attract clients and help you stand out in competitive markets.",
        "TTV™: TalisTV™ sets up promotions for your In-House Online TV Station that allows for scheduled advertising producing measurable results.",
      ],
    },
    {
      question: "What are Tsplits™?",
      answer:
        "TalisU™ “graduates” who use Mapsites to visually chart, track, and manage the infrastructure of complex referral and/or co-promotion networks.",
    },
    {
      question: "How can Mapsites increase revenues for Tsplits™?",
      answer: [
        "By setting up virtual monopolies that establish service floors.",
        "Example: an average service fee may be “X”, and an average term length may be “Y”, locally. How often would those averages be challenged when competing for clients the traditional way?",
        "Virtual monopolies with clearly defined up-side benefits may well introduce an argument that extra reward and/or extra term are warranted.",
      ],
    },
    {
      question: "How much to register an account?",
      answer: [
        "Registration for Root, FSBO and Adpro Accounts is $1,000 annually to establish the account, and $100 monthly to maintain it.",
        "Registration for Derivative Accounts, which use Root Account Mapsites, is $200 annually to establish the account, and $100 monthly to maintain it.",
        "Additional global marketing pins are $7 per week (a dollar a day, weekly commitment) for Derivative Account Holders.",
      ],
    },
    {
      question: "When do registration fees become due?",
      answer: "After approval of your market application.",
    },
    {
      question: "How do I submit a market application?",
      answer: "Please follow this sequence on Talispros.com:",
      bullets: [
        "Select “Build Mapsite”.",
        "Choose the PIN closest to your home point.",
        "Select “Next Step” and build a demo eBook.",
        "Fill out the form: First initials of your first and last name generate half of your FAST Code™ (Free Access, Standard Tracking). The other half is a number between 01 and 99 to make you unique within our system. Your Street Address positions your Home PIN on your sample Mapsite. The sample Mapsite tells us if there are conflicts with other home markets.",
        "Select “Continue to Demo eBook”.",
        "Your Mapsite builds and a flag opens.",
        "You can claim your market by registering under URL and open TEB and TTV links.",
        "MLS® only applies to Licensed Real Estate Professionals registered through Root Account Holders.",
      ],
    },
    {
      question: "For how long are market approvals valid?",
      answer: [
        "Until someone else gets approved and registers. That time period might be hours or days, but it is unlikely to be weeks or months: our automated placement system will prioritize markets where there already has been interest, and your demo obviously triggered that interest condition.",
      ],
    },
    {
      question: "How much are referral fees for successful sales?",
      answer:
        "We are an advertising and marketing business. We do not charge referral fees.",
    },
    {
      question: "How long is the account commitment?",
      answer:
        "Simply stop paying service fees to stop services and avoid future obligations.",
    },
    {
      question: "Can I operate out of a home office?",
      answer:
        "Yes, provided the car you designate identifies you as Talispro with email address and cell number clearly visible on doors or box and hatch, trunk or tailgate.",
    },
    {
      question: "Do I have to work on the business myself?",
      answer:
        "No, providing you work with someone who is legally indistinguishable from you and we have the appropriate paperwork on file (i.e.: a spouse or adult child, etc.).",
    },
    {
      question: "How much money can I expect to make per year?",
      answer:
        "We cannot make representations regarding how much business you might do. There are too many factors that differ from person to person and from market to market.",
    },
    {
      question: "Will I receive training before I launch?",
      answer:
        "Yes. Our training program is very comprehensive and not limited in time or duration. By the time you are done you will have made your first sale and you are on your way to a better future.",
    },
  ],
};

export const TALISU_MARKETS_COPY = {
  title: "Do More",
  body: "Select the PIN nearest you to claim a market of 80 kilometres around a centre point as semi-exclusive territory. Semi-exclusive means no other markets will be granted within that circle, but neighbouring markets will not be prevented from pinning Listings for which they have written and verified listing documentation.",
  /** Mapsites panel. /talisu/demo redirects to /mapsites. */
  claimHref: "/talisu/demo",
} as const;

export const TALISU_AUDIO = {
  title: "Audio",
  /** Short ~1 min welcome clip — autoplays when /talisu/au opens. */
  autoplaySrc: "/talisu/Aisha.mp3",
  autoplayTitle: "Aisha — Welcome Summary",
  autoplaySubtitle: "About one minute — plays when you open Audio.",
  /** Local NotebookLM-style dialogue (Aisha + Thorsten P) on digital property fractionalization. */
  aishaWebsterSrc: "/talisu/Aisha-Webster.mp3",
  aishaWebsterSubtitle:
    "Digital Property Fractionalization — with Aisha & Thorsten P",
  aishaWebsterVtt: "/talisu/Aisha-Webster.vtt",
  playHint: "A short welcome plays first. Other clips list and play like Knowledge Base Audios.",
} as const;

/** Audio library cards — same presentation pattern as KB Audios. */
export type TalisUAudioLibraryItem = {
  id: string;
  title: string;
  description: string;
  src: string;
  kind: string;
  captionsSrc?: string;
  autoplay?: boolean;
};

export const TALISU_AUDIO_LIBRARY: readonly TalisUAudioLibraryItem[] = [
  {
    id: "aisha-summary",
    title: "Aisha — Welcome Summary",
    description: "Short (~1 minute) welcome audio from the TalisU™ home experience.",
    src: "/talisu/Aisha.mp3",
    kind: "Audio",
    autoplay: true,
  },
  {
    id: "aisha-webster",
    title: "Digital Property Fractionalization — Aisha & Thorsten P",
    description:
      "NotebookLM-style dialogue on digital property fractionalization. Transcript below.",
    src: "/talisu/Aisha-Webster.mp3",
    kind: "Audio",
    captionsSrc: "/talisu/Aisha-Webster.vtt",
  },
] as const;

export const TALISU_REGISTER = {
  title: "Register Account",
  partnerName: "Aisha C., AMBA",
  partnerIntro:
    "My team and I help grow your real estate adjacent marketing initiatives along four broad parameters:",
  bullets: [
    {
      label: "Mapsites",
      text: "we provide dedicated map-based platforms that can serve as referral and co-promotion network tools when publishing special purpose or user generated contents. Please note: contents must be non-political and in good taste by generally accepted standards at our sole discretion. Contents deemed otherwise will be switched \"blind\" by our AI bots, immediately and without warning. Resubmissions are permissible.",
    },
    {
      label: "Talisbooks™ (TEB)",
      text: "we provide and manage your online bookshelf to highlight qualifying listings (QL) by actively promoting pinned digital publications globally. Of course, QL are those that pay you enough and have enough term to improve performance metrics over time.",
    },
    {
      label: "Listing analysis (TVA)",
      text: "we analyze qualifying listings to establish suitability for investor classes that seek advanced transaction structures, including Lease-to-Own, Fractionalization and Tokenization. Since all are often incompatible with exposure on traditional industry platforms they require Mapsites for promotional purposes.",
    },
    {
      label: "TalisTV™ (TTV)",
      text: "we provide and manage an in-house online TV Station by giving it its digital home. Additionally, we provide and manage AI video production and assist in weekly channel programming to include virtual walk throughs, digital open houses and, of course, value added proposals.",
    },
  ],
  closing: "Please add us as a resource…!",
  /** Conversion landing before the Register checkout (Ralf, redesign). */
  landingKicker: "Register your Mapsite",
  landingTitle: "Get your listings seen worldwide",
  landingLead:
    "Aisha and her team grow your real estate adjacent marketing with Mapsites, Talisbooks™, listing analysis and TalisTV™ — all working together.",
  offeringsHeading: "Four ways we grow your reach",
  ctaLabel: "Register now",
  ctaNote: "Secure checkout · takes about two minutes",
  closingTitle: "Ready to put your market on the map?",
  /** Adviser landing (Oct 26): Aisha's photo + four structure tabs. */
  adviserKicker: "Registration options",
  adviserTitle:
    "Place a PIN. Aisha and her team will promote it globally and the platform can be used to make your advertising revenue producing.",
  /** The phrase in adviserTitle that links to the Media Directory (new tab). */
  adviserTitleLink: "promote it globally",
  leaderLine: "Aisha C., GEB*",
  /** Subtle footnote under Aisha's register line, matching /home-market. */
  leaderFootnote: "* Global Exposure Bot",
  structuresLabel: "Choose your structure",
  structures: [
    {
      id: "conventional",
      label: "Conventional",
      body: "A straightforward sale or lease. Your Mapsite presents the property, the price in CAD and the terms buyers already know, so serious enquiries reach you without detours.",
      result: "Best for: listings sold or leased outright.",
    },
    {
      id: "lease-to-own",
      label: "Lease-to-Own",
      body: "Buyers move in now and build ownership with every payment. Aisha's team sets up your Mapsite to explain the lease term, the purchase option and how rent is credited toward the price.",
      result: "Best for: buyers who need time before full financing.",
    },
    {
      id: "fractionalization",
      label: "Fractionalization",
      body: "One property, several co-owners. Your Mapsite shows each share, what it includes and how owners use and benefit from the property, so groups can commit with confidence.",
      result: "Best for: higher-value properties shared by several owners.",
    },
    {
      id: "tokenization",
      label: "Tokenization",
      body: "Ownership recorded as digital tokens. Your Mapsite links the property to its token offering and explains, in plain terms, how participation, transfers and reporting work.",
      result: "Best for: offerings to a wider pool of digital investors.",
    },
  ],
  structureSelected: "Selected structure:",
  /** Register lock: at least one structure tab must be selected. */
  lockNeedStructure: "Choose a structure",
  structureClose: "Close",
  structureChange: "Change",
  samcartUrl: "https://talispros.mysamcart.com/checkout/register",
  /** Account checkouts on /register. Buttons go to first-party pages; SamCart URLs stay server-side.
   * Visible names are Root and Derivative (Ralf, Dec 3); routes stay /register/broker and /register/agent. */
  actions: {
    label: "What would you like to register?",
    propose: "Propose Project",
    claim: "Build Mapsite",
    terms: "Terms of Service",
    register: "Register",
    rootRegister: "Register Root Account",
    upgradesLabel: "",
    upgrades: [
      { id: "pin", label: "PIN", hint: "" },
      { id: "teb", label: "TEB", hint: "" },
      { id: "tva", label: "TVA", hint: "" },
      { id: "ttv", label: "TTV", hint: "" },
    ],
    checkouts: [
      {
        id: "broker",
        label: "Root",
        listLabel: "Root",
        directoryLabel: "",
        sidebar: [
          { kind: "p", text: "You are a Broker or Team Leader, who has registered a Mapsite account annually and maintains it monthly." },
          { kind: "p", text: "You open it to Real Estate Professionals trading in real estate under your umbrella, or for FSBO and Adpro advertisers you that prospectively save or make money." },
          { kind: "p", text: "You place one Home PIN yourself, then license an unlimited number of Listing PINs for a monthly maintenance insertion fee, plus a small advertising participation fee." },
          { kind: "p", text: "We share a percentage of monthly and PIN fees, which means you break even, if seven of your agents opt in and average 10 PINs per day, each." },
        ],
      },
      {
        id: "agent",
        label: "Derivative",
        listLabel: "Derivative",
        directoryLabel: "",
        sidebar: [
          { kind: "p", text: "You are a Real Estate Professional working as part of a brokerage or team." },
          { kind: "p", text: "Your account is linked to a that Mapsite ID. You are entitled to place an unlimited number of Listing PINs for a small participation fee." },
          { kind: "p", text: "Only PINs that meet the minimum real estate fees and term lengths as established by platform administration are placed." },
          {
            kind: "list",
            items: [
              "Specifically, you place Listings to apply service floors.",
              "FSBO place PINs to set up Buyer\u2019s Agencies.",
              "Adpro (favourite service providers, like mortgage brokers, lawyers, inspectors, etc.) place PINs to formalize referral or co-promotion networks.",
            ],
          },
        ],
      },
      {
        id: "fsbo",
        label: "FSBO",
        directoryLabel: "",
        sidebar: [
          { kind: "p", text: "You are a For-Sale-By-Owner placing one PIN on a \u2018single PIN Mapsite\u2019, which communicates with you directly." },
          { kind: "p", text: "Optionally, you mirror that PIN to a Broker Account, where it communicates with an agent to set up \u2018Mere Posting\u2019 or \u2018Buyer\u2019s Agency\u2019 status transactions." },
          { kind: "p", text: "Your objective, to save money and maintain greater control over alternative transaction structures, is achieved either way:" },
          {
            kind: "list",
            items: [
              "Mere Posting & Buyer\u2019s Agency - an Agent is involved.",
              "Live: location visible, object identifiable.",
              "Blind: location generalized, object NOT identifiable.",
              "Lease-To-Own, Fractionalized or Tokenized.",
            ],
          },
        ],
      },
      {
        id: "adpro",
        label: "Adpro",
        directoryLabel: "",
        sidebar: [
          { kind: "p", text: "You are an advertiser on the Broker Mapsite. You are (broadly classified):" },
          {
            kind: "list",
            items: [
              "A Source Service Provider: a Broker, who has his/her own Mapsite. You cooperate with this Broker to establish a geographically larger shared virtual monopoly.",
              "A Primary Service Provider: products and services you offer are usually necessary to close transactions.",
              "A Secondary Service Provider: products and services you offer are advisable, but not necessary to close transactions.",
              "An Ancillary Service Provider (ASP): products and services you offer often follow major purchases, like real estate.",
            ],
          },
        ],
      },
      {
        id: "pin",
        label: "PIN",
        directoryLabel: "Syndication Directory",
        sidebar: [
          { kind: "p", text: "PIN Placement is an important function as part of the Mapsite platform advertising process." },
          { kind: "p", text: "PIN is $7/week. On the PIN checkout you can also add TVA and TTV." },
          { kind: "p", text: "How often would you \u201cforget\u201d to delete a PIN, when the Listing sells? Yes, same here ;-)\u2026!" },
          { kind: "p", text: "How often would you \u201cforget\u201d to cancel a subscription, when you do not need it any more? Again, same here ;-)\u2026!" },
          { kind: "p", text: "A weekly subscription cycle almost guarantees that sold Listings will not be pinned for more than six days, once they are no longer available." },
          { kind: "p", text: "Also, pinned Listing amounts help Admin. to syndicate your Listings globally. Select the button below to see our syndication directory." },
        ],
      },
      {
        id: "teb",
        label: "TEB",
        directoryLabel: "",
        sidebar: [
          { kind: "p", text: "TEB is your Talisbooks™ online bookshelf: digital lead magnets that attract prospects and differentiate in competitive markets." },
          { kind: "p", text: "TEB is $7/week. On the TEB checkout you can also add TVA and TTV." },
          { kind: "p", text: "We provide and manage your bookshelf to highlight qualifying listings by actively promoting pinned digital publications globally." },
        ],
      },
      {
        id: "tva",
        label: "TVA",
        directoryLabel: "",
        sidebar: [
          { kind: "p", text: "TVA is a remote showing: up to ten rooms or scenes with you narrating a virtual walk-through." },
          { kind: "p", text: "$200 TVA promotion + $50/month." },
          { kind: "p", text: "We analyze qualifying listings to establish suitability for investor classes that seek advanced transaction structures, including Lease-to-Own, Fractionalization and Tokenization." },
        ],
      },
      {
        id: "ttv",
        label: "TTV",
        directoryLabel: "",
        sidebar: [
          { kind: "p", text: "TTV is TalisTV™, your in-house online TV: infomercials and green screen technology, with you as the host or co-host." },
          { kind: "p", text: "$500 TTV promotion + $100/month." },
          { kind: "p", text: "We provide and manage an in-house online TV Station by giving it its digital home, and we assist in weekly channel programming." },
        ],
      },
      {
        id: "root",
        label: "Root",
        listLabel: "Root",
        directoryLabel: "",
        sidebar: [
          { kind: "p", text: "You are a Broker or Team Leader, who has registered a Mapsite account annually and maintains it monthly." },
          { kind: "p", text: "You open it to Real Estate Professionals trading in real estate under your umbrella, or for FSBO and Adpro advertisers you that prospectively save or make money." },
          { kind: "p", text: "You place one Home PIN yourself, then license an unlimited number of Listing PINs for a monthly maintenance insertion fee, plus a small advertising participation fee." },
          { kind: "p", text: "We share a percentage of monthly and PIN fees, which means you break even, if seven of your agents opt in and average 10 PINs per day, each." },
        ],
      },
    ],
    consentBefore: "Registration means you agree to the",
    consentTerms: "Terms of Service",
    consentAnd: "and the",
    consentPrivacy: "Privacy Policy",
    consentAfter: ".",
    entryTitle: "Enter a Registration Code",
    entryBody: "Enter the registration code to open checkout.",
    entryLabel: "Registration code",
    entrySubmit: "Continue",
    entryChecking: "Checking…",
    entryBad: "That registration code is not valid. Please try again.",
    entryTooMany: "Too many attempts. Please wait 15 minutes and try again.",
    entryNotReady: "Checkout is not available right now. Please try again shortly.",
    entryNeeded: "Checkout needs a registration code. Enter it to continue.",
    close: "Close",
  },
  /** FAST Code entry at the bottom of /register and its flow (Dec 7). */
  /** Register PIN form (Ralf, Dec 8, approved 6:01 PM). */
  pinForm: {
    modalTitle: "Register your PIN",
    pathLabel: "Do you already have a FAST Code?",
    haveCode: "I have a FAST Code",
    isNew: "I\u2019m new",
    existingLabel: "Your FAST Code",
    existingNote: "Your PIN goes onto your existing account. No new FAST Code is created.",
    existingSubmit: "Continue to PIN",
    rootLabel: "Assign to a Root account",
    levelHover: { broker: "Broker", agent: "Agent" },
    rootBlankHint: "Leave blank to register your own account.",
    rootDerivativeHint: "You register as a Derivative under this account. Your PINs appear on its Mapsite.",
    levelLabel: "What best describes you?",
    levelsAbout: "About these account levels",
    levelHint: "Choose Root, FSBO or Adpro.",
    onePinNote: "This registration covers one PIN.",
    derivativeNote: "Derivative under Root Account {code}. Your PINs appear on that Mapsite.",
    firstName: "First name",
    middleName: "Middle name (optional)",
    lastName: "Last name",
    check: "Check FAST Code",
    checking: "Checking\u2026",
    assigned: "Your FAST Code: {code}",
    takenAssigned: "{requested} is taken. Your FAST Code: {code}",
    submit: "Register the Account",
    submitNote: "Next, you register your PIN.",
    needLevel: "Choose an account level.",
    needCheck: "Check your FAST Code first.",
    errors: {
      name: "Enter your first and last name using letters only.",
      rootAccount: "Enter the Root Account FAST Code using letters and digits only.",
      rootNotFound: "We could not find that Root Account. Check the FAST Code or leave it blank.",
      noneLeft: "No free FAST Code is left for these initials. Please contact us.",
      fastCode: "Enter your FAST Code using letters and digits only, for example NS01.",
      fastCodeNotFound: "We could not find that FAST Code. Check it or choose I\u2019m new.",
      unavailable: "Registration is not available right now. Please try again shortly.",
      failed: "Something went wrong. Please try again.",
    },
    plan: {
      accountStep: "Step 1 of 2: Register the Account",
      pinStep: "Step 2 of 2: Register your PIN",
      fastCode: "FAST Code: {code}",
      level: "Account level: {level}",
      rootAccount: "Root Account: {code}",
      onePin: "This registration covers one PIN.",
      derivativePins: "Your PINs appear on the Root Account Mapsite.",
      next: "After the account checkout, register your PIN.",
      continuePin: "Continue to PIN registration",
      existingPin: "Your PIN goes onto your existing account.",
    },
    /** Side panel: explains the levels only, from the Terms of Service. */
    levelsPanel: {
      title: "Account levels",
      intro: "Summaries from the Terms of Service.",
      close: "Close",
      terms: "Read the Terms of Service",
      note: "No long term commitment required. Just stop paying annual, monthly or weekly instalments and all obligation stops.",
      levels: [
        {
          id: "broker",
          title: "Root Account",
          items: [
            "Reward: 70% of monthly account and PIN revenue derived from Derivative Account Holders.",
          ],
        },
        {
          id: "agent",
          title: "Derivative Account",
          items: [
            "Subordinate agent listings under a Root Account.",
            "Reward: none; benefit derives from exposure and relationship marketing advantages.",
          ],
        },
        {
          id: "fsbo",
          title: "FSBO Account",
          items: [
            "Reward: none; benefit derives from savings in brokerage fees.",
          ],
        },
        {
          id: "adpro",
          title: "Adpro Account",
          items: [
            "Reward: none; benefit derives from increased levels of exposure to highly targeted and differentiated user groups.",
          ],
        },
      ],
    },
  },
  fastCode: {
    entryLabel: "FAST Code",
    entryHint: "Register with your own FAST Code",
    kicker: "FAST Code registration",
    title: "Choose your FAST Code. Your Mapsite is created right away.",
    intro: "Enter your name. We check whether your FAST Code is free and suggest the next free one if it is taken.",
    firstName: "First name",
    middleName: "Middle name (optional)",
    lastName: "Last name",
    email: "Email",
    check: "Check FAST Code",
    checking: "Checking…",
    free: "{code} is free.",
    taken: "{code} is not available. These FAST Codes are free:",
    choose: "Your FAST Code",
    ebookNote: "No e-book is needed to start. You can attach one later in your Tsplits™ account.",
    submit: "Continue and create my Mapsite",
    creating: "Creating your Mapsite…",
    success: "Your FAST Code {code} is ready. Opening your Mapsite…",
    back: "Back to Register",
    errors: {
      locked: "Registration needs a registration code. Enter it on the Register page.",
      name: "Enter your first and last name using letters only.",
      email: "Enter a valid email address.",
      taken: "That FAST Code was just taken. Please choose one of the free FAST Codes.",
      noneLeft: "No free FAST Code is left for these initials. Please contact us.",
      unavailable: "Registration is not available right now. Please try again shortly.",
      failed: "Something went wrong. Please try again.",
    },
  },
} as const;

export const TALISU_ENGAGE = {
  title: "Engage the Team",
  headline: "Send a Down Payment to engage Thorsten P and his Fulfilment Team",
  partnerHeading: "Your Customization Partner",
  partnerName: "Thorsten P — Team Leader",
  partnerImage: "/talisu/webster-team-leader-v2.jpg",
  partnerImageAlt: "Thorsten P",
  paragraphs: [
    'Modular container or dome structures unlock "hyper-mobility" with structural reliability, allowing traffic-reliant businesses to deploy physical locations exactly where they find their customers.',
    "Built from standardized, durable “Corten” steel (corrosion resistant with high tensile strength) or fibreglass, prefabricated modules can be operationalized quickly.",
    "When installed on mobile platforms, they may negate the need for Building Permits in many North American jurisdictions.",
  ],
  helpHeading: "How we help:",
  helpItems: [
    "Select a design and send a $2,000 CAD Down Payment.",
    "It is applied in full to your order - and…",
    "Establishes your spot in the production and shipping queues.",
    "It also reserves time with our customization department to precisely realize your vision.",
  ],
  protectionHeading: "Down Payment Protection:",
  protectionText:
    "Your downpayment is protected for up to 12 months (or more by special arrangement on a case by case basis).",
  /** Conversion landing before the down payment (Ralf, redesign). */
  landingKicker: "Product Options",
  whyHeading: "Why modular",
  helpLabels: ["Choose your design", "Fully credited", "Secure your spot", "Built to your vision"],
  ctaLabel: "Engage the team",
  ctaNote: "Fully applied to your order · protected for up to 12 months",
  finalTitle: "Every project starts with your vision.",
  finalText: "Engage Thorsten P and his Fulfilment Team to bring it to life.",
  landingRole: "Projects Analyst · Fulfilment Options",
  /** Adviser landing (Oct 26): Thorsten P's photo + the product catalogue. */
  adviserKicker: "Product catalogue",
  adviserTitle:
    "Every project starts with your vision. Choose a Talishouse™ design from the catalogue and engage Thorsten P and his Fulfilment Team to bring it to life.",
  catalogueLabel: "Talishouse™ Product Catalogue",
  catalogueHint: "Select one or more designs, then reserve them with your $2,000 CAD down payment.",
  /** Design gallery on /talisu/engage (thumbnails; each tile is a Select toggle). */
  galleryDefaultName: "Talishouse™ design suggestion",
  gallerySelect: "Select",
  gallerySelected: "Selected",
  /** Engage lock (Oct 26): at least one design is the only condition. */
  selectedSummary: "Selected: {codes}",
  lockNeedDesign: "Select at least one design",
  /** Single-row gallery arrows (desktop). */
  galleryScrollBack: "Scroll designs left",
  galleryScrollMore: "Scroll designs right",
  adviserCtaNote:
    "$2,000 CAD down payment · fully applied to your order · protected for up to 12 months",
  samcartUrl: "https://talispros.mysamcart.com/checkout/custom",
} as const;

export type SeaCanSku = {
  slug: string;
  code: string;
  name: string;
  dimensions: string;
  blurb: string;
  samcartUrl: string;
};

export const SEA_CAN_SKUS: SeaCanSku[] = [
  {
    slug: "tsc20",
    code: "TSC20",
    name: "TalisU Sea-Cans 20 ft.",
    dimensions: "20' × 8' × 8'6\"",
    blurb: "Practical half length versatility.",
    samcartUrl: "https://talispros.mysamcart.com/checkout/tusc20s",
  },
  {
    slug: "tsc40",
    code: "TSC40",
    name: "TalisU Sea-Cans 40 ft.",
    dimensions: "40' × 8' × 8'6\"",
    blurb: "Maximum full length versatility.",
    samcartUrl: "https://talispros.mysamcart.com/checkout/tusc40s",
  },
  {
    slug: "hc40",
    code: "HC40",
    name: "TalisU High-Cube 40 ft.",
    dimensions: "40' × 8' × 9'6\"",
    blurb: "Best for home and cottage sections.",
    samcartUrl: "https://talispros.mysamcart.com/checkout/tusc40hc",
  },
  {
    slug: "sd20",
    code: "SD20",
    name: "TalisU Side-Doors 20 ft.",
    dimensions: "2 × 10' × 8' × 8'6\"",
    blurb: "Best for commercial applications.",
    samcartUrl: "https://talispros.mysamcart.com/checkout/tusc20sd",
  },
  {
    slug: "sd40",
    code: "SD40",
    name: "TalisU Side-Doors 40 ft.",
    dimensions: "4 × 10' × 8' × 8'6\"",
    blurb: "Best for commercial applications.",
    samcartUrl: "https://talispros.mysamcart.com/checkout/tusc40sd",
  },
];

export const SEA_CAN_NOTES = [
  "All prices plus tax and transport from our corporate storage site.",
  "Lease to own may be available, OAC (downpayment required).",
  "Direct shipment and wholesale discounts available.",
] as const;

export const SEA_CAN_BO = {
  title: "Business Office",
  interestHeading: "Express an Interest",
  interestSubheading: "to qualify for our 'Friends of…' discount",
  productLabel: "Product",
} as const;

export const SEA_CAN_SHOW_HOME = {
  title: "Show Home",
  heading: "Visit the Building Site by appointment only",
  phoneDisplay: "+1-902-578-0167",
  phoneHref: "tel:+19025780167",
  contactName: "Jonathan",
  /** Approximate NS building-site pin — refine when exact lat/lng are confirmed. */
  latitude: 46.1368,
  longitude: -60.1942,
  pinLabel: "TalisU Sea-Cans Show Home — appointment only",
} as const;

export const SEA_CAN_CONTACT = {
  title: "Contact Us",
  heading: "Contact Us",
} as const;

export const SEA_CAN_TAGLINE =
  "We facilitate DIY Container Homes using TalisU Sea-Cans and our tried and proven approach that typically stays under $100K.";

export function getSeaCanSku(slug: string): SeaCanSku | undefined {
  return SEA_CAN_SKUS.find((s) => s.slug === slug);
}
