// Synthetic sample set: Brightwater Group, a fictional company. Ten planted patterns (two cross-functional) plus
// one-off noise in four projects. Deterministic: generated from a fixed seed. No person names anywhere.
import { dateBetween, fill, pick, rng, type SampleSet, type SampleTicket } from '../../core/sampleData';

const FROM = '2026-06-01';
const TO = '2026-11-30';

const TEAMS = ['Sales', 'Customer Service', 'Warehouse', 'Marketing', 'Finance', 'Logistics', 'Engineering', 'Legal', 'Field Service', 'Product'];
const ROLES_JOB = ['sales coordinator', 'warehouse lead', 'account manager', 'service technician', 'financial analyst', 'marketing specialist', 'buyer', 'support agent', 'data engineer', 'logistics planner'];
const SUPPLIERS = ['Nordic Packaging Oy', 'Harbor Freight Services', 'Alder Office Supplies', 'Pinecrest Logistics', 'Bluefield Electrical', 'Corbel Cleaning', 'Lumen Print House', 'Granite IT Partners', 'Meridian Catering', 'Northgate Tools'];
const APPS = ['Salesforce', 'the VPN', 'Outlook', 'the ERP', 'SAP Concur', 'Teams', 'the HR portal', 'Workday', 'the warehouse scanner app', 'Jira'];
const SOFTWARE = ['Adobe Acrobat Pro', 'Visio', 'Tableau Desktop', 'Figma', 'Power BI Pro', 'Miro', 'SnagIt', 'AutoCAD LT', 'Lucidchart', 'Camtasia'];
const CITIES = ['Oslo', 'Hamburg', 'Stockholm', 'Copenhagen', 'Tallinn', 'Gdansk', 'Amsterdam', 'Riga'];
const ITEMS = ['forklift batteries', 'office chairs', 'safety boots', 'label printers', 'pallet wrap', 'laptop docks', 'cleaning services', 'conference catering', 'van leasing', 'barcode scanners'];
const MONTHS = ['June', 'July', 'August', 'September', 'October', 'November'];

interface Pattern {
  id: string;
  role: string;
  count: number;
  summaries: string[];
  texts: string[];
  slots: Record<string, readonly string[]>;
  teams?: readonly string[];
  effort: [number, number];
  done: number; // share of tickets done
}

const slots = {
  team: TEAMS, job: ROLES_JOB, supplier: SUPPLIERS, app: APPS, sw: SOFTWARE, city: CITIES, item: ITEMS, month: MONTHS,
  n: ['2', '3', '4', '5'], inv: ['INV-40', 'INV-41', 'INV-42', 'INV-43', 'INV-44', 'INV-45'], amt: ['480', '1 250', '2 900', '7 400', '12 600', '18 300'],
};

const PATTERNS: Pattern[] = [
  {
    id: 'P1-password-reset', role: 'it', count: 38, effort: [10, 25], done: 0.95,
    summaries: [
      'Password reset needed for {app}', 'Locked out of {app} after password expiry', 'Cannot log in to {app} – account locked',
      'MFA reset: new phone, cannot approve sign-in', 'Forgot password for {app}', 'Reset multi-factor authentication for {app}',
      'Account locked after too many password attempts', 'Password expired, cannot sign in to {app}',
    ],
    texts: [
      'I am locked out of {app} and need my password reset. I tried the old password several times.',
      'Got a new phone and the authenticator app no longer works, so I cannot sign in to {app}. Please reset my MFA.',
      'My password expired while I was on leave and now the account is locked. Please unlock and reset the password.',
      'Cannot log in this morning, it says the account is locked. Need a password reset to continue work.',
    ],
    slots,
  },
  {
    id: 'P2-new-starter', role: 'hr', count: 14, effort: [30, 60], done: 0.8,
    summaries: [
      'New starter {month}: laptop and system access for {job}', 'Onboarding: new {job} needs laptop and accounts',
      'New hire starting in {month} – request laptop, email and access', 'New starter access for {job} in {team}',
    ],
    texts: [
      'A new {job} joins {team} in {month}. Please arrange a laptop, email account and access to {app} before the first day. Forwarded to IT Service Desk.',
      'New starter paperwork is done. They still need a laptop and access to {app} and Teams on day one. HR cannot create accounts, sending to IT.',
      'Hiring manager asks for laptop, phone and system access for a new {job}. We will forward the access part to IT again.',
    ],
    slots,
  },
  {
    id: 'P2-new-starter', role: 'it', count: 16, effort: [45, 90], done: 0.75,
    summaries: [
      'New starter access: {job} starting in {month}', 'Laptop and accounts for new hire ({job}, {team})',
      'Forwarded from People: new starter needs laptop and access', 'Set up email and {app} access for new {job}',
    ],
    texts: [
      'Forwarded from People team: new {job} in {team} starts in {month}. Needs laptop, email account and access to {app}. Start date was only shared two days ago.',
      'New hire laptop and access request came from HR. Missing information about which {app} role to grant, asked HR again.',
      'People team sent the new starter details. Prepare laptop, create accounts and grant {app} access before day one.',
    ],
    slots,
  },
  {
    id: 'P3-employment-certificate', role: 'hr', count: 22, effort: [15, 30], done: 0.9,
    summaries: [
      'Employment certificate request', 'Request for employment certificate for bank loan', 'Need proof of employment letter',
      'Employment certificate in English for visa application', 'Certificate of employment with salary details',
      'Proof of employment for apartment rental',
    ],
    texts: [
      'Could you send me an employment certificate showing my start date and job title? The bank needs it for a loan application.',
      'I need a proof of employment letter for my rental application. English version please.',
      'Please provide an employment certificate with salary details for a visa application in {city}.',
    ],
    slots,
  },
  {
    id: 'P4-holiday-balance', role: 'hr', count: 20, effort: [10, 20], done: 0.95,
    summaries: [
      'How many holiday days do I have left?', 'Question about remaining annual leave', 'Holiday balance looks wrong in the HR portal',
      'Can I carry over unused holiday days to next year?', 'Leave balance question after parental leave', 'Annual leave days remaining for {month}',
    ],
    texts: [
      'The HR portal shows a different number of holiday days than I expected. How many annual leave days do I have left this year?',
      'Can unused holiday days be carried over to next year, and how many days do I have remaining?',
      'I came back from parental leave and my leave balance looks wrong. Please check my remaining holiday days.',
    ],
    slots,
  },
  {
    id: 'P5-invoice-no-po', role: 'finance', count: 17, effort: [20, 45], done: 0.7,
    summaries: [
      'Invoice {inv}{n} from {supplier} blocked – no purchase order', 'Cannot pay {supplier} invoice: PO missing',
      'Invoice on hold, purchase order number missing ({supplier})', 'Missing PO for invoice from {supplier}',
    ],
    texts: [
      'Invoice {inv}{n} from {supplier} ({amt} EUR) cannot be matched because there is no purchase order. Sent to Procurement to raise a PO.',
      'Supplier {supplier} is chasing payment. The invoice is on hold in the ERP because the purchase order number is missing. Waiting for Procurement.',
      'Invoice blocked in three-way match: no PO found. Asked the requesting team and Procurement for a purchase order.',
    ],
    slots,
  },
  {
    id: 'P5-invoice-no-po', role: 'procurement', count: 13, effort: [20, 40], done: 0.7,
    summaries: [
      'PO needed for invoice from {supplier} – Finance cannot pay', 'Raise purchase order for blocked invoice ({supplier})',
      'Retroactive PO request: {supplier} invoice on hold', 'Purchase order missing for {supplier} invoice {inv}{n}',
    ],
    texts: [
      'Finance forwarded invoice {inv}{n} from {supplier}: no purchase order exists, so the invoice is blocked. Please raise a retroactive PO.',
      'The {team} team ordered from {supplier} without a PO. The invoice is on hold in Finance until a purchase order is created.',
      'Blocked invoice from {supplier} ({amt} EUR) needs a purchase order before Finance can pay it.',
    ],
    slots,
  },
  {
    id: 'P6-expense-correction', role: 'finance', count: 20, effort: [15, 35], done: 0.85,
    summaries: [
      'Travel expense claim rejected – receipt missing', 'Correct my travel expense report from {city}', 'Expense claim returned: wrong cost centre',
      'Hotel receipt missing from expense report', 'Per diem calculated wrong on travel claim to {city}', 'Fix expense report: mileage not accepted',
    ],
    texts: [
      'My travel expense claim for the trip to {city} was returned because a receipt is missing. How do I correct and resubmit it?',
      'The per diem on my expense report looks wrong for the {city} trip. Please check and correct the travel claim.',
      'Expense report rejected: wrong cost centre. I do not know which cost centre to use for {team}.',
    ],
    slots,
    teams: ['Sales', 'Field Service', 'Customer Service', 'Marketing', 'Logistics'],
  },
  {
    id: 'P7-bank-detail-change', role: 'finance', count: 11, effort: [30, 60], done: 0.9,
    summaries: [
      'Supplier bank account change request: {supplier}', 'Update bank details for {supplier}', 'New IBAN for supplier {supplier}',
      '{supplier} changed bank account – verify and update',
    ],
    texts: [
      '{supplier} sent a letter with new bank account details (IBAN). Please verify by phone and update the supplier master data.',
      'Supplier says their bank details changed. Need call-back verification before updating the IBAN in the ERP.',
    ],
    slots,
    teams: ['Finance'],
  },
  {
    id: 'P8-new-supplier', role: 'procurement', count: 18, effort: [45, 90], done: 0.7,
    summaries: [
      'New supplier set-up: {supplier}', 'Add {supplier} as a new vendor', 'Vendor onboarding request for {supplier}',
      'Please create supplier record for {supplier}', 'New vendor for {item}: set up in ERP',
    ],
    texts: [
      '{team} wants to buy {item} from {supplier}. Please set up the new supplier: company details, VAT number and bank details are attached.',
      'Vendor onboarding for {supplier}: need supplier record in the ERP, credit check and signed code of conduct.',
      'New supplier for {item}. Requesting set-up so we can raise purchase orders.',
    ],
    slots,
  },
  {
    id: 'P9-quote-comparison', role: 'procurement', count: 14, effort: [60, 120], done: 0.6,
    summaries: [
      'Compare quotes for {item}', 'Need three quotes for {item}', 'Quote comparison: {item} for {team}',
      'Which supplier offer is better for {item}?', 'Request for quotation evaluation: {item}',
    ],
    texts: [
      'We received {n} quotes for {item}. Please compare price, delivery time and terms and recommend a supplier.',
      '{team} needs {item}. Could Procurement collect three quotes and compare them?',
      'Attached are offers from {supplier} and others for {item}. Need a quote comparison before approval.',
    ],
    slots,
    teams: ['Warehouse', 'Logistics', 'Field Service'],
  },
  {
    id: 'P10-software-licence', role: 'it', count: 16, effort: [15, 30], done: 0.9,
    summaries: [
      'Software licence request: {sw}', 'Need a licence for {sw}', 'Request to install {sw}', 'Please assign {sw} licence',
      'Access to {sw} for {team}',
    ],
    texts: [
      'I need a {sw} licence for my work in {team}. My manager has approved it.',
      'Please install {sw} on my laptop and assign a licence. Approved by team lead.',
      'Requesting {sw} for a project in {team}. Is there a free licence available?',
    ],
    slots,
    teams: ['Engineering', 'Marketing', 'Product', 'Finance'],
  },
];

// One-off tickets (noise): each summary appears once.
const NOISE: Array<[role: string, summary: string, text: string]> = [
  ['it', 'Projector in meeting room Fjord not working', 'The projector in meeting room Fjord shows no signal.'],
  ['it', 'Printer on floor 3 jams constantly', 'Printer on the third floor jams with every second print job.'],
  ['it', 'Request second monitor', 'Please provide a second monitor for my desk.'],
  ['it', 'Teams calls drop in the warehouse', 'Calls drop when walking in the warehouse; Wi-Fi coverage issue?'],
  ['it', 'Shared drive folder missing', 'The Marketing shared folder disappeared from my drive mapping.'],
  ['it', 'Phone screen cracked', 'My work phone screen is cracked; need a repair or replacement.'],
  ['it', 'Email signature template update', 'Update the company email signature with the new address.'],
  ['it', 'Slow laptop after update', 'Laptop became very slow after the last update.'],
  ['it', 'Request access to finance shared mailbox', 'Need access to the finance shared mailbox for month-end.'],
  ['it', 'Wi-Fi guest network password', 'Visitors next week need the guest Wi-Fi password.'],
  ['it', 'Keyboard missing keys', 'Keyboard is missing two keys, please replace.'],
  ['it', 'Calendar invites arrive twice', 'All meeting invites arrive twice in my calendar.'],
  ['it', 'Move desk phone to new desk', 'Moving desks on Monday, please move my phone extension.'],
  ['it', 'Data export from old CRM', 'Need a one-time export of customer notes from the old CRM.'],
  ['it', 'Headset for customer calls', 'Customer Service needs a new headset for calls.'],
  ['it', 'Screen sharing blocked in browser', 'Browser blocks screen sharing in web meetings.'],
  ['it', 'Archive mailbox of former team member', 'Archive the mailbox of a person who left in the summer.'],
  ['it', 'Request USB stick exception', 'Need to use a USB stick for a trade fair presentation.'],
  ['it', 'Conference room booking display offline', 'The booking display outside room Delta is offline.'],
  ['it', 'Spam emails from a fake supplier domain', 'Several spam emails pretend to be from a supplier.'],
  ['hr', 'Update home address', 'I moved; please update my home address.'],
  ['hr', 'Question about bike benefit', 'How does the bike benefit work and who is eligible?'],
  ['hr', 'Team building budget for Q4', 'What is the team building budget for the fourth quarter?'],
  ['hr', 'Request for flexible working arrangement', 'I would like to discuss a flexible working arrangement.'],
  ['hr', 'Occupational health appointment', 'How do I book an occupational health appointment?'],
  ['hr', 'Name change after marriage', 'Please update my surname in HR records.'],
  ['hr', 'Mentoring programme sign-up', 'I want to join the mentoring programme.'],
  ['hr', 'Job description update for warehouse lead', 'The warehouse lead job description needs updating.'],
  ['hr', 'Exit interview scheduling', 'Schedule an exit interview for a leaver in Logistics.'],
  ['hr', 'Training budget approval for course', 'Approval for an external course in project management.'],
  ['hr', 'Internal job posting for Sales', 'Please post an internal opening in Sales.'],
  ['hr', 'Sick leave policy question', 'Does a doctor note need to be provided after three days?'],
  ['hr', 'Christmas party dietary requirements', 'Collecting dietary requirements for the party.'],
  ['hr', 'Probation review reminder', 'Reminder for a probation review in Engineering.'],
  ['hr', 'Update emergency contact', 'Please update my emergency contact.'],
  ['hr', 'Relocation support question', 'What relocation support is offered for moving to Oslo?'],
  ['hr', 'Request organisation chart', 'Need the latest organisation chart for Customer Service.'],
  ['hr', 'Parking permit for new office', 'How do I get a parking permit at the new office?'],
  ['finance', 'Budget forecast template for 2027', 'Need the forecast template for the 2027 budget.'],
  ['finance', 'Cost centre for new project', 'Please open a cost centre for the new logistics project.'],
  ['finance', 'Currency question for USD invoice', 'Which exchange rate do we use for USD invoices?'],
  ['finance', 'Corporate card limit increase', 'Increase my corporate card limit for a trade fair.'],
  ['finance', 'Month-end accrual for consulting', 'Accrual needed for consulting services in October.'],
  ['finance', 'Duplicate payment to customer', 'A customer refund was paid twice.'],
  ['finance', 'Audit request for fixed assets list', 'Auditors ask for the fixed assets list.'],
  ['finance', 'VAT treatment of a training event', 'How should VAT be handled for an internal training event?'],
  ['finance', 'Customer asks for payment plan', 'A customer asks for a payment plan on overdue invoices.'],
  ['finance', 'Petty cash reconciliation', 'Petty cash in the warehouse does not reconcile.'],
  ['finance', 'Intercompany invoice Germany', 'Need an intercompany invoice to the Hamburg entity.'],
  ['finance', 'Grant reporting for R&D project', 'Prepare grant reporting figures for the R&D project.'],
  ['finance', 'Bank fee dispute', 'Bank charged a fee we did not expect.'],
  ['finance', 'Leasing contract accounting', 'How to account for the new van leasing contract?'],
  ['finance', 'Credit note for returned goods', 'Issue a credit note for goods returned by a customer.'],
  ['finance', 'Insurance invoice allocation', 'Allocate the annual insurance invoice to departments.'],
  ['procurement', 'Framework agreement renewal for cleaning', 'The cleaning framework agreement ends in December.'],
  ['procurement', 'Supplier sustainability questionnaire', 'Send the sustainability questionnaire to key suppliers.'],
  ['procurement', 'Late delivery claim for forklift parts', 'Forklift parts arrived three weeks late; claim compensation?'],
  ['procurement', 'Price increase notice from packaging supplier', 'Packaging supplier announced a price increase.'],
  ['procurement', 'Tender for warehouse racking', 'Prepare a tender for new warehouse racking.'],
  ['procurement', 'Contract review for software subscription', 'Review the terms of a software subscription contract.'],
  ['procurement', 'Supplier performance review Q3', 'Run the Q3 supplier performance review.'],
  ['procurement', 'Ethics concern about a supplier', 'Concern raised about working conditions at a supplier.'],
  ['procurement', 'Spend report for leadership', 'Leadership asks for a spend report by category.'],
  ['procurement', 'Rush order for safety equipment', 'Urgent order of safety equipment for a new site.'],
  ['procurement', 'Catalogue update for office supplies', 'Update the office supplies catalogue in the ERP.'],
  ['procurement', 'Supplier asks about payment terms', 'Supplier asks to change payment terms to 14 days.'],
  ['procurement', 'Contract signature routing', 'Which approver signs contracts above 50k?'],
  ['procurement', 'Consignment stock question', 'Can the supplier keep consignment stock at our warehouse?'],
  ['it', 'Badge reader at loading dock fails', 'The badge reader at loading dock 2 rejects valid badges.'],
  ['it', 'Request for a test environment', 'Engineering needs a test environment for an integration.'],
  ['it', 'Mobile device for field technician', 'Field Service needs a rugged phone for a new route.'],
  ['it', 'Website contact form broken', 'The contact form on the website returns an error.'],
  ['it', 'Old laptops for recycling', 'Twelve old laptops need secure wiping and recycling.'],
  ['hr', 'Long service award list', 'Which employees reach ten years of service this year?'],
  ['hr', 'Workplace ergonomics assessment', 'Request an ergonomics assessment for the call centre.'],
  ['hr', 'Summer intern programme planning', 'Start planning the 2027 summer intern programme.'],
  ['hr', 'Policy on working from abroad', 'Can I work two weeks from another EU country?'],
  ['finance', 'Year-end closing timetable', 'Share the year-end closing timetable with teams.'],
  ['finance', 'Royalty statement question', 'A partner questions the royalty statement for Q3.'],
  ['finance', 'Customer credit limit review', 'Review the credit limit of a large customer.'],
  ['procurement', 'Fuel card supplier change', 'Evaluate changing the fuel card supplier for vans.'],
  ['procurement', 'Customs broker contract question', 'Question about customs broker fees in the contract.'],
  ['procurement', 'Sample order for new packaging', 'Order samples of recycled packaging for testing.'],
];

// "Diamond" cross-functional patterns: one request travels through three teams and often comes back (rework).
// Each chain is one case; its tickets in the three projects are linked to each other.
interface ChainPattern {
  id: string;
  chains: number;
  rework: number; // share of tickets reopened
  steps: Array<{ role: string; summary: string; text: string; effort: [number, number] }>;
  slots: Record<string, readonly string[]>;
  teams: readonly string[];
}

const CUSTOMERS = ['Nordlake Retail', 'Hillcrest Foods', 'Stonebridge Hotels', 'Arctic Marine', 'Fenwick Pharmacies', 'Brightline Gyms', 'Oakmoor Schools', 'Silverpine Clinics'];
const DEALS = Array.from({ length: 40 }, (_, i) => `D-${4410 + i * 7}`);
const ORDERS = Array.from({ length: 40 }, (_, i) => `SO-${88120 + i * 13}`);

const CHAINS: ChainPattern[] = [
  {
    id: 'D1-commission', chains: 13, rework: 0.4, teams: ['Sales'],
    slots: { deal: DEALS, customer: CUSTOMERS },
    steps: [
      { role: 'sales', effort: [20, 40], summary: 'Commission wrong for deal {deal} ({customer})', text: 'Commission for deal {deal} with {customer} does not match the signed contract: the discount was not deducted. Please correct the commission. Forwarded to Finance for recalculation.' },
      { role: 'finance', effort: [30, 60], summary: 'Recalculate commission for deal {deal}', text: 'Sales Operations reports a wrong commission for deal {deal}. Recalculated the commission from the contract; payroll must pay the corrected commission, sent to People (payroll).' },
      { role: 'hr', effort: [20, 45], summary: 'Payroll correction: commission for deal {deal}', text: 'Finance sent a corrected commission for deal {deal}. Payroll correction in the next run; sent back to Sales Operations to confirm the commission amount with the rep.' },
    ],
  },
  {
    id: 'D2-customer-return', chains: 10, rework: 0.3, teams: ['Customer Service'],
    slots: { order: ORDERS, customer: CUSTOMERS, supplier: SUPPLIERS },
    steps: [
      { role: 'sales', effort: [15, 35], summary: 'Customer return and refund for order {order} ({customer})', text: '{customer} returned damaged goods from order {order} and asks for a refund. Return accepted; Procurement must claim the faulty goods back from the supplier before Finance refunds.' },
      { role: 'procurement', effort: [30, 60], summary: 'Supplier claim for returned goods, order {order}', text: 'Customer return for order {order}: damaged goods from {supplier}. Claim a credit from the supplier for the returned goods, then Finance can refund the customer.' },
      { role: 'finance', effort: [20, 40], summary: 'Refund and credit note for returned order {order}', text: 'Returned goods on order {order}: issue the credit note and refund the customer once the supplier credit is confirmed. Refund amount differs from the return form, sent back to Sales Operations.' },
    ],
  },
];

function fromChains(r: () => number, c: ChainPattern): SampleTicket[] {
  const out: SampleTicket[] = [];
  const used = new Set<string>();
  for (let n = 0; n < c.chains; n++) {
    // One set of slot values per chain (same deal/order in all three tickets).
    const values: Record<string, string> = {};
    for (let guard = 0; guard < 100; guard++) {
      for (const [k, xs] of Object.entries(c.slots)) values[k] = pick(r, xs);
      const caseId = values.deal ?? values.order;
      if (!used.has(caseId)) {
        used.add(caseId);
        break;
      }
    }
    const fixed = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, [v] as const]));
    const start = dateBetween(r, FROM, '2026-11-20');
    const team = pick(r, c.teams);
    c.steps.forEach((st, i) => {
      const reported = new Date(Date.parse(start + 'T00:00:00Z') + i * (1 + Math.floor(r() * 3)) * 86400000).toISOString().slice(0, 10);
      out.push({
        role: st.role,
        summary: fill(r, st.summary, fixed),
        text: fill(r, st.text, fixed),
        reported,
        requestingTeam: i === 0 ? team : c.steps[i - 1].role === 'sales' ? 'Sales' : c.steps[i - 1].role === 'finance' ? 'Finance' : c.steps[i - 1].role === 'procurement' ? 'Procurement' : 'People',
        state: r() < 0.85 ? 'done' : 'in-progress',
        effortMinutes: Math.round((st.effort[0] + r() * (st.effort[1] - st.effort[0])) / 5) * 5,
        pattern: c.id,
        chain: `${c.id}-${String(n + 1).padStart(2, '0')}`,
      });
    });
  }
  // Exactly round(rework × tickets) done tickets are reopened (counted, so the card can show it precisely).
  const want = Math.round(c.rework * out.length);
  const done = out.filter((t) => t.state === 'done');
  for (let i = 0; i < want && done.length; i++) done.splice(Math.floor(r() * done.length), 1)[0].reopened = true;
  return out;
}

const SALES_NOISE: Array<[summary: string, text: string]> = [
  ['CRM duplicate accounts for Nordlake Retail', 'Two customer accounts exist for the same company in the CRM.'],
  ['Price list update for Q1', 'Publish the new price list to the sales team.'],
  ['Trade fair booth booking', 'Book a booth for the spring logistics trade fair.'],
  ['Sales dashboard shows wrong region', 'The regional sales dashboard groups Denmark under Sweden.'],
  ['Contract template in German', 'Need the standard sales contract template in German.'],
  ['Lead routing rule for webinar leads', 'Webinar leads should go to the inside sales team.'],
  ['Customer reference case approval', 'Approve a customer reference case for the website.'],
  ['Territory change for two accounts', 'Move two accounts to the northern territory.'],
  ['Quote approval for large discount', 'A quote with 25 % discount needs approval.'],
  ['Demo environment reset', 'Reset the product demo environment before a customer visit.'],
];

function fromPattern(r: () => number, p: Pattern): SampleTicket[] {
  const out: SampleTicket[] = [];
  const seen = new Set<string>();
  for (let guard = 0; out.length < p.count && guard < p.count * 200; guard++) {
    const team = pick(r, p.teams ?? TEAMS);
    const base = fill(r, pick(r, p.summaries), p.slots);
    // Real queues repeat the same summary; the loader needs unique ones, so a repeat gets the requesting team.
    const summary = !seen.has(base) ? base : `${base} (${team})`;
    if (seen.has(summary)) continue;
    seen.add(summary);
    const x = r();
    out.push({
      role: p.role,
      summary,
      text: fill(r, pick(r, p.texts), p.slots),
      reported: dateBetween(r, FROM, TO),
      requestingTeam: team,
      state: x < p.done ? 'done' : x < p.done + (1 - p.done) / 2 ? 'in-progress' : 'open',
      effortMinutes: Math.round((p.effort[0] + r() * (p.effort[1] - p.effort[0])) / 5) * 5,
      pattern: p.id,
    });
  }
  if (out.length < p.count) throw new Error(`Pattern ${p.id} cannot produce ${p.count} unique summaries`);
  return out;
}

export function buildBrightwaterSet(seed = 20261202): SampleSet {
  const r = rng(seed);
  const tickets: SampleTicket[] = PATTERNS.flatMap((p) => fromPattern(r, p));
  for (const [role, summary, text] of NOISE) {
    tickets.push({
      role, summary, text, reported: dateBetween(r, FROM, TO), requestingTeam: pick(r, TEAMS),
      state: r() < 0.8 ? 'done' : 'open', effortMinutes: Math.round((15 + r() * 60) / 5) * 5, pattern: null,
    });
  }
  // Diamond chains and the sales queue use their own random stream, so the tickets above stay identical.
  const r2 = rng(seed + 1);
  tickets.push(...CHAINS.flatMap((c) => fromChains(r2, c)));
  for (const [summary, text] of SALES_NOISE) {
    tickets.push({
      role: 'sales', summary, text, reported: dateBetween(r2, FROM, TO), requestingTeam: pick(r2, ['Sales', 'Marketing', 'Customer Service']),
      state: r2() < 0.8 ? 'done' : 'open', effortMinutes: Math.round((15 + r2() * 45) / 5) * 5, pattern: null,
    });
  }
  // Interleave by date so projects look like real queues.
  tickets.sort((a, b) => a.reported.localeCompare(b.reported) || a.summary.localeCompare(b.summary));
  return {
    id: 'brightwater-2026',
    company: 'Brightwater Group (fictional)',
    roles: [
      { role: 'it', defaultKey: 'BWIT', name: 'IT Service Desk' },
      { role: 'hr', defaultKey: 'BWHR', name: 'People (HR)' },
      { role: 'finance', defaultKey: 'BWFIN', name: 'Finance' },
      { role: 'procurement', defaultKey: 'BWPRC', name: 'Procurement' },
      { role: 'sales', defaultKey: 'BWSAL', name: 'Sales Operations' },
    ],
    tickets,
  };
}

export const PLANTED_PATTERNS = [...new Set([...PATTERNS.map((p) => p.id), ...CHAINS.map((c) => c.id)])];
