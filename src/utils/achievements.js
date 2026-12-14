/**
 * Live Money Milestones & Achievement Badges
 * Computed purely from the user's real workspace data (no fake points).
 */
export function computeAchievements(state, scoreData, netWorthData) {
  const txs = state?.transactions || [];
  const habits = state?.habits || [];
  const goals = state?.goals || [];
  const assets = state?.assets || [];
  const sips = state?.sips || [];
  const splits = state?.splits || [];
  const bills = state?.bills || [];
  const totalScore = Number(scoreData?.total) || 0;
  const liquid = Number(netWorthData?.liquidAssets) || 0;

  const hasCheckedHabit = habits.some((h) => h.completedToday || (h.streak || 0) >= 1);
  const hasFundedGoal = goals.some((g) => Number(g.saved) > 0);

  const badges = [
    {
      id: 'first_step',
      title: 'First Step',
      emoji: '🚀',
      bg: 'bg-[#D1FAE5]',
      unlocked: txs.length >= 1,
      hint: 'Log your very first income or expense entry.',
      doneText: `${txs.length} entr${txs.length === 1 ? 'y' : 'ies'} tracked!`,
    },
    {
      id: 'cash_cushion',
      title: 'Cash Cushion',
      emoji: '🏦',
      bg: 'bg-[#FFF3B0]',
      unlocked: assets.length >= 1 && liquid > 0,
      hint: 'Add a bank or cash wallet in Net Worth.',
      doneText: `${assets.length} account${assets.length === 1 ? '' : 's'} tracked!`,
    },
    {
      id: 'habit_spark',
      title: 'Habit Spark',
      emoji: '⚡',
      bg: 'bg-[#DBEAFE]',
      unlocked: hasCheckedHabit,
      hint: 'Check off any daily money habit in Goals & Habits.',
      doneText: 'Daily money streak active!',
    },
    {
      id: 'goal_starter',
      title: 'Goal Jar',
      emoji: '🎯',
      bg: 'bg-[#E9D5FF]',
      unlocked: goals.length >= 1,
      hint: 'Create your first savings jar for something you want.',
      doneText: hasFundedGoal ? 'Goal jar funded!' : `${goals.length} goal jar created!`,
    },
    {
      id: 'budget_boss',
      title: 'Budget Boss',
      emoji: '🛡️',
      bg: 'bg-[#FFE5D9]',
      unlocked: totalScore >= 60,
      hint: 'Reach a 60+ Habit Finance Score.',
      doneText: `Habit Score at ${totalScore}/100!`,
    },
    {
      id: 'wealth_builder',
      title: 'Wealth Seed',
      emoji: '🌱',
      bg: 'bg-[#D1FAE5]',
      unlocked: sips.length >= 1,
      hint: 'Track an FD, Gold, Stock, or Mutual Fund SIP.',
      doneText: `${sips.length} investment${sips.length === 1 ? '' : 's'} growing!`,
    },
    {
      id: 'bill_ninja',
      title: 'Zero Late Fees',
      emoji: '📅',
      bg: 'bg-[#FCE7F3]',
      unlocked: bills.length >= 1 || splits.length >= 1,
      hint: 'Track a recurring bill, subscription, or friend split.',
      doneText: 'Bills & splits organized!',
    },
    {
      id: 'master_saver',
      title: 'Money Master',
      emoji: '👑',
      bg: 'bg-[#FFD84D]',
      unlocked: totalScore >= 80,
      hint: 'Reach an 80+ Habit Finance Score.',
      doneText: `Elite ${totalScore}/100 score!`,
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  return { badges, unlockedCount, totalCount: badges.length };
}
