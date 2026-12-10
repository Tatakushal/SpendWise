import { PERSONAS } from './personas';

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
];

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

const PERSONA_SAMPLES = {
  student: {
    monthlyIncome: 500,
    transactions: [
      { id: 'st-1', title: 'Campus Mess & Daily Meals', amount: 185, bucket: 'need', category: 'Mess & Daily Food', date: daysAgo(6), note: 'Monthly food pass' },
      { id: 'st-2', title: 'Groceries & Fruits', amount: 55, bucket: 'need', category: 'Groceries & Snacks', date: daysAgo(4), note: 'Dorm essentials' },
      { id: 'st-3', title: 'Course Textbook & Notes', amount: 42, bucket: 'need', category: 'Books & Courses', date: daysAgo(3), note: 'Semester material' },
      { id: 'st-4', title: 'Bus & Metro Pass', amount: 28, bucket: 'need', category: 'Campus Commute', date: daysAgo(2), note: 'Student discount' },
      { id: 'st-5', title: 'Friday Coffee & Hangout', amount: 38, bucket: 'want', category: 'Cafes & Hangouts', date: daysAgo(2), note: 'With classmates' },
      { id: 'st-6', title: 'Late-night Food Delivery', amount: 46, bucket: 'want', category: 'Food Delivery', date: daysAgo(1), note: 'Exam week splurge' },
      { id: 'st-7', title: 'Gadget & Trip Jar Transfer', amount: 60, bucket: 'savings', category: 'Pocket Savings', date: daysAgo(0), note: 'Saved from allowance' },
    ],
    goals: [
      { id: 'sg-1', name: 'New Headphones / Study Tablet', saved: 190, target: 350, color: 'sky', lastContributed: daysAgo(2) },
      { id: 'sg-2', name: 'Semester Break Trip', saved: 120, target: 250, color: 'emerald', lastContributed: daysAgo(5) },
    ],
    bills: [
      { id: 'sb-1', name: 'Mobile Data Plan', amount: 15, dueDay: 10, type: 'bill', paid: true },
      { id: 'sb-2', name: 'Music Student Plan', amount: 6, dueDay: 18, type: 'subscription', paid: true },
    ],
    debts: [],
    assets: [
      { id: 'sa-1', name: 'Student Checking & Cash', value: 460, type: 'liquid' },
      { id: 'sa-2', name: 'Pocket Savings Account', value: 310, type: 'liquid' },
    ],
    habits: [
      { id: 'sh-1', name: 'Eat at mess / cook instead of delivery', category: 'finance', streak: 6, completedToday: true },
      { id: 'sh-2', name: 'Log every daily expense', category: 'finance', streak: 8, completedToday: true },
      { id: 'sh-3', name: 'Wait 24h before online shopping', category: 'finance', streak: 4, completedToday: false },
    ],
  },
  freelancer: {
    monthlyIncome: 3800,
    transactions: [
      { id: 'fr-1', title: 'Apartment Rent', amount: 1150, bucket: 'need', category: 'Rent & Workspace', date: daysAgo(10), note: 'Fixed monthly housing' },
      { id: 'fr-2', title: 'Household Groceries', amount: 340, bucket: 'need', category: 'Household Groceries', date: daysAgo(6), note: 'Family weekly stock' },
      { id: 'fr-3', title: 'Fiber Internet & Utilities', amount: 130, bucket: 'need', category: 'Utilities & Internet', date: daysAgo(5), note: 'Work-from-home essential' },
      { id: 'fr-4', title: 'Design & Cloud Work Tools', amount: 85, bucket: 'need', category: 'Work Software & Tools', date: daysAgo(4), note: 'Client delivery tools' },
      { id: 'fr-5', title: '6-Month Income Runway Buffer', amount: 680, bucket: 'savings', category: 'Income Runway Buffer', date: daysAgo(3), note: 'Good invoice month!' },
      { id: 'fr-6', title: 'Quarterly Tax Reserve', amount: 420, bucket: 'savings', category: 'Tax Set-Aside Reserve', date: daysAgo(3), note: '20% of invoice set aside' },
      { id: 'fr-7', title: 'Weekend Family Dinner', amount: 145, bucket: 'want', category: 'Dining & Coffee', date: daysAgo(2), note: 'Celebration' },
      { id: 'fr-8', title: 'Personal Shopping', amount: 190, bucket: 'want', category: 'Personal Shopping', date: daysAgo(1), note: 'Desk accessories' },
    ],
    goals: [
      { id: 'fg-1', name: '6-Month Income Runway Buffer', saved: 6400, target: 12000, color: 'emerald', lastContributed: daysAgo(3) },
      { id: 'fg-2', name: 'Quarterly Tax Reserve', saved: 1650, target: 2400, color: 'amber', lastContributed: daysAgo(3) },
      { id: 'fg-3', name: 'Family Healthcare Cushion', saved: 1100, target: 2500, color: 'sky', lastContributed: daysAgo(11) },
    ],
    bills: [
      { id: 'fb-1', name: 'Home Rent', amount: 1150, dueDay: 5, type: 'bill', paid: true },
      { id: 'fb-2', name: 'Health Insurance Premium', amount: 160, dueDay: 14, type: 'bill', paid: true },
      { id: 'fb-3', name: 'Electricity & Gas', amount: 95, dueDay: 22, type: 'bill', paid: false },
      { id: 'fb-4', name: 'Streaming & News Bundle', amount: 28, dueDay: 19, type: 'subscription', paid: true },
    ],
    debts: [
      { id: 'fd-1', name: 'Work Laptop / Equipment EMI', purpose: 'business', interestRate: 9.5, remaining: 1400, total: 2400, monthlyEmi: 200, dueDay: 12, paidThisMonth: true },
      { id: 'fd-2', name: 'Car Loan EMI', purpose: 'vehicle', interestRate: 10.5, remaining: 4800, total: 9000, monthlyEmi: 280, dueDay: 24, paidThisMonth: false },
    ],
    assets: [
      { id: 'fa-1', name: 'Income Runway Savings', value: 8400, type: 'liquid' },
      { id: 'fa-2', name: 'Tax Reserve Account', value: 1850, type: 'liquid' },
      { id: 'fa-3', name: 'Index Funds / ETFs', value: 4200, type: 'investment' },
    ],
    habits: [
      { id: 'fh-1', name: 'Set aside 20% of every client invoice for tax & buffer', category: 'finance', streak: 7, completedToday: true },
      { id: 'fh-2', name: 'Review recurring software subscriptions', category: 'finance', streak: 3, completedToday: true },
      { id: 'fh-3', name: 'Log daily expenses before bed', category: 'finance', streak: 5, completedToday: false },
    ],
  },
  salaried: {
    monthlyIncome: 3200,
    transactions: [
      { id: 'tx-1', title: 'Monthly Rent & Maintenance', amount: 980, bucket: 'need', category: 'Rent / Mortgage', date: daysAgo(12), note: 'Paid on time' },
      { id: 'tx-2', title: 'Weekly Fresh Groceries', amount: 220, bucket: 'need', category: 'Groceries', date: daysAgo(8), note: 'Meal prep for the week' },
      { id: 'tx-3', title: 'Electricity & Fiber Internet', amount: 115, bucket: 'need', category: 'Utilities & Bills', date: daysAgo(6), note: 'Auto-pay enabled' },
      { id: 'tx-4', title: 'Emergency Fund Transfer', amount: 390, bucket: 'savings', category: 'Emergency Fund', date: daysAgo(5), note: 'Payday habit' },
      { id: 'tx-5', title: 'Index Fund SIP', amount: 250, bucket: 'savings', category: 'Investments / SIP', date: daysAgo(4), note: 'Automatic monthly transfer' },
      { id: 'tx-6', title: 'Weekend Dinner with Friends', amount: 110, bucket: 'want', category: 'Dining Out', date: daysAgo(3), note: 'Planned hangout' },
      { id: 'tx-7', title: 'Sneakers Flash Sale', amount: 185, bucket: 'want', category: 'Shopping', date: daysAgo(1), note: 'Could have waited 48h' },
      { id: 'tx-8', title: 'Metro Pass & Fuel', amount: 95, bucket: 'need', category: 'Commute & Fuel', date: daysAgo(0), note: 'Monthly commute' },
    ],
    goals: [
      { id: 'goal-1', name: '3-Month Emergency Cushion', saved: 2600, target: 4500, color: 'emerald', lastContributed: daysAgo(5) },
      { id: 'goal-2', name: 'Autumn Mountain Trip', saved: 680, target: 1200, color: 'sky', lastContributed: daysAgo(10) },
      { id: 'goal-3', name: 'New Laptop Upgrade', saved: 450, target: 1500, color: 'violet', lastContributed: daysAgo(4) },
    ],
    bills: [
      { id: 'bill-1', name: 'Home Fiber Internet', amount: 55, dueDay: 10, type: 'bill', paid: true },
      { id: 'bill-2', name: 'Phone Plan', amount: 35, dueDay: 15, type: 'bill', paid: true },
      { id: 'bill-3', name: 'Electricity Bill', amount: 60, dueDay: 22, type: 'bill', paid: false },
      { id: 'bill-4', name: 'Cloud Storage & Music', amount: 18, dueDay: 18, type: 'subscription', paid: true },
    ],
    debts: [],
    assets: [
      { id: 'ala-1', name: 'Salary Bank & Emergency Savings', value: 4800, type: 'liquid' },
      { id: 'ala-2', name: 'Mutual Funds / Index SIP', value: 6500, type: 'investment' },
    ],
    habits: [
      { id: 'hab-1', name: 'Log every expense today', category: 'finance', streak: 9, completedToday: true },
      { id: 'hab-2', name: 'Cook at least 2 meals at home', category: 'lifestyle', streak: 5, completedToday: true },
      { id: 'hab-3', name: 'Wait 24h before non-essential buys', category: 'finance', streak: 4, completedToday: false },
    ],
  },
  family: {
    monthlyIncome: 5200,
    transactions: [
      { id: 'fm-1', title: 'Home Rent / Mortgage', amount: 1450, bucket: 'need', category: 'Rent / Home EMI', date: daysAgo(10), note: 'Family home' },
      { id: 'fm-2', title: 'Monthly Family Groceries', amount: 640, bucket: 'need', category: 'Family Groceries', date: daysAgo(6), note: 'Household supplies' },
      { id: 'fm-3', title: 'School Fees & Supplies', amount: 420, bucket: 'need', category: 'School & Kids', date: daysAgo(5), note: '2 kids tuition & books' },
      { id: 'fm-4', title: 'Utilities, Water & Gas', amount: 210, bucket: 'need', category: 'Utilities & Gas', date: daysAgo(4), note: 'Monthly household bills' },
      { id: 'fm-5', title: 'Family Emergency & Education Fund', amount: 720, bucket: 'savings', category: 'Family Emergency Fund', date: daysAgo(3), note: 'Consistent monthly deposit' },
      { id: 'fm-6', title: 'Sunday Family Outing', amount: 185, bucket: 'want', category: 'Family Outings', date: daysAgo(2), note: 'Park & dinner' },
      { id: 'fm-7', title: 'Home Shopping & Gifts', amount: 215, bucket: 'want', category: 'Gifts & Shopping', date: daysAgo(1), note: 'Birthday gifts' },
    ],
    goals: [
      { id: 'fmg-1', name: 'Family Emergency Buffer', saved: 7200, target: 12000, color: 'emerald', lastContributed: daysAgo(3) },
      { id: 'fmg-2', name: 'Kids Higher Education Jar', saved: 3400, target: 10000, color: 'violet', lastContributed: daysAgo(8) },
    ],
    bills: [
      { id: 'fmb-1', name: 'Electricity & Water', amount: 140, dueDay: 12, type: 'bill', paid: true },
      { id: 'fmb-2', name: 'Family Health Insurance', amount: 240, dueDay: 16, type: 'bill', paid: true },
      { id: 'fmb-3', name: 'School Bus & Activity Fee', amount: 110, dueDay: 24, type: 'bill', paid: false },
    ],
    debts: [
      { id: 'fmd-1', name: 'Home Improvement Loan', purpose: 'home', interestRate: 8.5, remaining: 6200, total: 10000, monthlyEmi: 350, dueDay: 15, paidThisMonth: true },
    ],
    assets: [
      { id: 'fma-1', name: 'Family Emergency & Checking', value: 11200, type: 'liquid' },
      { id: 'fma-2', name: 'Kids Education & Retirement Funds', value: 14500, type: 'investment' },
      { id: 'fma-3', name: 'Family Car & Valuables', value: 8500, type: 'property' },
    ],
    habits: [
      { id: 'fmh-1', name: 'Plan weekly grocery list before shopping', category: 'finance', streak: 8, completedToday: true },
      { id: 'fmh-2', name: 'Track household bills together', category: 'finance', streak: 6, completedToday: true },
      { id: 'fmh-3', name: 'No unplanned online impulse buys', category: 'finance', streak: 3, completedToday: false },
    ],
  },
  jobless: {
    monthlyIncome: 0,
    transactions: [
      { id: 'jb-1', title: 'Essential Rent', amount: 820, bucket: 'need', category: 'Rent / Essential Housing', date: daysAgo(9), note: 'Negotiated monthly plan' },
      { id: 'jb-2', title: 'Basic Groceries & Cooking', amount: 210, bucket: 'need', category: 'Basic Groceries', date: daysAgo(5), note: 'Home-cooked meals' },
      { id: 'jb-3', title: 'Internet & Phone (Job Search)', amount: 55, bucket: 'need', category: 'Utilities & Internet', date: daysAgo(4), note: 'Essential for interviews' },
      { id: 'jb-4', title: 'Coffee / Reset Break', amount: 35, bucket: 'want', category: 'Small Treat', date: daysAgo(2), note: 'Mindful low-cost break' },
      { id: 'jb-5', title: 'Part-time Gig Saved to Runway', amount: 180, bucket: 'savings', category: 'Runway Preservation', date: daysAgo(1), note: 'Stretching runway' },
    ],
    goals: [
      { id: 'jbg-1', name: 'Job-Search Survival Runway', saved: 5400, target: 7500, color: 'emerald', lastContributed: daysAgo(1) },
    ],
    bills: [
      { id: 'jbb-1', name: 'Rent', amount: 820, dueDay: 5, type: 'bill', paid: true },
      { id: 'jbb-2', name: 'Internet & Phone', amount: 55, dueDay: 14, type: 'bill', paid: true },
    ],
    debts: [],
    assets: [
      { id: 'jba-1', name: 'Emergency Savings Buffer', value: 5400, type: 'liquid' },
      { id: 'jba-2', name: 'Long-Term Investments (Untouched)', value: 4200, type: 'investment' },
    ],
    habits: [
      { id: 'jbh-1', name: 'Cook all meals at home to stretch runway', category: 'finance', streak: 11, completedToday: true },
      { id: 'jbh-2', name: 'Zero non-essential impulse purchases', category: 'finance', streak: 9, completedToday: true },
      { id: 'jbh-3', name: 'Review & pause unused subscriptions', category: 'finance', streak: 4, completedToday: true },
    ],
  },
  retired: {
    monthlyIncome: 2600,
    transactions: [
      { id: 'rt-1', title: 'Healthcare, Checkups & Medicines', amount: 380, bucket: 'need', category: 'Healthcare & Medicines', date: daysAgo(8), note: 'Monthly prescriptions' },
      { id: 'rt-2', title: 'Fresh Groceries & Household', amount: 460, bucket: 'need', category: 'Groceries & Food', date: daysAgo(5), note: 'Healthy essentials' },
      { id: 'rt-3', title: 'Home Utilities & Maintenance', amount: 220, bucket: 'need', category: 'Utilities & Maintenance', date: daysAgo(4), note: 'Paid-off home upkeep' },
      { id: 'rt-4', title: 'Weekend Trip & Family Lunch', amount: 340, bucket: 'want', category: 'Travel & Leisure', date: daysAgo(2), note: 'Enjoying retirement' },
      { id: 'rt-5', title: 'Medical Emergency Reserve Top-up', amount: 310, bucket: 'savings', category: 'Medical Reserve', date: daysAgo(1), note: 'Liquid preservation' },
    ],
    goals: [
      { id: 'rtg-1', name: 'Dedicated Medical Reserve', saved: 9500, target: 12000, color: 'emerald', lastContributed: daysAgo(1) },
      { id: 'rtg-2', name: 'Annual Leisure Travel Jar', saved: 2100, target: 3500, color: 'sky', lastContributed: daysAgo(12) },
    ],
    bills: [
      { id: 'rtb-1', name: 'Health Insurance', amount: 210, dueDay: 10, type: 'bill', paid: true },
      { id: 'rtb-2', name: 'Electricity & Water', amount: 115, dueDay: 18, type: 'bill', paid: true },
    ],
    debts: [],
    assets: [
      { id: 'rta-1', name: 'Liquid Pension & Medical Cash', value: 18500, type: 'liquid' },
      { id: 'rta-2', name: 'Safe Fixed-Income & Dividend Funds', value: 64000, type: 'investment' },
      { id: 'rta-3', name: 'Paid-Off Family Home', value: 180000, type: 'property' },
    ],
    habits: [
      { id: 'rth-1', name: 'Track monthly medical & utility bills', category: 'finance', streak: 14, completedToday: true },
      { id: 'rth-2', name: 'Keep 7+ months liquid cash untouched', category: 'finance', streak: 12, completedToday: true },
    ],
  },
};

export function createDemoState(profession = 'salaried') {
  const persona = PERSONAS[profession] || PERSONAS.salaried;
  const sample = PERSONA_SAMPLES[profession] || PERSONA_SAMPLES.salaried;

  return {
    settings: {
      currency: 'INR',
      currencySymbol: '₹',
      monthlyIncome: sample.monthlyIncome,
      profileName: 'Guest Explorer',
      lifeProfile: { ...persona.defaultProfile },
      targets: { ...persona.baseTargets },
      visibleModules: { ...persona.recommendedModules },
    },
    transactions: sample.transactions.map((t) => ({ ...t })),
    goals: sample.goals.map((g) => ({ ...g })),
    bills: sample.bills.map((b) => ({ ...b })),
    debts: sample.debts.map((d) => ({ ...d })),
    assets: (sample.assets || []).map((a) => ({ ...a })),
    habits: sample.habits.map((h) => ({ ...h })),
    splits:
      profession === 'student'
        ? [
            {
              id: 'sp-1',
              person: 'Rohan',
              description: 'Hostel Pizza Night (split 3 ways)',
              amount: 320,
              direction: 'owed_to_me',
              date: new Date().toISOString().slice(0, 10),
              settled: false,
            },
            {
              id: 'sp-2',
              person: 'Ananya',
              description: 'Shared Auto & Printouts',
              amount: 140,
              direction: 'i_owe',
              date: new Date().toISOString().slice(0, 10),
              settled: false,
            },
          ]
        : [],
    recurring:
      profession === 'student'
        ? [
            {
              id: 'rec-1',
              title: 'Monthly Pocket Money',
              amount: 8000,
              bucket: 'income',
              category: 'Pocket Money / Allowance',
              dayOfMonth: 1,
              active: true,
              lastLoggedMonth: '',
            },
            {
              id: 'rec-2',
              title: 'Mess & Canteen Plan',
              amount: 3500,
              bucket: 'need',
              category: 'Mess & Daily Food',
              dayOfMonth: 5,
              active: true,
              lastLoggedMonth: '',
            },
          ]
        : [
            {
              id: 'rec-s1',
              title: 'Monthly Salary / Income',
              amount: sample.monthlyIncome || 55000,
              bucket: 'income',
              category: 'Salary / Paycheck',
              dayOfMonth: 1,
              active: true,
              lastLoggedMonth: '',
            },
          ],
    lentLoans: [],
    envelopes:
      profession === 'student'
        ? [
            { id: 'env-1', category: 'Dining & Hangouts', limit: 1500 },
            { id: 'env-2', category: 'Mess & Daily Food', limit: 3500 },
          ]
        : [
            { id: 'env-s1', category: 'Dining & Hangouts', limit: 5000 },
            { id: 'env-s2', category: 'Shopping & Lifestyle', limit: 4000 },
          ],
    sips:
      profession === 'student'
        ? [
            {
              id: 'sip-1',
              name: 'Nifty 50 Index Fund SIP',
              type: 'Mutual Fund SIP',
              monthlyAmount: 500,
              currentValue: 3500,
              expectedReturn: 12,
              dayOfMonth: 10,
            },
          ]
        : [
            {
              id: 'sip-s1',
              name: 'Nifty 50 Index Fund SIP',
              type: 'Mutual Fund SIP',
              monthlyAmount: 5000,
              currentValue: 45000,
              expectedReturn: 12,
              dayOfMonth: 10,
            },
          ],
    creditCards:
      profession === 'salaried' || profession === 'family'
        ? [
            {
              id: 'cc-1',
              name: 'HDFC Millennia',
              bank: 'HDFC Bank',
              limit: 100000,
              currentSpend: 18500,
              statementDay: 15,
              dueDay: 5,
            },
          ]
        : [],
  };
}

/**
 * Returns a completely fresh, empty workspace ready for a user's own real data.
 */
export function createBlankState(profession = 'salaried', profileName = 'Member', currencyCode = 'INR') {
  const persona = PERSONAS[profession] || PERSONAS.salaried;
  const curr = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  return {
    settings: {
      currency: curr.code,
      currencySymbol: curr.symbol,
      monthlyIncome: 0,
      profileName,
      lifeProfile: { ...persona.defaultProfile },
      targets: { ...persona.baseTargets },
      visibleModules: { ...persona.recommendedModules },
    },
    transactions: [],
    goals: [],
    bills: [],
    debts: [],
    assets: [],
    habits: [],
    splits: [],
    recurring: [],
    lentLoans: [],
    envelopes: [],
    sips: [],
    creditCards: [],
  };
}

