import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  PieChart,
  FileDown,
  Printer,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';
import { openMonthlyReportCard } from '../utils/monthlyReport';
import { shareOrDownloadWrappedCard } from '../utils/shareWrappedCard';

const CAT_COLORS = [
  '#00D67D',
  '#4F6BFF',
  '#FFD84D',
  '#FF6B35',
  '#C4B5FD',
  '#FF4D6D',
  '#111111',
];

export default function AnalyticsPanel({
  state,
  scoreData,
  netWorthData,
  currencySymbol = '₹',
  onOpenImport,
}) {
  const transactions = state.transactions || [];

  const analytics = useMemo(() => {
    // 1. Totals & Savings Rate
    let totalIncome = 0;
    let totalNeeds = 0;
    let totalWants = 0;
    let totalSavings = 0;
    const categoryMap = {};
    const wantMap = {};
    const monthMap = {};

    transactions.forEach((t) => {
      const amt = Math.max(0, Number(t.amount) || 0);
      const ym = (t.date || new Date().toISOString().slice(0, 10)).slice(0, 7);
      if (!monthMap[ym]) monthMap[ym] = { ym, income: 0, expense: 0, savings: 0 };

      if (t.bucket === 'income') {
        totalIncome += amt;
        monthMap[ym].income += amt;
      } else if (t.bucket === 'need') {
        totalNeeds += amt;
        monthMap[ym].expense += amt;
        const c = t.category || 'Essentials';
        categoryMap[c] = (categoryMap[c] || 0) + amt;
      } else if (t.bucket === 'want') {
        totalWants += amt;
        monthMap[ym].expense += amt;
        const c = t.category || 'Wants';
        categoryMap[c] = (categoryMap[c] || 0) + amt;
        wantMap[c] = (wantMap[c] || 0) + amt;
      } else if (t.bucket === 'savings') {
        totalSavings += amt;
        monthMap[ym].savings += amt;
      }
    });

    const totalExpense = totalNeeds + totalWants;
    const effectiveIncome = totalIncome || Number(state.settings?.monthlyIncome) || 0;
    const savingsRate =
      effectiveIncome > 0
        ? Math.max(0, Math.round(((effectiveIncome - totalExpense) / effectiveIncome) * 100))
        : 0;

    // 2. Top Categories for Donut Chart
    const categoryEntries = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const catSum = categoryEntries.reduce((s, c) => s + c.value, 0) || 1;
    let cumulative = 0;
    const donutSegments = categoryEntries.map((c, idx) => {
      const pct = (c.value / catSum) * 100;
      const start = cumulative;
      cumulative += pct;
      return {
        ...c,
        pct: Math.round(pct),
        start,
        color: CAT_COLORS[idx % CAT_COLORS.length],
      };
    });

    // 3. Biggest Want Leak
    const topWant = Object.entries(wantMap).sort((a, b) => b[1] - a[1])[0] || null;

    // 4. Monthly Cashflow Bars (up to 6 most recent months)
    const months = Object.values(monthMap)
      .sort((a, b) => a.ym.localeCompare(b.ym))
      .slice(-6);
    const maxMonthVal = Math.max(
      1,
      ...months.map((m) => Math.max(m.income, m.expense, m.savings))
    );

    return {
      totalIncome,
      totalNeeds,
      totalWants,
      totalSavings,
      totalExpense,
      effectiveIncome,
      savingsRate,
      donutSegments,
      topWant,
      months,
      maxMonthVal,
    };
  }, [transactions, state.settings?.monthlyIncome]);

  const handleExportCsv = () => {
    // Neutralize CSV formula injection (=, +, -, @, tab, CR) before quoting
    const safeCell = (val) => {
      const s = String(val ?? '').replace(/"/g, '""');
      const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${neutralized}"`;
    };
    const header = ['Date', 'Title', 'Type', 'Category', 'Amount'];
    const rows = transactions.map((t) => [
      safeCell(t.date || ''),
      safeCell(t.title || ''),
      safeCell(t.bucket || ''),
      safeCell(t.category || ''),
      Number(t.amount) || 0,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendwise-statement-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    openMonthlyReportCard({ state, scoreData, netWorthData });
  };

  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="space-y-6">
      {/* Monthly Report Card Header */}
      <SpotlightCard className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
              <Sparkles className="w-3.5 h-3.5" />
              Smart Monthly Report Card
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#111111]">
              Visual Analytics & Cashflow Insights
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenImport && (
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] transition cursor-pointer"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Import UPI SMS / CSV
              </motion.button>
            )}
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-[#FFF3B0] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              Download CSV
            </motion.button>
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() =>
                shareOrDownloadWrappedCard({
                  state,
                  scoreData,
                  netWorthData,
                  profileName: state?.settings?.profileName || 'SpendWise',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD84D] hover:bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Monthly Wrapped
            </motion.button>
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F6BFF] hover:bg-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-2 text-xs font-extrabold text-white transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </motion.button>
          </div>
        </div>

        {/* 4 Neo-Brutalist Summary KPI Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[#111111]/80">
              <span>Logged Inflow</span>
              <ArrowDownRight className="w-4 h-4" />
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
              {currencySymbol}
              <AnimatedNumber value={analytics.totalIncome} />
            </div>
            <div className="text-[11px] font-semibold text-[#111111]/80 mt-0.5">
              {transactions.filter((t) => t.bucket === 'income').length} income entries
            </div>
          </div>

          <div className="rounded-2xl bg-[#FF6B35] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-white/85">
              <span>Total Spending</span>
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold">
              {currencySymbol}
              <AnimatedNumber value={analytics.totalExpense} />
            </div>
            <div className="text-[11px] font-semibold text-white/85 mt-0.5">
              Needs {currencySymbol}{analytics.totalNeeds.toLocaleString()} · Wants {currencySymbol}{analytics.totalWants.toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#111111]/80">
              Net Savings Rate
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
              <AnimatedNumber value={analytics.savingsRate} />%
            </div>
            <div className="text-[11px] font-semibold text-[#111111]/80 mt-0.5">
              Habit Score: {scoreData.total}/100 ({scoreData.grade.label})
            </div>
          </div>

          <div className="rounded-2xl bg-[#C4B5FD] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#111111]/80">
              Biggest Want Leak
            </div>
            <div className="mt-1 font-display text-xl font-extrabold text-[#111111] truncate">
              {analytics.topWant ? analytics.topWant[0] : 'Zero Leaks!'}
            </div>
            <div className="text-[11px] font-semibold text-[#111111]/80 mt-0.5">
              {analytics.topWant
                ? `${currencySymbol}${analytics.topWant[1].toLocaleString()} spent here`
                : 'No discretionary Wants logged yet'}
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Income vs Spending Bar Chart */}
        <SpotlightCard className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-extrabold text-[#111111] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#4F6BFF]" />
                Monthly Cashflow Comparison
              </h3>
              <p className="text-xs text-[#555555]" />
            </div>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-[#00D67D] border border-[#111111]" />
                Income
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-[#FF6B35] border border-[#111111]" />
                Spending
              </span>
            </div>
          </div>

          {analytics.months.length === 0 ? (
            <div className="rounded-2xl glass-subpanel p-10 text-center text-xs font-semibold text-[#555555]">
              Log your first Income or Expense (or import UPI SMS / CSV) to unlock live cashflow bars!
            </div>
          ) : (
            <div className="rounded-2xl glass-subpanel p-5">
              <div className="h-52 flex items-end justify-around gap-4 pt-4">
                {analytics.months.map((m) => {
                  const incH = Math.max(4, Math.round((m.income / analytics.maxMonthVal) * 100));
                  const expH = Math.max(4, Math.round((m.expense / analytics.maxMonthVal) * 100));
                  return (
                    <div key={m.ym} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <div className="w-full flex items-end justify-center gap-2 h-full">
                        <div className="flex flex-col items-center justify-end h-full w-8 sm:w-10">
                          <span className="text-[10px] font-extrabold text-[#111111] mb-1">
                            {m.income > 0 ? `${currencySymbol}${m.income.toLocaleString()}` : ''}
                          </span>
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${m.income > 0 ? incH : 3}%` }}
                            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                            className="w-full rounded-t-xl bg-[#00D67D] border-2 border-[#111111]"
                          />
                        </div>
                        <div className="flex flex-col items-center justify-end h-full w-8 sm:w-10">
                          <span className="text-[10px] font-extrabold text-[#111111] mb-1">
                            {m.expense > 0 ? `${currencySymbol}${m.expense.toLocaleString()}` : ''}
                          </span>
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${m.expense > 0 ? expH : 3}%` }}
                            transition={{ type: 'spring', stiffness: 220, damping: 22, delay: 0.08 }}
                            className="w-full rounded-t-xl bg-[#FF6B35] border-2 border-[#111111]"
                          />
                        </div>
                      </div>
                      <span className="text-[11px] font-extrabold text-[#111111]">{m.ym}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </SpotlightCard>

        {/* Category Breakdown Donut Chart */}
        <SpotlightCard className="lg:col-span-5 p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-extrabold text-[#111111] flex items-center gap-2">
              <PieChart className="w-4 h-4 text-[#FF6B35]" />
              Where Your Money Went
            </h3>
            <p className="text-xs text-[#555555]" />
          </div>

          {analytics.donutSegments.length === 0 ? (
            <div className="rounded-2xl glass-subpanel p-10 text-center text-xs font-semibold text-[#555555]">
              No expenses logged yet — your category donut will light up on your first expense.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl glass-subpanel p-4">
              <div className="relative w-36 h-36 shrink-0">
                <svg viewBox="0 0 136 136" className="w-36 h-36 -rotate-90">
                  <circle cx="68" cy="68" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="18" />
                  {analytics.donutSegments.map((seg) => {
                    const dashLen = (seg.pct / 100) * circumference;
                    const dashOffset = -((seg.start / 100) * circumference);
                    return (
                      <motion.circle
                        key={seg.name}
                        cx="68"
                        cy="68"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="18"
                        strokeDasharray={`${dashLen} ${circumference}`}
                        strokeDashoffset={dashOffset}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5 }}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold uppercase text-[#555555]">Spent</span>
                  <span className="font-display text-sm font-extrabold text-[#111111]">
                    {currencySymbol}{analytics.totalExpense.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2">
                {analytics.donutSegments.map((seg) => (
                  <div key={seg.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-sm border border-[#111111] shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-bold text-[#111111] truncate">{seg.name}</span>
                    </span>
                    <span className="font-extrabold text-[#111111] shrink-0">
                      {seg.pct}% ({currencySymbol}{seg.value.toLocaleString()})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Automated Coach Takeaways */}
          <div className="rounded-2xl bg-[#111111] text-white border-2 border-[#111111] p-4 space-y-2 text-xs">
            <div className="font-extrabold text-[#FFD84D] uppercase tracking-wider text-[10px]">
              Automated Monthly Verdict
            </div>
            {analytics.totalExpense === 0 ? (
              <div className="flex items-start gap-2 text-white/90">
                <CheckCircle2 className="w-4 h-4 text-[#00D67D] shrink-0 mt-0.5" />
                <span>Clean slate! Start logging daily spending or import your UPI SMS to generate tailored insights.</span>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-white/90">
                {analytics.totalWants > analytics.totalNeeds ? (
                  <AlertTriangle className="w-4 h-4 text-[#FFD84D] shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#00D67D] shrink-0 mt-0.5" />
                )}
                <span>
                  {analytics.totalWants > analytics.totalNeeds
                    ? `Wants (${currencySymbol}${analytics.totalWants.toLocaleString()}) currently exceed Essentials (${currencySymbol}${analytics.totalNeeds.toLocaleString()}). Trimming "${analytics.topWant?.[0] || 'discretionary spends'}" is your fastest Habit Score boost.`
                    : `Healthy balance! Essentials stay ahead of Wants, and your Net Worth sits at ${currencySymbol}${netWorthData.netWorth.toLocaleString()} (${netWorthData.runwayMonths} mo liquid runway).`}
                </span>
              </div>
            )}
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}
