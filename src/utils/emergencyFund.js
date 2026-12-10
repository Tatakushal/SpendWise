import { computeFairBenchmark } from '../data/personas';

/**
 * Computes an accurate, transparent Emergency Fund target based on:
 * 1. True Monthly Survival Cost (Essential Needs + Mandatory Loan EMIs)
 * 2. Parameter-driven Months Multiplier (Profession, Income Stability, Housing, Dependents, Active Loans)
 * 3. Current Liquid Assets vs. Target Gap & Estimated Time to Reach Target
 */
export function calculateEmergencyFund(state) {
  const {
    settings = {},
    transactions = [],
    bills = [],
    debts = [],
    assets = [],
  } = state || {};

  const lifeProfile = settings.lifeProfile || { profession: 'salaried' };
  const benchmark = computeFairBenchmark(lifeProfile, settings.targets, settings.visibleModules);
  const { flags, persona } = benchmark;

  // 1. True Monthly Survival Cost
  const needTxTotal = transactions
    .filter((t) => t.bucket === 'need')
    .reduce((sum, t) => sum + Math.max(0, Number(t.amount) || 0), 0);

  const essentialBillsTotal = bills
    .filter((b) => b.type === 'bill')
    .reduce((sum, b) => sum + Math.max(0, Number(b.amount) || 0), 0);

  const mandatoryEmiTotal = debts.reduce(
    (sum, d) => sum + Math.max(0, Number(d.monthlyEmi) || 0),
    0
  );

  // Use the higher of logged Need transactions or essential bills to avoid underestimating
  const baseLivingEssentials =
    needTxTotal > 0 || essentialBillsTotal > 0
      ? Math.max(needTxTotal, essentialBillsTotal)
      : Math.max(250, Math.round((Number(settings.monthlyIncome) || 1500) * 0.55));

  const monthlySurvivalCost = Math.round(baseLivingEssentials + mandatoryEmiTotal);

  // 2. Transparent Parameter-Driven Months Multiplier
  const factors = [];

  let baseMonths = 3.0;
  if (persona.id === 'student') {
    baseMonths = 1.5;
    factors.push({ label: 'Student base (light fixed obligations)', months: 1.5 });
  } else if (persona.id === 'freelancer') {
    baseMonths = 6.0;
    factors.push({ label: 'Freelancer base (client gap protection)', months: 6.0 });
  } else if (persona.id === 'jobless') {
    baseMonths = 6.0;
    factors.push({ label: 'Between Jobs survival runway target', months: 6.0 });
  } else if (persona.id === 'retired') {
    baseMonths = 7.5;
    factors.push({ label: 'Retired liquid living & medical buffer', months: 7.5 });
  } else if (persona.id === 'family') {
    baseMonths = 4.5;
    factors.push({ label: 'Family household base', months: 4.5 });
  } else {
    baseMonths = 3.0;
    factors.push({ label: `${persona.label} base`, months: 3.0 });
  }

  let totalMonths = baseMonths;

  // Income stability adjustment
  if (flags.incomeStability === 'unstable' && persona.id !== 'freelancer' && persona.id !== 'jobless') {
    totalMonths += 2.5;
    factors.push({ label: 'Unstable / variable income risk', months: 2.5 });
  } else if (flags.incomeStability === 'steady' && persona.id === 'freelancer') {
    totalMonths -= 1.5;
    factors.push({ label: 'Steady retainer income stability', months: -1.5 });
  }

  // Housing obligation adjustment
  if (flags.housing === 'rent') {
    totalMonths += 1.0;
    factors.push({
      label: persona.id === 'student' ? 'Off-campus shared rent obligation' : 'Fixed Rent / Mortgage obligation',
      months: 1.0,
    });
  } else if (flags.housing === 'hostel') {
    totalMonths += 0.5;
    factors.push({
      label: persona.id === 'student' ? 'Hosteller mess & hostel fees' : 'Shared room / PG housing fees',
      months: 0.5,
    });
  }

  // Dependents adjustment (+0.75 mo per dependent, max +3.0 mo)
  if (flags.dependents > 0) {
    const depMonths = Math.min(3.0, Number((flags.dependents * 0.75).toFixed(2)));
    totalMonths += depMonths;
    factors.push({
      label: `${flags.dependents} dependent${flags.dependents > 1 ? 's' : ''} relying on you`,
      months: depMonths,
    });
  }

  // Active loans / EMIs adjustment
  if (flags.hasLoans || debts.length > 0) {
    totalMonths += 0.5;
    factors.push({ label: 'Active Loan / EMI protection buffer', months: 0.5 });
  }

  // Clamp cleanly between 1.5 and 12 months, rounded to nearest 0.5
  const recommendedMonths = Math.max(
    1.5,
    Math.min(12, Math.round(totalMonths * 2) / 2)
  );

  // 3. Target Amount, Current Liquid Coverage & Gap
  const targetAmount = Math.round(monthlySurvivalCost * recommendedMonths);

  const liquidCash = assets
    .filter((a) => a.type === 'liquid' || a.type === 'bank')
    .reduce((sum, a) => sum + Math.max(0, Number(a.value) || 0), 0);

  const coveredMonths = Number((liquidCash / Math.max(1, monthlySurvivalCost)).toFixed(1));
  const fundedPercent = Math.min(100, Math.round((liquidCash / Math.max(1, targetAmount)) * 100));
  const gapAmount = Math.max(0, targetAmount - liquidCash);

  // Monthly savings pace (from logged savings transactions)
  const monthlySavingsPace = transactions
    .filter((t) => t.bucket === 'savings')
    .reduce((sum, t) => sum + Math.max(0, Number(t.amount) || 0), 0);

  const monthsToGoal =
    gapAmount === 0
      ? 0
      : monthlySavingsPace > 0
      ? Math.ceil(gapAmount / monthlySavingsPace)
      : null;

  const status =
    fundedPercent >= 100
      ? { label: 'Fully Protected', color: 'emerald' }
      : fundedPercent >= 65
      ? { label: 'Nearly There', color: 'teal' }
      : fundedPercent >= 35
      ? { label: 'Building Cushion', color: 'amber' }
      : { label: 'Priority Build', color: 'rose' };

  return {
    baseLivingEssentials: Math.round(baseLivingEssentials),
    mandatoryEmiTotal: Math.round(mandatoryEmiTotal),
    monthlySurvivalCost,
    recommendedMonths,
    factors,
    targetAmount,
    liquidCash: Math.round(liquidCash),
    coveredMonths,
    fundedPercent,
    gapAmount,
    monthlySavingsPace: Math.round(monthlySavingsPace),
    monthsToGoal,
    status,
  };
}
