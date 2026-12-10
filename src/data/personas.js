export const PERSONAS = {
  student: {
    id: 'student',
    label: 'Student',
    tagline: 'Food, commute, study & pocket savings',
    badge: 'Allowance & Campus',
    defaultProfile: {
      profession: 'student',
      incomeStability: 'steady',
      housing: 'hostel',
      maritalStatus: 'single',
      dependents: 0,
      hasLoans: false,
    },
    baseTargets: { need: 62, want: 26, savings: 12 },
    baseWeights: { balance: 35, goals: 20, billsDebt: 15, habits: 30 },
    categories: {
      need: ['Mess & Daily Food', 'Groceries & Snacks', 'Books & Courses', 'Campus Commute', 'Hostel / Shared Rent', 'Phone & Wi-Fi'],
      want: ['Cafes & Hangouts', 'Food Delivery', 'Shopping & Clothes', 'Entertainment', 'Subscriptions'],
      savings: ['Pocket Savings', 'Gadget / Exam Fund', 'Emergency Stash', 'Student Loan Payoff'],
    },
    recommendedModules: {
      budget: true,
      goals: true,
      bills: true,
      habits: true,
      debts: false,
    },
  },
  salaried: {
    id: 'salaried',
    label: 'Salaried Professional',
    tagline: 'Balanced living, bills & steady wealth building',
    badge: 'Steady Paycheck',
    defaultProfile: {
      profession: 'salaried',
      incomeStability: 'steady',
      housing: 'rent',
      maritalStatus: 'single',
      dependents: 0,
      hasLoans: false,
    },
    baseTargets: { need: 50, want: 30, savings: 20 },
    baseWeights: { balance: 35, goals: 25, billsDebt: 20, habits: 20 },
    categories: {
      need: ['Rent / Mortgage', 'Groceries', 'Utilities & Bills', 'Commute & Fuel', 'Health & Insurance'],
      want: ['Dining Out', 'Shopping', 'Subscriptions', 'Travel & Leisure', 'Entertainment'],
      savings: ['Emergency Fund', 'Investments / SIP', 'Goal Jar', 'Loan / EMI Extra Payoff'],
    },
    recommendedModules: {
      budget: true,
      goals: true,
      bills: true,
      habits: true,
      debts: false,
    },
  },
  freelancer: {
    id: 'freelancer',
    label: 'Freelancer / Self-Employed',
    tagline: 'Unstable income, runway buffer, taxes & rent',
    badge: 'Variable Income',
    defaultProfile: {
      profession: 'freelancer',
      incomeStability: 'unstable',
      housing: 'rent',
      maritalStatus: 'married',
      dependents: 1,
      hasLoans: true,
    },
    baseTargets: { need: 48, want: 20, savings: 32 },
    baseWeights: { balance: 30, goals: 30, billsDebt: 25, habits: 15 },
    categories: {
      need: ['Rent & Workspace', 'Household Groceries', 'Utilities & Internet', 'Health Insurance', 'Work Software & Tools', 'Family Essentials'],
      want: ['Dining & Coffee', 'Non-Essential Subscriptions', 'Personal Shopping', 'Leisure & Travel'],
      savings: ['Income Runway Buffer', 'Tax Set-Aside Reserve', 'Emergency Fund', 'Loan / Debt Payoff'],
    },
    recommendedModules: {
      budget: true,
      goals: true,
      bills: true,
      habits: true,
      debts: true,
    },
  },
  family: {
    id: 'family',
    label: 'Family / Household',
    tagline: 'Shared essentials, dependents, education & bills',
    badge: 'Household Care',
    defaultProfile: {
      profession: 'family',
      incomeStability: 'steady',
      housing: 'rent',
      maritalStatus: 'married',
      dependents: 2,
      hasLoans: true,
    },
    baseTargets: { need: 58, want: 20, savings: 22 },
    baseWeights: { balance: 35, goals: 20, billsDebt: 25, habits: 20 },
    categories: {
      need: ['Rent / Home EMI', 'Family Groceries', 'School & Kids', 'Healthcare & Insurance', 'Utilities & Gas', 'Transport'],
      want: ['Family Outings', 'Dining Out', 'Subscriptions', 'Gifts & Shopping'],
      savings: ['Family Emergency Fund', 'Education / Future Jar', 'Investments', 'Loan / Debt Payoff'],
    },
    recommendedModules: {
      budget: true,
      goals: true,
      bills: true,
      habits: true,
      debts: true,
    },
  },
  jobless: {
    id: 'jobless',
    label: 'Between Jobs',
    tagline: 'Survival budget, runway protection & zero guilt',
    badge: 'Career Break',
    defaultProfile: {
      profession: 'jobless',
      incomeStability: 'unstable',
      housing: 'rent',
      maritalStatus: 'single',
      dependents: 0,
      hasLoans: false,
    },
    baseTargets: { need: 75, want: 10, savings: 15 },
    baseWeights: { balance: 40, goals: 15, billsDebt: 20, habits: 25 },
    categories: {
      need: ['Rent / Essential Housing', 'Basic Groceries', 'Utilities & Internet', 'Healthcare', 'Job Search & Upskilling', 'Transport'],
      want: ['Small Treat', 'Subscriptions (Audit)', 'Dining Out'],
      savings: ['Runway Preservation', 'Emergency Buffer', 'Minimum EMI Protection'],
    },
    recommendedModules: {
      budget: true,
      goals: true,
      bills: true,
      habits: true,
      debts: false,
    },
  },
  retired: {
    id: 'retired',
    label: 'Retired / Fixed-Income',
    tagline: 'Healthcare, calm leisure & wealth preservation',
    badge: 'Golden Years',
    defaultProfile: {
      profession: 'retired',
      incomeStability: 'steady',
      housing: 'family_home',
      maritalStatus: 'married',
      dependents: 0,
      hasLoans: false,
    },
    baseTargets: { need: 60, want: 25, savings: 15 },
    baseWeights: { balance: 35, goals: 20, billsDebt: 25, habits: 20 },
    categories: {
      need: ['Healthcare & Medicines', 'Groceries & Food', 'Utilities & Maintenance', 'Insurance & Taxes', 'Transport'],
      want: ['Travel & Leisure', 'Family & Gifts', 'Hobbies & Dining', 'Subscriptions'],
      savings: ['Medical Reserve', 'Liquid Safety Cushion', 'Safe Fixed-Income Preservation'],
    },
    recommendedModules: {
      budget: true,
      goals: true,
      bills: true,
      habits: true,
      debts: false,
    },
  },
  custom: {
    id: 'custom',
    label: 'Custom Profile',
    tagline: 'Tailor every ratio, factor & module yourself',
    badge: 'Your Rules',
    defaultProfile: {
      profession: 'custom',
      incomeStability: 'steady',
      housing: 'rent',
      maritalStatus: 'single',
      dependents: 0,
      hasLoans: false,
    },
    baseTargets: { need: 50, want: 30, savings: 20 },
    baseWeights: { balance: 35, goals: 25, billsDebt: 20, habits: 20 },
    categories: {
      need: ['Housing & Rent', 'Food & Groceries', 'Utilities & Bills', 'Transport', 'Health & Care'],
      want: ['Dining Out', 'Shopping', 'Subscriptions', 'Entertainment', 'Travel'],
      savings: ['Emergency Fund', 'Goal Jar', 'Investments', 'Debt Payoff'],
    },
    recommendedModules: {
      budget: true,
      goals: true,
      bills: true,
      habits: true,
      debts: false,
    },
  },
};

export const HOUSING_OPTIONS = [
  { id: 'rent', label: 'Paying Rent / Mortgage', hint: 'Adds fair Needs room for housing' },
  { id: 'hostel', label: 'Shared Room / PG', hint: 'Moderate housing & food focus' },
  { id: 'family_home', label: 'Family Home / Paid-Off', hint: 'Lower fixed housing cost' },
];

export const STUDENT_HOUSING_OPTIONS = [
  { id: 'hostel', label: 'Hosteller (Hostel / PG)', hint: 'Campus hostel or PG — mess, food & hostel fees focus' },
  { id: 'family_home', label: 'Day Scholar (Living at Home)', hint: 'Commuting from home — lower housing cost, more commute & pocket savings' },
  { id: 'rent', label: 'Off-Campus Shared Flat', hint: 'Paying monthly room rent & utilities with roommates' },
];

export function getHousingOptions(profession) {
  return profession === 'student' ? STUDENT_HOUSING_OPTIONS : HOUSING_OPTIONS;
}

export const INCOME_STABILITY_OPTIONS = [
  { id: 'steady', label: 'Steady / Fixed', hint: 'Predictable monthly paycheck or allowance' },
  { id: 'unstable', label: 'Unstable / Variable', hint: 'Freelance, commission, or seasonal income' },
];

/**
 * Computes a fair, transparent, income-agnostic benchmark tailored to the user's
 * profession, income stability, housing, marital status, dependents, and loans.
 */
export function computeFairBenchmark(lifeProfile = {}, customTargets = null, visibleModules = null) {
  const profession = lifeProfile.profession || 'salaried';
  const persona = PERSONAS[profession] || PERSONAS.salaried;

  const incomeStability = lifeProfile.incomeStability || persona.defaultProfile.incomeStability;
  const housing = lifeProfile.housing || persona.defaultProfile.housing;
  const maritalStatus = lifeProfile.maritalStatus || persona.defaultProfile.maritalStatus;
  const dependents = Math.max(0, Math.min(8, Number(lifeProfile.dependents ?? persona.defaultProfile.dependents) || 0));
  const hasLoans = Boolean(lifeProfile.hasLoans ?? persona.defaultProfile.hasLoans);

  const explanations = [];

  // Start from neutral baseline (50 / 30 / 20) or persona base
  let need = persona.baseTargets.need;
  let want = persona.baseTargets.want;
  let savings = persona.baseTargets.savings;

  // Apply transparent contextual adjustments (only when deviating from persona default, or explicitly explain baseline)
  if (profession === 'student') {
    explanations.push('Student mode gives generous room for daily food & study essentials so food spending never hurts your score.');
  } else if (profession === 'jobless') {
    explanations.push('Between Jobs mode switches to a survival-first ratio (75% Essentials / 10% Wants) so pausing big savings during a career gap never unfairly crashes your score.');
  } else if (profession === 'retired') {
    explanations.push('Retired mode prioritizes healthcare, steady living, and calm leisure with a strong liquid medical reserve.');
  }

  // Housing adjustment relative to persona default
  const defaultHousing = persona.defaultProfile.housing;
  if (housing === 'rent' && defaultHousing !== 'rent') {
    need += 7;
    want -= 5;
    savings -= 2;
    explanations.push('+7% Needs allowance because you pay rent or a mortgage.');
  } else if (housing === 'rent') {
    explanations.push('Includes dedicated Needs room for your monthly rent/mortgage.');
  } else if (housing === 'family_home' && defaultHousing !== 'family_home') {
    need -= 10;
    want += 3;
    savings += 7;
    explanations.push('Lower fixed housing cost shifts +7% toward your Savings & Goals potential.');
  }

  // Dependents & marital status adjustment
  const defaultDeps = persona.defaultProfile.dependents;
  const extraDeps = dependents - defaultDeps;
  if (extraDeps !== 0) {
    const depShift = Math.max(-6, Math.min(12, extraDeps * 4));
    need += depShift;
    want -= Math.round(depShift * 0.7);
    savings -= depShift - Math.round(depShift * 0.7);
  }
  if (dependents > 0) {
    explanations.push(
      `Adjusted for ${maritalStatus === 'married' ? 'married household' : 'supporting'} ${dependents} dependent${dependents > 1 ? 's' : ''} — higher essential Needs room without penalizing your score.`
    );
  } else if (maritalStatus === 'married') {
    explanations.push('Tuned for a married household sharing everyday expenses and goals.');
  }

  // Unstable / Freelance income adjustment
  if (incomeStability === 'unstable') {
    if (persona.defaultProfile.incomeStability !== 'unstable') {
      savings += 6;
      want -= 6;
    }
    explanations.push('Unstable income mode prioritizes a Runway & Tax Buffer and weights buffer consistency higher than fixed monthly spending.');
  }

  // Active loans / debts adjustment
  if (hasLoans) {
    explanations.push('Active loans detected: on-time EMI & debt payoffs count positively toward your Savings & Debt Health.');
  }

  // Clamp and normalize to 100%
  need = Math.max(30, Math.min(78, Math.round(need)));
  savings = Math.max(8, Math.min(45, Math.round(savings)));
  want = Math.max(10, 100 - need - savings);
  // Final exact sum guarantee
  const sum = need + want + savings;
  if (sum !== 100) {
    need += 100 - sum;
  }

  // If user is in Custom mode and manually edited targets, honor them
  const finalTargets =
    profession === 'custom' && customTargets
      ? normalizeTargets(customTargets)
      : { need, want, savings };

  // Compute pillar weights dynamically
  let weights = { ...persona.baseWeights };

  if (incomeStability === 'unstable') {
    weights.goals = Math.min(35, weights.goals + 5);
    weights.balance = Math.max(25, weights.balance - 5);
  }
  if (hasLoans) {
    weights.billsDebt = Math.min(30, weights.billsDebt + 5);
    weights.habits = Math.max(12, weights.habits - 5);
  }

  // Redistribute weights if user hid optional modules
  const mods = visibleModules || persona.recommendedModules;
  const activeFlags = {
    balance: true, // Always core
    goals: mods.goals !== false,
    billsDebt: mods.bills !== false || hasLoans,
    habits: mods.habits !== false,
  };

  let activeSum = 0;
  for (const key of Object.keys(weights)) {
    if (!activeFlags[key]) weights[key] = 0;
    else activeSum += weights[key];
  }

  if (activeSum > 0 && activeSum !== 100) {
    const scaled = {};
    let running = 0;
    const activeKeys = Object.keys(weights).filter((k) => activeFlags[k]);
    activeKeys.forEach((k, idx) => {
      if (idx === activeKeys.length - 1) {
        scaled[k] = 100 - running;
      } else {
        scaled[k] = Math.round((weights[k] / activeSum) * 100);
        running += scaled[k];
      }
    });
    for (const k of Object.keys(weights)) {
      weights[k] = activeFlags[k] ? scaled[k] : 0;
    }
  }

  // Summary tags for UI badge
  const housingTag =
    profession === 'student'
      ? housing === 'hostel'
        ? 'Hosteller'
        : housing === 'family_home'
        ? 'Day Scholar'
        : 'Off-Campus Rent'
      : housing === 'rent'
      ? 'Rent / Mortgage'
      : housing === 'hostel'
      ? 'Shared Room / PG'
      : 'Family / Owned Home';

  const contextTags =
    profession === 'student'
      ? [
          persona.label,
          incomeStability === 'unstable' ? 'Part-Time / Irregular' : 'Fixed Allowance',
          housingTag,
          ...(hasLoans ? ['Education / Active Loans'] : []),
        ]
      : [
          persona.label,
          incomeStability === 'unstable' ? 'Unstable Income' : 'Steady Income',
          housingTag,
          maritalStatus === 'married' ? 'Married' : 'Single',
          ...(dependents > 0 ? [`${dependents} Dependent${dependents > 1 ? 's' : ''}`] : []),
          ...(hasLoans ? ['Active Loans / EMIs'] : []),
        ];

  return {
    persona,
    targets: finalTargets,
    weights,
    explanations,
    contextTags,
    flags: {
      incomeStability,
      housing,
      maritalStatus,
      dependents,
      hasLoans,
    },
  };
}

function normalizeTargets(t) {
  const n = Math.max(10, Number(t.need) || 50);
  const w = Math.max(5, Number(t.want) || 30);
  const s = Math.max(5, Number(t.savings) || 20);
  const total = n + w + s;
  const need = Math.round((n / total) * 100);
  const want = Math.round((w / total) * 100);
  const savings = 100 - need - want;
  return { need, want, savings };
}
