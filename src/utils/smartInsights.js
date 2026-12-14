/**
 * Pure-JS Adaptive Smart Money Coach Engine
 * Analyzes live SpendWise workspace state and surfaces concise,
 * actionable coaching nudges tailored to the user's life stage.
 */
export function generateSmartInsights(state, scoreData, netWorthData) {
  const insights = [];
  const sym = state?.settings?.currencySymbol || '₹';
  const txs = state?.transactions || [];
  const bills = state?.bills || [];
  const splits = state?.splits || [];
  const lentLoans = state?.lentLoans || [];
  const cards = state?.creditCards || [];
  const goals = state?.goals || [];

  const fmt = (n) => `${sym}${Math.round(Math.abs(Number(n) || 0)).toLocaleString('en-IN')}`;

  // 1. Fresh Start Coach (when workspace is empty)
  if (txs.length === 0 && (state?.assets || []).length === 0) {
    insights.push({
      id: 'fresh-start',
      tone: 'mint',
      badge: 'FIRST STEP',
      title: 'Add your Bank Account & First Entry',
      body: 'Start by adding your current bank balance (SBI, HDFC, ICICI, etc.) or type naturally in Smart Entry above — everything auto-syncs.',
      ctaLabel: '+ Add Bank',
      actionType: 'quick',
      actionTarget: 'asset',
    });
    return insights;
  }

  // 2. Credit Card 30% CIBIL Utilization Guard
  const highCard = cards.find((c) => c.limit > 0 && c.used / c.limit > 0.3);
  if (highCard) {
    const pct = Math.round((highCard.used / highCard.limit) * 100);
    insights.push({
      id: 'card-guard',
      tone: 'coral',
      badge: 'CIBIL GUARD',
      title: `${highCard.name} is at ${pct}% utilization`,
      body: `Keep card usage under 30% to protect your credit score. Paying ${fmt(highCard.used - highCard.limit * 0.3)} brings it back into the safe zone.`,
      ctaLabel: 'Open Cards',
      actionType: 'tab',
      actionTarget: 'cards',
    });
  }

  // 3. Unpaid Bills Radar
  const unpaidBills = bills.filter((b) => !b.paid);
  if (unpaidBills.length > 0) {
    const totalDue = unpaidBills.reduce((s, b) => s + (Number(b.amount) || 0), 0);
    insights.push({
      id: 'bills-due',
      tone: 'butter',
      badge: `${unpaidBills.length} BILL${unpaidBills.length > 1 ? 'S' : ''} DUE`,
      title: `${fmt(totalDue)} in upcoming bills`,
      body: `Clearing ${unpaidBills[0].name} and your remaining due bills on time keeps your Bill Reliability score maxed out.`,
      ctaLabel: 'Pay Bills',
      actionType: 'tab',
      actionTarget: 'bills',
    });
  }

  // 4. Want Spending Leak Check
  const expenses = txs.filter((t) => t.type !== 'income');
  const totalOut = expenses.reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const wantOut = expenses
    .filter((t) => t.bucket === 'want')
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const wantTarget = state?.settings?.targets?.want ?? 30;
  if (totalOut > 0) {
    const wantPct = Math.round((wantOut / totalOut) * 100);
    if (wantPct > wantTarget + 5) {
      const trim = Math.round(wantOut - (totalOut * wantTarget) / 100);
      insights.push({
        id: 'want-leak',
        tone: 'coral',
        badge: 'WANT LEAK',
        title: `Wants are ${wantPct}% vs ${wantTarget}% target`,
        body: `Trimming roughly ${fmt(trim)} in impulse wants this month will lift your Habit Finance Score immediately.`,
        ctaLabel: 'View Analytics',
        actionType: 'tab',
        actionTarget: 'analytics',
      });
    } else if (wantPct <= wantTarget && totalOut > 0) {
      insights.push({
        id: 'want-win',
        tone: 'mint',
        badge: 'ON TRACK',
        title: `Wants disciplined at ${wantPct}%`,
        body: `You're staying inside your ${wantTarget}% want guardrail — great habit consistency for ${scoreData?.benchmark?.persona?.label || 'your mode'}.`,
        ctaLabel: 'See Breakdown',
        actionType: 'tab',
        actionTarget: 'analytics',
      });
    }
  }

  // 5. Money Owed to You (Unsettled Splits + Money Lent)
  const owedSplits = splits.filter((s) => !s.settled && s.direction !== 'i_owe');
  const owedTotal = owedSplits.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const activeLent = lentLoans.filter((l) => (Number(l.principal) || 0) > (Number(l.repaidPrincipal) || 0));
  if (owedTotal > 0 || activeLent.length > 0) {
    const label = owedTotal > 0 ? `${fmt(owedTotal)} in friend splits` : `${activeLent.length} active lent loan(s)`;
    insights.push({
      id: 'collect-owed',
      tone: 'sky',
      badge: 'RECEIVABLES',
      title: `Collect ${label}`,
      body: 'Settling friend splits or logging monthly lent repayments auto-credits straight back into your primary Bank Account.',
      ctaLabel: owedTotal > 0 ? 'Settle Splits' : 'Money Lent',
      actionType: 'tab',
      actionTarget: owedTotal > 0 ? 'splits' : 'loans',
    });
  }

  // 6. Emergency Fund / Surplus Suggestion
  const liquid = Number(netWorthData?.liquidAssets) || 0;
  const targetEf = Number(netWorthData?.emergencyFund?.targetAmount) || 0;
  const targetMo =
    netWorthData?.emergencyFund?.recommendedMonths ||
    netWorthData?.emergencyFund?.targetMonths ||
    netWorthData?.emergencyFund?.months ||
    6;
  if (targetEf > 0 && liquid < targetEf && insights.length < 3) {
    const gap = targetEf - liquid;
    insights.push({
      id: 'ef-gap',
      tone: 'lilac',
      badge: 'SAFETY NET',
      title: `${fmt(gap)} left to hit full runway`,
      body: `Building your Emergency Fund to ${targetMo} months shields you from surprise expenses.`,
      ctaLabel: 'Net Worth',
      actionType: 'tab',
      actionTarget: 'networth',
    });
  } else if (goals.length === 0 && insights.length < 3) {
    insights.push({
      id: 'create-goal',
      tone: 'lilac',
      badge: 'SAVINGS JAR',
      title: 'Create your first Savings Goal',
      body: 'Give your extra savings a target (laptop, trip, or emergency jar) to earn full Goal Momentum points.',
      ctaLabel: '+ New Goal',
      actionType: 'quick',
      actionTarget: 'goal',
    });
  }

  return insights.slice(0, 3);
}
