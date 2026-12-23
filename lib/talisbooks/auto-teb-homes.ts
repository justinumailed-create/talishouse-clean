/**
 * Auto TEB sample (Sample Brokerage, Auckland): the smaller listings that
 * fill the Quarter Page and Classifieds layouts. Every home is real, and every
 * word below is our own: no agency, agent, phone, website, or street address.
 * Prices are as published. Each home has one photo in
 * public/system-ebook-preview/auto-teb/, saved without EXIF data under a plain
 * key (q01..q16 for Quarter Pages, c01..c24 for Classifieds).
 */
export type AutoTebHome = {
  key: string;
  tier: "quarter" | "classified";
  name: string;
  /** Suburb. */
  place: string;
  price: string;
  beds: number;
  baths: number;
  line: string;
};

export const AUTO_TEB_HOMES: AutoTebHome[] = [
  { key: "q01", tier: "quarter", name: "Mediterranean Hillside Estate", place: "Los Feliz", price: "Price by negotiation", beds: 5, baths: 5, line: "Wooded hillside setting above Santa Monica Bay" },
  { key: "q02", tier: "quarter", name: "Ridgeline Residence", place: "Los Feliz", price: "Price by negotiation", beds: 5, baths: 5, line: "Architect-designed, with a Santa Monica Bay outlook" },
  { key: "q03", tier: "quarter", name: "Westside Land Holding", place: "Venice", price: "Price by negotiation", beds: 6, baths: 3, line: "Large freehold site for builders and investors" },
  { key: "q04", tier: "quarter", name: "Large Glendale Section", place: "Glendale", price: "Asking price USD 3,595,000", beds: 6, baths: 4, line: "Six bedrooms on a 1,257 sq m freehold site" },
  { key: "q05", tier: "quarter", name: "Highland Park Landholding", place: "Highland Park", price: "Price by negotiation", beds: 4, baths: 1, line: "2,092 sq m of freehold land with an older cottage" },
  { key: "q06", tier: "quarter", name: "Elevated Los Feliz Family Home", place: "Los Feliz", price: "Deadline sale", beds: 4, baths: 3, line: "North-facing home on a 1,200 sq m site" },
  { key: "q07", tier: "quarter", name: "Grand Family Residence", place: "Pasadena", price: "Price by negotiation", beds: 4, baths: 4, line: "Over 400 sq m of living on a 515 sq m section" },
  { key: "q08", tier: "quarter", name: "Renovated Los Feliz Residence", place: "Los Feliz", price: "Asking price USD 3,175,000", beds: 4, baths: 3, line: "Renovated home on a well-regarded street" },
  { key: "q09", tier: "quarter", name: "Modern Westside Home", place: "Santa Monica", price: "Price by negotiation", beds: 4, baths: 4, line: "Standalone and freehold, easy to lock up and leave" },
  { key: "q10", tier: "quarter", name: "Two-Level Beach Walk Home", place: "Santa Monica", price: "Price by negotiation", beds: 4, baths: 2, line: "Two storeys, a short walk to the beach" },
  { key: "q11", tier: "quarter", name: "Architectural Bays Home", place: "Santa Monica", price: "Auction", beds: 4, baths: 2, line: "Striking design in one of the Westside beaches" },
  { key: "q12", tier: "quarter", name: "Waterfront Retreat", place: "Pacific Palisades", price: "Asking price USD 2,595,000", beds: 3, baths: 2, line: "Whole-floor home above the shoreline" },
  { key: "q13", tier: "quarter", name: "New Architectural Home", place: "Burbank", price: "Price by negotiation", beds: 4, baths: 3, line: "Brand new, about 195 sq m, freehold" },
  { key: "q14", tier: "quarter", name: "Los Feliz Terrace Home", place: "Los Feliz", price: "Price by negotiation", beds: 4, baths: 3, line: "End-terrace home in a small, tight-knit community" },
  { key: "q15", tier: "quarter", name: "Two-Income Burbank Property", place: "Burbank", price: "Asking price USD 2,498,000", beds: 6, baths: 3, line: "Main house upstairs, a second rental below" },
  { key: "q16", tier: "quarter", name: "Peninsula Family Home", place: "Santa Monica", price: "Price by negotiation", beds: 3, baths: 2, line: "Elevated 822 sq m site with city views" },
  { key: "c01", tier: "classified", name: "Two-Level Family Home", place: "Santa Monica", price: "Deadline sale", beds: 3, baths: 2, line: "Three double bedrooms, a study, and two levels" },
  { key: "c02", tier: "classified", name: "Character Villa", place: "Pasadena", price: "Auction", beds: 3, baths: 1, line: "Character villa on a 597 sq m freehold site" },
  { key: "c03", tier: "classified", name: "Los Feliz Apartment", place: "Los Feliz", price: "Asking price USD 2,240,000", beds: 2, baths: 2, line: "Apartment in a well-held Los Feliz building" },
  { key: "c04", tier: "classified", name: "Six-Bedroom Family Home", place: "Venice", price: "Asking price USD 2,198,000", beds: 6, baths: 5, line: "236 sq m of family space near the beach" },
  { key: "c05", tier: "classified", name: "Ridge Weatherboard Home", place: "Santa Monica", price: "Auction", beds: 3, baths: 1, line: "1960s weatherboard on a quiet ridge" },
  { key: "c06", tier: "classified", name: "Garden Character Home", place: "Santa Monica", price: "Auction", beds: 3, baths: 2, line: "1940s character home in manicured gardens" },
  { key: "c07", tier: "classified", name: "Beach-Side Project Home", place: "Venice", price: "Price by negotiation", beds: 3, baths: 2, line: "Under 300 m from the beach, ready for new ideas" },
  { key: "c08", tier: "classified", name: "Red Door Family Home", place: "Culver City", price: "Price by negotiation", beds: 3, baths: 2, line: "Roomy layout with a bright red front door" },
  { key: "c09", tier: "classified", name: "Roomy Family Home", place: "Glendale", price: "Enquiries over USD 1,840,000", beds: 4, baths: 3, line: "Space for teenagers on 1,135 sq m" },
  { key: "c10", tier: "classified", name: "Modern Townhouse", place: "Culver City", price: "Asking price USD 769,000", beds: 2, baths: 3, line: "Modern, easy-care townhouse" },
  { key: "c11", tier: "classified", name: "Cedar Family Home", place: "Glendale", price: "Asking price USD 1,750,000", beds: 3, baths: 2, line: "Freestanding cedar home, freshly refreshed" },
  { key: "c12", tier: "classified", name: "New Freehold Home", place: "Glendale", price: "Asking price USD 1,749,000", beds: 3, baths: 2, line: "Brand new, brick and timber cladding" },
  { key: "c13", tier: "classified", name: "Ground-Floor Apartment", place: "Venice", price: "Price by negotiation", beds: 2, baths: 2, line: "Ground-floor apartment, lock and leave" },
  { key: "c14", tier: "classified", name: "New Valley-View Home", place: "Glendale", price: "Enquiries over USD 1,600,000", beds: 4, baths: 3, line: "Brand new home with an outlook over the valley" },
  { key: "c15", tier: "classified", name: "Single-Level Home", place: "Glendale", price: "Price by negotiation", beds: 2, baths: 1, line: "Single-level brick and tile home" },
  { key: "c16", tier: "classified", name: "Renovated Brick Home", place: "Culver City", price: "Deadline sale", beds: 2, baths: 1, line: "Renovated 1970s brick and tile home" },
  { key: "c17", tier: "classified", name: "Modern Three-Bedroom Home", place: "Glendale", price: "Enquiries over USD 1,550,000", beds: 3, baths: 3, line: "Modern layout, close to the train" },
  { key: "c18", tier: "classified", name: "Modern Standalone Home", place: "Glendale", price: "Enquiries over USD 1,400,000", beds: 3, baths: 2, line: "Modern design, with train and bus nearby" },
  { key: "c19", tier: "classified", name: "Elevated Coastal Home", place: "Venice", price: "Asking price USD 1,380,000", beds: 3, baths: 3, line: "Elevated home with wide coastal views" },
  { key: "c20", tier: "classified", name: "Village Townhome", place: "Santa Monica", price: "Asking price USD 1,379,000", beds: 3, baths: 3, line: "One of the last homes in a new community" },
  { key: "c21", tier: "classified", name: "Retro Design Home", place: "Santa Monica", price: "Auction", beds: 2, baths: 2, line: "1970s design with quirky features" },
  { key: "c22", tier: "classified", name: "New Freehold Family Home", place: "Eagle Rock", price: "Enquiries over USD 1,350,000", beds: 4, baths: 3, line: "New-build freehold family home" },
  { key: "c23", tier: "classified", name: "Sunny Los Feliz Apartment", place: "Los Feliz", price: "Auction", beds: 1, baths: 1, line: "Sunny city-fringe apartment, ready to move in" },
  { key: "c24", tier: "classified", name: "High-Floor Apartment", place: "Culver City", price: "Price by negotiation", beds: 1, baths: 1, line: "High-floor apartment with an open outlook" },
];
