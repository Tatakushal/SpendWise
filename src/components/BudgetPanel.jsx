import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Wallet, Filter, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { PERSONAS } from '../data/personas';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';

const BUCKET_META = {
  income: { label: 'Income', badge: 'bg-[#D1FAE5] text-[#111111] border-[#111111]' },
  need: { label: 'Need', badge: 'bg-[#FFF3B0] text-[#111111] border-[#111111]' },
  want: { label: 'Want', badge: 'bg-[#FFE5D9] text-[#9A3412] border-[#111111]' },
  savings: { label: 'Savings', badge: 'bg-[#D1FAE5] text-[#111111] border-[#111111]' },
};

const INCOME_CATEGORIES = {
  student: ['Monthly Pocket Money', 'Scholarship / Stipend', 'Part-Time / Tutoring', 'Family Gift', 'Other Income'],
  freelancer: ['Client Invoice', 'Monthly Retainer', 'Project Milestone', 'Royalty / Affiliate', 'Other Income'],
  salaried: ['Monthly Salary', 'Bonus / Incentive', 'Side Income', 'Dividends / Interest', 'Other Income'],
  family: ['Household Salary', 'Partner Income', 'Dividends / Rental', 'Bonus / Refund', 'Other Income'],
  jobless: ['Part-Time / Freelance Gig', 'Severance / Support', 'Savings Transfer', 'Other Income'],
  retired: ['Pension / Annuity', 'Interest / Dividends', 'Rental Income', 'Family Support', 'Other Income'],
  custom: ['Primary Income', 'Freelance / Side Gig', 'Allowance / Support', 'Interest / Dividends', 'Other Income'],
};

export default function BudgetPanel({
  transactions,
  ratios,
  benchmark,
  currencySymbol,
  onAddTransaction,
  onDeleteTransaction,
}) {
  const persona = PERSONAS[benchmark.persona.id] || PERSONAS.salaried;
  const [bucket, setBucket] = useState('need');
  const [category, setCategory] = useState(persona.categories.need[0]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [filter, setFilter] = useState('all');

  const getCategoryList = (b) => {
    if (b === 'income') return INCOME_CATEGORIES[persona.id] || INCOME_CATEGORIES.custom;
    return persona.categories[b] || ['Other'];
  };

  useEffect(() => {
    const list = getCategoryList(bucket);
    if (!list.includes(category)) {
      setCategory(list[0] || 'Other');
    }
  }, [persona.id, bucket]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !amount || Number(amount) <= 0) return;
    onAddTransaction({
      title: title.trim(),
      amount: Number(amount),
      bucket,
      category,
      date: date || new Date().toISOString().slice(0, 10),
    });
    setTitle('');
    setAmount('');
  };

  const totalIncomeLogged = transactions
    .filter((t) => t.bucket === 'income')
    .reduce((sum, t) => sum + Math.max(0, Number(t.amount) || 0), 0);

  const totalExpensesOnly = transactions
    .filter((t) => t.bucket === 'need' || t.bucket === 'want')
    .reduce((sum, t) => sum + Math.max(0, Number(t.amount) || 0), 0);

  const netCashFlow = totalIncomeLogged - ratios.totalTracked;

  const filtered = filter === 'all' ? transactions : transactions.filter((t) => t.bucket === filter);

  const buckets = [
    {
      id: 'need',
      label: persona.id === 'student' ? 'Food & Essentials' : 'Essentials & Needs',
      actual: ratios.needsPct,
      target: benchmark.targets.need,
      amount: ratios.needTotal,
      barColor: 'bg-[#111111]',
    },
    {
      id: 'want',
      label: persona.id === 'student' ? 'Hangouts & Wants' : 'Lifestyle & Wants',
      actual: ratios.wantsPct,
      target: benchmark.targets.want,
      amount: ratios.wantTotal,
      barColor: ratios.wantsPct > benchmark.targets.want + 4 ? 'bg-[#B91C1C]' : 'bg-[#FF6B35]',
    },
    {
      id: 'savings',
      label: benchmark.flags.hasLoans
        ? 'Savings & Debt Payoff'
        : benchmark.flags.incomeStability === 'unstable'
        ? 'Runway & Tax Buffer'
        : 'Savings & Goals',
      actual: ratios.savingsPct,
      target: benchmark.targets.savings,
      amount: ratios.savingsTotal,
      barColor: 'bg-[#111111]',
    },
  ];

  return (
    <SpotlightCard className="p-5 space-y-5" delay={0.08}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[#111111] flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#111111]" />
            Income, Expenses & Spending Balance
          </h3>
          <p className="text-xs text-[#444444] mt-0.5">
            Categories tailored for <strong className="text-[#111111]">{persona.label}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-[#111111] bg-[#D1FAE5] border border-[#111111] px-2.5 py-1 rounded-xl">
            <ArrowDownLeft className="w-3.5 h-3.5" />
            In: {currencySymbol}<AnimatedNumber value={totalIncomeLogged} />
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-[#111111] bg-[#FFF3B0] border border-[#111111] px-2.5 py-1 rounded-xl">
            <ArrowUpRight className="w-3.5 h-3.5 text-[#FF6B35]" />
            Spent: {currencySymbol}<AnimatedNumber value={totalExpensesOnly} />
          </span>
          {totalIncomeLogged > 0 && (
            <span
              className={`font-bold px-2.5 py-1 rounded-xl border ${
                netCashFlow >= 0
                  ? 'bg-white text-[#111111] border-[#111111]'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              Left: {netCashFlow < 0 ? '-' : '+'}{currencySymbol}
              <AnimatedNumber value={Math.abs(netCashFlow)} />
            </span>
          )}
        </div>
      </div>

      {/* 3 Proportional Spending Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {buckets.map((b) => (
          <div key={b.id} className="rounded-2xl glass-subpanel p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#222222]">{b.label}</span>
              <span className="font-display font-extrabold text-[#111111]">{b.actual}%</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, b.actual)}%` }}
                transition={{ duration: 0.6 }}
                className={`h-full rounded-full ${b.barColor}`}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#444444]">
              <span>
                {currencySymbol}
                {b.amount.toLocaleString()}
              </span>
              <span>Guide: {b.target}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Add Income or Expense Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl glass-subpanel p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl bg-white p-1 border border-[#111111]">
            {[
              { id: 'income', label: '+ Income' },
              { id: 'need', label: 'Need' },
              { id: 'want', label: 'Want' },
              { id: 'savings', label: 'Save' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBucket(b.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  bucket === b.id
                    ? b.id === 'income'
                      ? 'bg-[#111111] text-[#FFD84D]'
                      : 'bg-[#111111] text-white'
                    : 'text-[#444444] hover:text-[#111111]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-[#111111] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#111111]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-[#444444] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs font-medium text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
            >
              {getCategoryList(bucket).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-[#444444] mb-1">Description</label>
            <input
              type="text"
              required
              placeholder={
                bucket === 'income'
                  ? persona.id === 'student'
                    ? 'e.g. Monthly pocket money'
                    : persona.id === 'freelancer'
                    ? 'e.g. Client design invoice'
                    : 'e.g. Monthly salary credit'
                  : persona.id === 'student'
                  ? 'e.g. Canteen lunch'
                  : 'e.g. Groceries'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-[#444444] mb-1">
              Amount ({currencySymbol})
            </label>
            <input
              type="number"
              required
              min="1"
              step="any"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs font-bold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
            />
          </div>

          <div className="sm:col-span-1">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="submit"
              title={bucket === 'income' ? 'Add income' : 'Add expense'}
              className="w-full flex items-center justify-center rounded-xl bg-[#111111] hover:bg-[#4F6BFF] py-2 text-[#FFD84D] font-bold transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </form>

      {/* Filter & Recent Activity */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-semibold text-[#444444] flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Recent Activity ({filtered.length})
          </span>
          <div className="flex gap-1">
            {['all', 'income', 'need', 'want', 'savings'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold capitalize transition cursor-pointer ${
                  filter === f
                    ? 'bg-[#111111] text-white'
                    : 'text-[#444444] hover:bg-[#FFF3B0]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#111111] max-h-72 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#555555]">
              No entries yet. Log your first income or expense above!
            </p>
          ) : (
            <AnimatePresence initial={false}>
              {filtered.map((tx) => {
                const meta = BUCKET_META[tx.bucket] || BUCKET_META.need;
                const isIncome = tx.bucket === 'income';
                return (
                  <motion.div
                    key={tx.id}
                    layout
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 14, height: 0 }}
                    transition={{ duration: 0.22 }}
                    className="py-2.5 flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#111111] truncate">
                          {tx.title}
                        </span>
                        <span
                          className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#555555]">
                        {tx.category} · {tx.date}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className={`text-sm font-bold ${isIncome ? 'text-[#111111]' : 'text-[#111111]'}`}>
                        {isIncome ? '+' : '-'}
                        {currencySymbol}
                        {Number(tx.amount).toLocaleString()}
                      </span>
                      <button
                        onClick={() => onDeleteTransaction(tx.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#555555] hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}
