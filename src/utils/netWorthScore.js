import { computeFairBenchmark } from '../data/personas';
import { classifyLoan } from './loanClassifier';
import { calculateEmergencyFund } from './emergencyFund';

/**
 * Calculates Net Worth and a Fair, Parameter-Aware Net Worth Score (0-100).
 *
 * Uses the user's real-life parameters (profession, income stability, housing,
 * marital status, dependents, active loans) to set fair runway & solvency targets
 * rather than comparing a student against a senior executive.
 */
export function calculateNetWorthScore(state) {
  const {
    settings = {},
    assets = [],
    debts = [],
    transactions = [],
  } = state || {};

  const lifeProfile = settings.lifeProfile || { profession: 'salaried' };
  const benchmark = computeFairBenchmark(lifeProfile, settings.targets, settings.visibleModules);
  const { flags, persona } = benchmark;

  // 1. Totals by asset category
  let liquidAssets = 0;
  let investmentAssets = 0;
  let propertyAssets = 0;

  for (const a of assets) {
    const val = Math.max(0, Number(a.value) || 0);
    if (a.type === 'liquid' || a.type === 'bank') liquidAssets += val;
    else if (a.type === 'investment') investmentAssets += val;
    else propertyAssets += val;
  }

  const totalAssets = liquidAssets + investmentAssets + propertyAssets;
  const totalLiabilities = debts.reduce((sum, d) => sum + Math.max(0, Number(d.remaining) || 0), 0);
  const netWorth = totalAssets - totalLiabilities;

  // Use accurate Emergency Fund calculation as single source of truth for runway & survival burn
  const emergencyFund = calculateEmergencyFund(state);
  const monthlyEssentialBurn = emergencyFund.monthlySurvivalCost;
  const runwayMonths = emergencyFund.coveredMonths;
  const targetRunwayMonths = emergencyFund.recommendedMonths;

  const tips = [];

  // --- PILLAR 1: LIQUID RUNWAY SAFETY (40 pts) ---
  const runwayRatio = Math.min(1, runwayMonths / Math.max(0.5, targetRunwayMonths));
  const runwayScore = Math.round(runwayRatio * 40);
  if (runwayMonths < targetRunwayMonths) {
    const gapMonths = Number((targetRunwayMonths - runwayMonths).toFixed(1));
    tips.push(
      `Add ${gapMonths} more month${gapMonths === 1 ? '' : 's'} of liquid cash to hit your fair ${targetRunwayMonths}-month safety runway.`
    );
  }

  // --- PILLAR 2: SOLVENCY & DEBT-TO-ASSET HEALTH (35 pts) ---
  let solvencyScore = 0;
  let debtToAssetPct = 0;

  if (totalAssets === 0 && totalLiabilities === 0) {
    solvencyScore = 0;
    tips.push('Add your current bank balance, savings, or assets to compute your Net Worth Score.');
  } else if (totalLiabilities === 0) {
    // Debt-free! Reward positive cushion relative to essential burn
    const cushionMultiple = totalAssets / Math.max(1, monthlyEssentialBurn);
    const fairMultiple = persona.id === 'student' ? 2 : 6;
    solvencyScore = Math.round(Math.min(1, 0.55 + (cushionMultiple / fairMultiple) * 0.45) * 35);
  } else {
    debtToAssetPct = totalAssets > 0 ? Math.round((totalLiabilities / totalAssets) * 100) : 999;

    // Weight debt by loan quality: Good loans (0.65x), Watch loans (1.0x), Bad loans (1.35x)
    let weightedLiabilities = 0;
    let badLoanCount = 0;
    let goodLoanCount = 0;
    for (const d of debts) {
      const rem = Math.max(0, Number(d.remaining) || 0);
      const cls = classifyLoan(d);
      if (cls.verdict === 'good') {
        weightedLiabilities += rem * 0.65;
        goodLoanCount += 1;
      } else if (cls.verdict === 'bad') {
        weightedLiabilities += rem * 1.35;
        badLoanCount += 1;
      } else {
        weightedLiabilities += rem;
      }
    }

    const coverage = totalAssets / Math.max(1, weightedLiabilities);
    const targetCoverage = persona.id === 'student' ? 1.0 : 2.0;
    const covRatio = Math.min(1, coverage / targetCoverage);
    solvencyScore = Math.round((0.15 + covRatio * 0.85) * 35);

    if (badLoanCount > 0) {
      tips.push(
        `You have ${badLoanCount} high-cost/consumptive Bad Loan${badLoanCount > 1 ? 's' : ''}. Paying that down first gives the biggest lift to your Net Worth Score.`
      );
    } else if (coverage < targetCoverage) {
      tips.push(
        goodLoanCount > 0
          ? `Your debt is productive (Good Loans), which is weighted gently—keep building liquid reserves alongside EMIs.`
          : `Your debt-to-asset ratio is ${debtToAssetPct === 999 ? 'high' : `${debtToAssetPct}%`}. Paying down EMIs while growing liquid reserves will lift this score fastest.`
      );
    }
  }

  // --- PILLAR 3: GROWTH & MIX FOR LIFE STAGE (25 pts) ---
  let mixScore = 0;
  let mixSummary = '';

  if (totalAssets === 0) {
    mixScore = 0;
    mixSummary = 'Log your liquid savings or starter assets to evaluate balance.';
  } else if (persona.id === 'student') {
    // Students shouldn't be penalized for not holding stocks/real estate!
    const liquidShare = liquidAssets / totalAssets;
    mixScore = Math.round(Math.min(1, 0.65 + (liquidShare >= 0.4 ? 0.35 : liquidShare)) * 25);
    mixSummary = 'Student mode rewards accessible cash cushion — no pressure for investments yet.';
  } else {
    const investShare = investmentAssets / totalAssets;
    const liquidShare = liquidAssets / totalAssets;
    // Healthy adult/freelancer/family mix: both liquid buffer AND some growth/investments
    const hasGrowth = investShare >= 0.15;
    const hasLiquidity = liquidShare >= 0.2;
    const growthPts = Math.min(1, investShare / 0.3) * 15;
    const liquidityPts = Math.min(1, liquidShare / 0.25) * 10;
    mixScore = Math.round(growthPts + liquidityPts);

    if (hasGrowth && hasLiquidity) {
      mixSummary = `Well-balanced mix: ${Math.round(liquidShare * 100)}% liquid safety & ${Math.round(investShare * 100)}% growth investments.`;
    } else if (!hasGrowth) {
      mixSummary = `${Math.round(liquidShare * 100)}% in liquid/property — adding even small long-term investments boosts growth resilience.`;
      tips.push('Once your emergency runway feels safe, direct a small share into long-term investments.');
    } else {
      mixSummary = `Strong investments (${Math.round(investShare * 100)}%), but keep at least 20% easily accessible cash.`;
    }
  }

  const score = Math.max(0, Math.min(100, runwayScore + solvencyScore + mixScore));
  const tier = getNetWorthTier(score);

  const breakdown = [
    {
      id: 'runway',
      label: 'Liquid Safety Runway',
      score: runwayScore,
      max: 40,
      percent: Math.round((runwayScore / 40) * 100),
      summary: `${runwayMonths} mo covered vs. ${targetRunwayMonths} mo fair target for your profile.`,
    },
    {
      id: 'solvency',
      label: totalLiabilities > 0 ? 'Asset-to-Debt Strength' : 'Debt-Free Cushion',
      score: solvencyScore,
      max: 35,
      percent: Math.round((solvencyScore / 35) * 100),
      summary:
        totalAssets === 0 && totalLiabilities === 0
          ? 'Add your first bank balance or asset to start scoring.'
          : totalLiabilities > 0
          ? `Assets cover ${(totalAssets / Math.max(1, totalLiabilities)).toFixed(1)}× of remaining loans.`
          : 'Zero active debt — every asset builds pure net worth.',
    },
    {
      id: 'mix',
      label: persona.id === 'student' ? 'Accessibility & Cushion' : 'Growth & Liquidity Mix',
      score: mixScore,
      max: 25,
      percent: Math.round((mixScore / 25) * 100),
      summary: mixSummary,
    },
  ];

  return {
    netWorth,
    totalAssets,
    totalLiabilities,
    liquidAssets,
    investmentAssets,
    propertyAssets,
    runwayMonths,
    targetRunwayMonths,
    monthlyEssentialBurn,
    score,
    tier,
    breakdown,
    tips: tips.slice(0, 2),
    emergencyFund,
  };
}

function getNetWorthTier(score) {
  if (score >= 85) return { label: 'Fortress Foundation', color: 'emerald' };
  if (score >= 70) return { label: 'Resilient Cushion', color: 'teal' };
  if (score >= 52) return { label: 'Steady Builder', color: 'amber' };
  if (score >= 35) return { label: 'Growing Base', color: 'orange' };
  return { label: 'Starting Out', color: 'rose' };
}
