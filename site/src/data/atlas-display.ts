// Presentation layer for the Atlas replay: short display labels and hand-placed positions.
// The trace JSON is an extract of real records; full labels are always shown on focus and in the evidence drawer.
// Coordinates are in a 1000 x 640 viewBox. Forces sit in the field; companies sit on the rail at the bottom.
// Left half = research written before the investigation opened; right half = the investigation.

export const VIEW = { w: 1000, h: 700, railY: 648, split: 500, top: 60 };
// PLACES y values below are drawn VIEW.top lower, leaving a band at the top for research from earlier days.

// Nodes the next agent's route reaches that were written before 16 Dec (not in the investigation trace).
export const EARLIER_DAYS: Record<string, { short: string; x: number }> = {
  'Tenant credit': { short: 'Tenant credit', x: 90 },
  'Recoverable escrow, partner assets and contractual remedies on AI vendor guarantees': { short: 'Escrow & remedies on guarantees', x: 285 },
  'Semiconductor equity compensation expense and owner economics': { short: 'Equity compensation vs owner cash', x: 540 },
  'Foundry capex': { short: 'Foundry capex', x: 735 },
};

type Place = { short: string; x: number; y: number };

export const PLACES: Record<string, Place> = {
  // Earlier research: AI vendor financing and data-centre build-out (06:56–08:55)
  'force:ai-vendor-infrastructure-exclusivity': { short: 'Procurement exclusivity', x: 95, y: 70 },
  'force:infrastructure-common-project-demand': { short: 'Shared project demand', x: 300, y: 60 },
  'force:data-centre-project-funding-access': { short: 'Data-centre financing', x: 225, y: 140 },
  'force:data-centre-accelerator-demand': { short: 'AI accelerator demand', x: 85, y: 205 },
  'force:ai-vendor-downstream-credit-support': { short: 'Vendor credit support', x: 225, y: 230 },
  'force:construction-subcontract-work-order-awards': { short: 'Construction work orders', x: 425, y: 115 },
  'force:contractor-firm-backlog': { short: 'Contractor backlog', x: 400, y: 190 },
  'force:colocation-project-financing': { short: 'Colocation financing', x: 425, y: 400 },
  'actor:aib': { short: 'AIB (counterparty)', x: 425, y: 470 },
  'force:cloud-contracted-capacity-acceptance': { short: 'Cloud capacity accepted', x: 95, y: 300 },
  'force:ai-vendor-service-commitment-activation': { short: 'Vendor lease commitments', x: 95, y: 375 },
  'force:ai-vendor-third-party-capacity-payments': { short: 'Third-party capacity payments', x: 110, y: 450 },
  'force:ai-vendor-contingent-cash-exposure': { short: 'Vendor guarantee exposure', x: 270, y: 330 },
  'force:fabless-customer-order-conversion': { short: 'Chip order conversion', x: 275, y: 425 },
  'force:fabless-supplier-capacity-commitments': { short: 'Supplier capacity reservations', x: 160, y: 515 },
  'force:fabless-working-capital-absorption': { short: 'Prepayments & working capital', x: 360, y: 290 },
  'force:fabless-product-generation-transition': { short: 'Product-generation transition', x: 300, y: 515 },
  'force:fabless-excess-inventory-provisions': { short: 'Excess inventory provisions', x: 440, y: 530 },
  'force:fabless-operating-margin': { short: 'Chip designer gross margin', x: 440, y: 335 },
  // Bridges: written earlier, reached by the investigation
  'force:cloud-delivery-delays': { short: 'Cloud capacity delays', x: 545, y: 230 },
  'force:semiconductor-manufacturer-cash-conversion': { short: 'Cash after investment', x: 595, y: 400 },
  // The investigation (from 09:51)
  'driver:Advanced packaging demand': { short: 'Advanced packaging demand', x: 860, y: 85 },
  'driver:Electronics testing demand': { short: 'Chip testing demand', x: 655, y: 85 },
  'driver:Semiconductor capex': { short: 'Semiconductor capex', x: 760, y: 190 },
  'force:osat-capacity-utilization': { short: 'Packaging & test utilisation', x: 765, y: 305 },
  'force:osat-customer-advance-obligations': { short: 'Customer advances', x: 870, y: 420 },
};

// Company rail, left to right. Companies come from graph nodes and from record links.
export const COMPANIES: { id: string; short: string; x: number }[] = [
  { id: 'sym:NVDA', short: 'NVIDIA', x: 150 },
  { id: 'sym:ORCL', short: 'Oracle', x: 255 },
  { id: 'sym:PWR', short: 'Quanta', x: 360 },
  { id: 'sym:TSM', short: 'TSMC', x: 560 },
  { id: 'sym:ASX', short: 'ASE', x: 645 },
  { id: 'sym:AMKR', short: 'Amkor', x: 730 },
  { id: 'sym:IMOS', short: 'ChipMOS', x: 815 },
  { id: 'sym:UMC', short: 'UMC', x: 900 },
  { id: 'sym:KLAC', short: 'KLA', x: 960 },
];

export const SHORT_AGENT: Record<string, string> = {
  inv1: 'Investigator', econ1: 'Economic researcher', intel1: 'Intelligence analyst',
  mkt1: 'Market analyst', stocks1: 'Investor',
};

// Our own one-line summaries of each step, keyed "HH:MM|book". Shown labelled as a summary;
// the agent's original words are always one click away.
export const SUMMARY: Record<string, string> = {
  'prior': 'Earlier that morning, Atlas agents had researched how NVIDIA backs the financing of AI data centres, and Quanta’s construction backlog. Their findings were already in the network.',
  'opened': 'A new question: is spending on chip packaging and testing running ahead of the AI data centres it is meant to serve?',
  '09:58|stocks1': 'Not a broad boom. ASE is growing fast but borrowing to fund it, and Amkor isn’t seeing the same surge.',
  '10:00|econ1': 'The broad “investment running ahead” idea weakens. TSMC says data-centre build-outs look on track; the strength is concentrated at ASE.',
  '10:31|inv1': 'The question narrows: from an industry-wide mismatch to one company’s capital-return problem.',
  '10:35|econ1': 'ASE’s own filings sharpen it: nine months of spending far above the cash generated, partly funded by customer deposits that carry obligations.',
  '10:56|intel1': 'Across industries, the same pattern: commitments, cash received and revenue arrive at different times. TSMC is the counterexample.',
  '11:08|econ1': 'A new competitor appears: UMC and Silicon Box demonstrate a panel-scale alternative for AI chip packages.',
  '11:09|inv1': 'The size of ASE’s commitments becomes concrete: about NT$387bn still unpaid, with no schedule tied to its advanced lines.',
  '11:12|inv1': 'The competitor is documented as a medium-term route, with no named customers yet.',
  '11:14|inv1': 'Its reach is limited: it can replace some advanced packages, not ASE’s full service.',
  '11:26|inv1': 'Evidence from further downstream: GPU rental prices. Older chips are softening; newer ones are holding firm. A weak signal.',
  '11:27|inv1': 'The investigator opens a follow-up: can a proper GPU rental dataset be built to measure utilisation?',
  '11:28|intel1': 'The question is reframed: not where the bottleneck is now, but how long the scarcity lasts.',
  '11:31|mkt1': 'The market analyst checks the reaction: no sign investors penalised ASE for the new competitor.',
  'ended': 'Where it ended: a concentrated problem at one company, a possible competitor from 2028, and no broad data-centre delay.',
};
