export const LOAN_PURPOSES = [
  { id: 'education', label: 'Education / Skills' },
  { id: 'home', label: 'Home / Property' },
  { id: 'business', label: 'Work / Business Equipment' },
  { id: 'vehicle', label: 'Vehicle / Commute' },
  { id: 'personal', label: 'Personal / Lifestyle' },
  { id: 'credit_card', label: 'Credit Card / BNPL' },
];

/**
 * Classifies a loan as 'good', 'watch', or 'bad' based on purpose and interest rate (APR),
 * returning a clear badge label and plain-English remark.
 */
export function classifyLoan(debt = {}) {
  const purpose = debt.purpose || inferPurpose(debt.name);
  const apr = Number(debt.interestRate);
  const hasApr = Number.isFinite(apr) && apr > 0;

  // High-interest credit card / BNPL or very high APR is always a Bad Loan
  if (purpose === 'credit_card' || (hasApr && apr >= 18)) {
    return {
      verdict: 'bad',
      label: 'Bad Loan',
      badgeClass: 'bg-[#FF4D6D] text-white border-[#111111]',
      remark: hasApr
        ? `High-cost debt (${apr}% APR) compounds against you fast. Prioritize paying this off before investing extra cash.`
        : 'Credit card or BNPL debt drains future cash flow with steep interest. Clear this first.',
    };
  }

  // Personal / lifestyle loan
  if (purpose === 'personal') {
    if (!hasApr || apr >= 13) {
      return {
        verdict: 'bad',
        label: 'Bad Loan',
        badgeClass: 'bg-[#FF4D6D] text-white border-[#111111]',
        remark: hasApr
          ? `Unsecured personal loan at ${apr}% APR funds consumption rather than an asset. Aim to prepay when possible.`
          : 'Personal lifestyle loans do not build equity or income. Focus on clearing this quickly.',
      };
    }
    return {
      verdict: 'watch',
      label: 'Watch Loan',
      badgeClass: 'bg-[#FFD84D] text-[#111111] border-[#111111]',
      remark: `Manageable ${apr}% rate, but it doesn’t build an asset. Keep EMIs on time and avoid adding more.`,
    };
  }

  // Productive / asset-building loans: Education, Home, Work/Business
  if (purpose === 'education' || purpose === 'home' || purpose === 'business') {
    if (hasApr && apr > 13.5) {
      return {
        verdict: 'watch',
        label: 'Watch Loan',
        badgeClass: 'bg-[#FFD84D] text-[#111111] border-[#111111]',
        remark: `Productive purpose, but ${apr}% APR is steep. Consider refinancing or making small extra prepayments.`,
      };
    }

    const purposeText =
      purpose === 'education'
        ? 'Builds long-term earning power'
        : purpose === 'home'
        ? 'Builds long-term property equity'
        : 'Directly supports your income & work output';

    return {
      verdict: 'good',
      label: 'Good Loan',
      badgeClass: 'bg-[#00D67D] text-[#111111] border-[#111111]',
      remark: hasApr
        ? `${purposeText} at a reasonable ${apr}% APR. Stay steady on EMIs without stressing your buffer.`
        : `${purposeText}. Treated fairly in your Net Worth Score as long as EMIs stay on time.`,
    };
  }

  // Vehicle / Commute loan
  if (hasApr && apr >= 14) {
    return {
      verdict: 'bad',
      label: 'Bad Loan',
      badgeClass: 'bg-[#FF4D6D] text-white border-[#111111]',
      remark: `A ${apr}% loan on a depreciating vehicle loses value on both ends. Avoid extending the tenure.`,
    };
  }

  return {
    verdict: 'watch',
    label: 'Watch Loan',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    remark: hasApr
      ? `Useful for daily commute (${apr}% APR), though vehicles depreciate over time. Keep tenure short.`
      : 'Useful for daily transport, though the asset loses value over time. Pay off steadily.',
  };
}

function inferPurpose(name = '') {
  const n = String(name).toLowerCase();
  if (n.includes('credit') || n.includes('card') || n.includes('bnpl')) return 'credit_card';
  if (n.includes('home') || n.includes('mortgage') || n.includes('house')) return 'home';
  if (n.includes('student') || n.includes('edu') || n.includes('tuition')) return 'education';
  if (n.includes('laptop') || n.includes('work') || n.includes('business') || n.includes('equip')) return 'business';
  if (n.includes('car') || n.includes('bike') || n.includes('auto') || n.includes('vehicle')) return 'vehicle';
  return 'personal';
}
