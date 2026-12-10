import { computeFairBenchmark } from '../data/personas';

/**
 * Calculates an Income-Agnostic, Life-Context-Aware Finance Score (0-100).
 *
 * Core principle: Raw income or currency size NEVER increases or decreases the score.
 * A student spending $300/mo with disciplined ratios & habits can score 92/100,
 * while a high earner overspending on impulse wants and skipping bills scores 52/100.
 */
export function calculateFinanceScore(state) {
  const {
    settings = {},
    transactions = [],
    goals = [],
    bills = [],
    debts = [],
    habits = [],
  } = state || {};

  const lifeProfile = settings.lifeProfile || { profession: 'salaried' };
  const visibleModules = settings.visibleModules || null;
  const customTargets = settings.targets || null;

  const benchmark = computeFairBenchmark(lifeProfile, customTargets, visibleModules);
  const { targets, weights, flags } = benchmark;

  // 1. Aggregate spending by bucket (purely proportional)
  let needTotal = 0;
  let wantTotal = 0;
  let savingsTotal = 0;

  for (const tx of transactions) {
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (tx.bucket === 'need') needTotal += amt;
    else if (tx.bucket === 'want') wantTotal += amt;
    else if (tx.bucket === 'savings') savingsTotal += amt;
  }

  // If user has paid debts/EMIs this month, count those toward positive Savings/Debt progress
  const paidDebtAmount = debts
    .filter((d) => d.paidThisMonth)
    .reduce((sum, d) => sum + (Number(d.monthlyEmi) || 0), 0);

  const effectiveSavingsTotal = savingsTotal + paidDebtAmount;
  const totalTracked = needTotal + wantTotal + effectiveSavingsTotal;

  const needsPct = totalTracked > 0 ? Math.round((needTotal / totalTracked) * 100) : 0;
  const wantsPct = totalTracked > 0 ? Math.round((wantTotal / totalTracked) * 100) : 0;
  const savingsPct = totalTracked > 0 ? Math.max(0, 100 - needsPct - wantsPct) : 0;

  const tips = [];

  // --- PILLAR 1: SPENDING BALANCE ---
  let balanceRatio = 0;
  let balanceSummary = 'Log your first expense or savings entry to calculate Spending Balance.';

  if (totalTracked > 0) {
    // Penalize excess Wants more strongly than slight Needs variance (especially for students/families)
    const wantExcess = Math.max(0, wantsPct - targets.want);
    const savingsShortfall = Math.max(0, targets.savings - savingsPct);
    const needExcess = Math.max(0, needsPct - (targets.need + 6)); // +6% grace buffer for essentials

    // Unstable income gets slightly more grace on monthly variance
    const graceMultiplier = flags.incomeStability === 'unstable' ? 0.82 : 1.0;

    const penalty =
      (wantExcess * 0.022 + savingsShortfall * 0.02 + needExcess * 0.014) * graceMultiplier;
    balanceRatio = Math.max(0.15, Math.min(1, 1 - penalty));

    if (wantExcess <= 2 && savingsShortfall <= 2) {
      balanceSummary = `Spot on! Your ${needsPct}/${wantsPct}/${savingsPct} split fits your fair ${targets.need}/${targets.want}/${targets.savings} target.`;
    } else if (wantExcess > 4) {
      balanceSummary = `Wants are at ${wantsPct}% vs. your fair ${targets.want}% guide.`;
      tips.push({
        pillar: 'Spending Balance',
        text: `Trim Wants from ${wantsPct}% toward ${targets.want}% to strengthen your balance.`,
        potentialGain: Math.min(10, Math.round(wantExcess * 0.6)),
      });
    } else if (savingsShortfall > 3) {
      balanceSummary = `${flags.hasLoans ? 'Savings & Debt payoff' : flags.incomeStability === 'unstable' ? 'Runway & Savings' : 'Savings'} is at ${savingsPct}% vs. your ${targets.savings}% goal.`;
      tips.push({
        pillar: 'Spending Balance',
        text:
          flags.incomeStability === 'unstable'
            ? `Direct a bit more into your Runway/Tax buffer (currently ${savingsPct}%, target ${targets.savings}%).`
            : `Nudge ${flags.hasLoans ? 'Savings/Debt payoff' : 'Savings'} from ${savingsPct}% toward ${targets.savings}% (even small amounts count).`,
        potentialGain: Math.min(9, Math.round(savingsShortfall * 0.55)),
      });
    } else {
      balanceSummary = `Essentials are at ${needsPct}% — close to your ${targets.need}% fair allowance.`;
    }
  }
  const balanceScore = Math.round(balanceRatio * weights.balance);

  // --- PILLAR 2: GOAL & RUNWAY CONSISTENCY ---
  let goalRatio = 0;
  let goalSummary =
    flags.incomeStability === 'unstable'
      ? 'Add a Runway or Tax Reserve jar to start scoring consistency.'
      : 'Create your first savings jar to start building momentum.';

  if (weights.goals > 0 && goals.length > 0) {
    const now = Date.now();
    const recentlyActiveCount = goals.filter((g) => {
      if (!g.lastContributed) return false;
      const diffDays = (now - new Date(g.lastContributed).getTime()) / (1000 * 60 * 60 * 24);
      return diffDays <= 21;
    }).length;

    const avgProgress =
      goals.reduce((acc, g) => acc + Math.min(1, (Number(g.saved) || 0) / Math.max(1, Number(g.target) || 1)), 0) /
      goals.length;

    const activityScore = recentlyActiveCount / goals.length;
    // Consistency matters more (65%) than how full the jar is (35%) — keeps it fair for beginners!
    goalRatio = Math.max(0.2, Math.min(1, activityScore * 0.65 + avgProgress * 0.35 + 0.1));

    goalSummary = `${recentlyActiveCount} of ${goals.length} goal jar${goals.length > 1 ? 's' : ''} funded recently (${Math.round(avgProgress * 100)}% avg progress).`;

    if (recentlyActiveCount < goals.length) {
      const idleGoal = goals.find((g) => {
        if (!g.lastContributed) return true;
        return (now - new Date(g.lastContributed).getTime()) / (1000 * 60 * 60 * 24) > 21;
      });
      if (idleGoal) {
        tips.push({
          pillar: flags.incomeStability === 'unstable' ? 'Runway & Goals' : 'Goal Consistency',
          text: `Top up "${idleGoal.name}" with even a small amount to keep your streak active.`,
          potentialGain: Math.max(3, Math.round(weights.goals * 0.2)),
        });
      }
    }
  }
  const goalScore = Math.round(goalRatio * weights.goals);

  // --- PILLAR 3: BILLS, SUBSCRIPTIONS & DEBT DISCIPLINE ---
  let billsDebtRatio = 0;
  let billsDebtSummary = 'Add a recurring bill, subscription, or loan EMI to track payment discipline.';

  if (weights.billsDebt > 0) {
    const totalBills = bills.length;
    const paidBills = bills.filter((b) => b.paid).length;
    const billRate = totalBills > 0 ? paidBills / totalBills : 1;

    const totalDebts = flags.hasLoans ? debts.length : 0;
    const paidDebts = flags.hasLoans ? debts.filter((d) => d.paidThisMonth).length : 0;
    const debtRate = totalDebts > 0 ? paidDebts / totalDebts : 1;

    // Subscription share check (subscriptions shouldn't quietly eat >15% of tracked spend)
    const subTotal = bills
      .filter((b) => b.type === 'subscription')
      .reduce((s, b) => s + (Number(b.amount) || 0), 0);
    const subShare = totalTracked > 0 ? subTotal / totalTracked : 0;
    const subPenalty = subShare > 0.15 ? Math.min(0.25, (subShare - 0.15) * 1.2) : 0;

    if (totalBills > 0 || totalDebts > 0) {
      const combinedRate =
        totalDebts > 0 && totalBills > 0
          ? billRate * 0.55 + debtRate * 0.45
          : totalDebts > 0
          ? debtRate
          : billRate;

      billsDebtRatio = Math.max(0.15, Math.min(1, combinedRate - subPenalty));

      const parts = [];
      if (totalBills > 0) parts.push(`${paidBills}/${totalBills} bills paid`);
      if (totalDebts > 0) parts.push(`${paidDebts}/${totalDebts} EMIs paid`);
      billsDebtSummary = parts.join(' · ') + (subPenalty > 0 ? ' (high subscription share)' : '.');

      const unpaidDebt = flags.hasLoans ? debts.find((d) => !d.paidThisMonth) : null;
      const unpaidBill = bills.find((b) => !b.paid);

      if (unpaidDebt) {
        tips.push({
          pillar: 'Bills & Debt Health',
          text: `Mark "${unpaidDebt.name}" EMI paid this month to boost your debt discipline.`,
          potentialGain: Math.max(4, Math.round(weights.billsDebt * 0.25)),
        });
      } else if (unpaidBill) {
        tips.push({
          pillar: 'Bills & Subscriptions',
          text: `Mark "${unpaidBill.name}" (due day ${unpaidBill.dueDay}) as paid on time.`,
          potentialGain: Math.max(3, Math.round(weights.billsDebt * 0.2)),
        });
      }
    }
  }
  const billsDebtScore = Math.round(billsDebtRatio * weights.billsDebt);

  // --- PILLAR 4: MINDFUL HABITS & LOGGING ---
  let habitRatio = 0;
  let habitSummary = 'Add 2–3 daily money habits to build automatic discipline.';

  if (weights.habits > 0) {
    const distinctDaysLogged = new Set(transactions.map((t) => t.date).filter(Boolean)).size;
    const loggingScore = Math.min(1, distinctDaysLogged / 5);

    if (habits.length > 0) {
      const doneToday = habits.filter((h) => h.completedToday).length;
      const completionRate = doneToday / habits.length;
      const avgStreak = habits.reduce((s, h) => s + (Number(h.streak) || 0), 0) / habits.length;
      const streakBonus = Math.min(1, avgStreak / 7);

      habitRatio = Math.max(0, Math.min(1, completionRate * 0.5 + streakBonus * 0.25 + loggingScore * 0.25));
      habitSummary = `${doneToday}/${habits.length} habits checked today · ${Math.round(avgStreak)}d avg streak.`;

      const undoneHabit = habits.find((h) => !h.completedToday);
      if (undoneHabit) {
        tips.push({
          pillar: 'Mindful Habits',
          text: `Check off "${undoneHabit.name}" today to extend your streak.`,
          potentialGain: Math.max(2, Math.round(weights.habits * 0.18)),
        });
      }
    } else {
      habitRatio = loggingScore * 0.4;
    }
  }
  const habitScore = Math.round(habitRatio * weights.habits);

  const total = Math.max(0, Math.min(100, balanceScore + goalScore + billsDebtScore + habitScore));
  const grade = getScoreGrade(total);

  const pillars = [
    {
      id: 'balance',
      label: 'Spending Balance',
      score: balanceScore,
      max: weights.balance,
      percent: weights.balance > 0 ? Math.round((balanceScore / weights.balance) * 100) : 0,
      summary: balanceSummary,
    },
    {
      id: 'goals',
      label: flags.incomeStability === 'unstable' ? 'Runway & Goal Consistency' : 'Goal Consistency',
      score: goalScore,
      max: weights.goals,
      percent: weights.goals > 0 ? Math.round((goalScore / weights.goals) * 100) : 0,
      summary: goalSummary,
    },
    {
      id: 'billsDebt',
      label: flags.hasLoans ? 'Bills & Debt Discipline' : 'Bills & Subscriptions',
      score: billsDebtScore,
      max: weights.billsDebt,
      percent: weights.billsDebt > 0 ? Math.round((billsDebtScore / weights.billsDebt) * 100) : 0,
      summary: billsDebtSummary,
    },
    {
      id: 'habits',
      label: 'Mindful Habits',
      score: habitScore,
      max: weights.habits,
      percent: weights.habits > 0 ? Math.round((habitScore / weights.habits) * 100) : 0,
      summary: habitSummary,
    },
  ].filter((p) => p.max > 0);

  return {
    total,
    grade,
    pillars,
    tips: tips.slice(0, 3),
    ratios: {
      needsPct,
      wantsPct,
      savingsPct,
      needTotal,
      wantTotal,
      savingsTotal: effectiveSavingsTotal,
      totalTracked,
    },
    benchmark,
  };
}

function getScoreGrade(score) {
  if (score >= 85) return { label: 'Mindful Master', color: 'emerald', desc: 'Your spending habits are calm, intentional, and resilient.' };
  if (score >= 72) return { label: 'Steady Builder', color: 'teal', desc: 'Strong rhythm! A couple of small tweaks will push you into top tier.' };
  if (score >= 58) return { label: 'Balanced Mover', color: 'amber', desc: 'Good foundation—tightening one pillar will lift your score fast.' };
  if (score >= 42) return { label: 'Getting Organized', color: 'orange', desc: 'You are tracking the essentials. Focus on 1–2 quick wins below.' };
  return { label: 'Fresh Start', color: 'rose', desc: 'Every great money habit starts with awareness. Log today’s first step.' };
}
