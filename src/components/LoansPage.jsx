import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Landmark,
  Plus,
  Trash2,
  CheckCircle2,
  History,
  Calculator,
  ChevronDown,
  ChevronUp,
  Wallet,
} from 'lucide-react';
import { LOAN_PURPOSES, classifyLoan } from '../utils/loanClassifier';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';
import DebtPayoffSimulator from './DebtPayoffSimulator';

/**
 * Standard reducing-balance EMI formula.
 */
function calculateEmi(principal, annualRatePct, tenureMonths) {
  const P = Math.max(0, Number(principal) || 0);
  const n = Math.max(1, Number(tenureMonths) || 1);
  const r = (Math.max(0, Number(annualRatePct) || 0) / 100) / 12;
  if (P === 0) return { emi: 0, totalPayable: 0, totalInterest: 0 };
  if (r === 0) {
    const emi = Math.round(P / n);
    return { emi, totalPayable: P, totalInterest: 0 };
  }
  const factor = Math.pow(1 + r, n);
  const emi = Math.round((P * r * factor) / (factor - 1));
  const totalPayable = emi * n;
  return {
    emi,
    totalPayable,
    totalInterest: Math.max(0, totalPayable - P),
  };
}

export default function LoansPage({
  debts,
  currencySymbol,
  onAddDebt,
  onDeleteDebt,
  onRecordPayment,
  onDeletePayment,
}) {
  // Add Loan Builder state (defaults to Personal Loan so it's front and center)
  const [purpose, setPurpose] = useState('personal');
  const [name, setName] = useState('');
  const [principal, setPrincipal] = useState('5000');
  const [apr, setApr] = useState('13.5');
  const [tenure, setTenure] = useState('24');
  const [dueDay, setDueDay] = useState('10');
  const [customEmi, setCustomEmi] = useState('');

  // Per-loan payment logging state
  const [openPaymentId, setOpenPaymentId] = useState(null);
  const [openHistoryId, setOpenHistoryId] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState('');

  const emiPreview = useMemo(
    () => calculateEmi(principal, apr, tenure),
    [principal, apr, tenure]
  );

  const liveVerdict = useMemo(
    () => classifyLoan({ name: name || 'Loan', purpose, interestRate: Number(apr) || 0 }),
    [name, purpose, apr]
  );

  const summary = useMemo(() => {
    const totalOriginal = debts.reduce((s, d) => s + (Number(d.total) || 0), 0);
    const totalRemaining = debts.reduce((s, d) => s + (Number(d.remaining) || 0), 0);
    const totalMonthlyEmi = debts.reduce((s, d) => s + (Number(d.monthlyEmi) || 0), 0);
    const totalPaid = Math.max(0, totalOriginal - totalRemaining);
    let good = 0;
    let watch = 0;
    let bad = 0;
    for (const d of debts) {
      const v = classifyLoan(d).verdict;
      if (v === 'good') good++;
      else if (v === 'bad') bad++;
      else watch++;
    }
    return { totalOriginal, totalRemaining, totalMonthlyEmi, totalPaid, good, watch, bad };
  }, [debts]);

  const handleAddLoan = (e) => {
    e.preventDefault();
    const P = Number(principal) || 0;
    if (!name.trim() || P <= 0) return;
    const finalEmi = Number(customEmi) > 0 ? Number(customEmi) : emiPreview.emi || Math.round(P / Math.max(1, Number(tenure) || 12));

    onAddDebt({
      name: name.trim(),
      purpose,
      interestRate: Number(apr) || 0,
      tenureMonths: Number(tenure) || 12,
      total: P,
      remaining: P,
      monthlyEmi: finalEmi,
      dueDay: Number(dueDay) || 10,
    });

    setName('');
    setCustomEmi('');
  };

  const handleOpenPayForm = (debt) => {
    if (openPaymentId === debt.id) {
      setOpenPaymentId(null);
      return;
    }
    setOpenPaymentId(debt.id);
    setPayAmount(String(debt.monthlyEmi || ''));
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayNote('Monthly EMI');
  };

  const handleSubmitPayment = (e, debtId) => {
    e.preventDefault();
    if (!payAmount || Number(payAmount) <= 0) return;
    onRecordPayment(debtId, {
      amount: Number(payAmount),
      date: payDate,
      note: payNote,
    });
    setOpenPaymentId(null);
    setOpenHistoryId(debtId);
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard className="p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
            Total Remaining Debt
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            {currencySymbol}
            <AnimatedNumber value={summary.totalRemaining} />
          </div>
          <div className="text-[11px] text-[#444444] mt-0.5">
            Paid off so far: {currencySymbol}{summary.totalPaid.toLocaleString()}
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
            Monthly EMI Outflow
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            {currencySymbol}
            <AnimatedNumber value={summary.totalMonthlyEmi} />
            <span className="text-xs font-medium text-[#555555]">/mo</span>
          </div>
          <div className="text-[11px] text-[#444444] mt-0.5">
            Included in Emergency Survival Cost
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
            Active Loans
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            {debts.length}
          </div>
          <div className="text-[11px] text-[#444444] mt-0.5">
            Original total: {currencySymbol}{summary.totalOriginal.toLocaleString()}
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
            Loan Quality Split
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
            <span className="rounded-md bg-[#D1FAE5] text-[#111111] border border-[#111111] px-2 py-0.5">
              {summary.good} Good
            </span>
            <span className="rounded-md bg-[#FFE5D9] text-[#9A3412] border border-[#111111] px-2 py-0.5">
              {summary.watch} Watch
            </span>
            <span className="rounded-md bg-rose-50 text-rose-800 border border-rose-200 px-2 py-0.5">
              {summary.bad} Bad
            </span>
          </div>
        </SpotlightCard>
      </div>

      {/* Main 2-Column Layout: Left Loan Builder | Right Active Loans & Payment Log */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT (5 cols): Custom Loan & Personal Loan Builder */}
        <SpotlightCard className="xl:col-span-5 p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#111111] flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#111111]" />
              Add a New Loan / Personal Loan
            </h2>
            <p className="text-xs text-[#444444] mt-0.5">
              Choose loan type, principal amount, interest rate (APR), and tenure — we calculate your exact EMI & Good/Bad verdict automatically.
            </p>
          </div>

          <form onSubmit={handleAddLoan} className="space-y-4">
            {/* Loan Purpose Pills */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1.5">
                Loan Type / Purpose
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {LOAN_PURPOSES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPurpose(p.id)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition cursor-pointer ${
                      purpose === p.id
                        ? 'border-[#111111] bg-[#D1FAE5] text-[#111111] ring-1 ring-[#4F6BFF]'
                        : 'border-[#111111] bg-[#FFF9E6] text-[#333333] hover:border-[#CFC8B9]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#444444] mb-1">
                Loan Name / Lender
              </label>
              <input
                type="text"
                required
                placeholder={purpose === 'personal' ? 'e.g. Personal Loan — Bank / Friend' : 'e.g. Education Loan / Home EMI'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3.5 py-2.5 text-xs font-medium text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#444444] mb-1">
                  Loan Amount ({currencySymbol})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                  className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#444444] mb-1">
                  Interest Rate (% APR)
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  step="0.1"
                  value={apr}
                  onChange={(e) => setApr(e.target.value)}
                  className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#444444] mb-1">
                  Tenure (Months)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="360"
                  value={tenure}
                  onChange={(e) => setTenure(e.target.value)}
                  className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#444444] mb-1">
                  Due Day (1–31)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="31"
                  value={dueDay}
                  onChange={(e) => setDueDay(e.target.value)}
                  className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                />
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[11px] font-semibold text-[#444444] mb-1">
                  Custom EMI (Opt.)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  placeholder={`${emiPreview.emi}`}
                  value={customEmi}
                  onChange={(e) => setCustomEmi(e.target.value)}
                  className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                />
              </div>
            </div>

            {/* Live Calculated EMI & Verdict Preview */}
            <div className="rounded-2xl bg-[#111111] text-[#FFFDF5] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFD84D]">
                    Calculated Monthly EMI
                  </div>
                  <div className="font-display text-2xl font-extrabold text-white">
                    {currencySymbol}
                    {(Number(customEmi) > 0 ? Number(customEmi) : emiPreview.emi).toLocaleString()}
                    <span className="text-xs font-normal text-[#9BC0AA]">/mo</span>
                  </div>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${liveVerdict.badgeClass}`}>
                  {liveVerdict.label}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#B7D3C2] pt-2 border-t border-white/15">
                <span>Est. Total Interest: <strong className="text-white">{currencySymbol}{emiPreview.totalInterest.toLocaleString()}</strong></span>
                <span>Total Payable: <strong className="text-white">{currencySymbol}{emiPreview.totalPayable.toLocaleString()}</strong></span>
              </div>
              <p className="text-[11px] text-[#D8EAE0] leading-relaxed">
                {liveVerdict.remark}
              </p>
            </div>

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] py-3 text-xs font-bold text-white shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#FFD84D]" />
              Add Loan to Tracker
            </motion.button>
          </form>
        </SpotlightCard>

        {/* RIGHT (7 cols): Active Loans List + Log Payments & Payment History */}
        <div className="xl:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-[#111111] flex items-center gap-2">
              <Landmark className="w-5 h-5 text-[#111111]" />
              Your Loans & Payment Log ({debts.length})
            </h2>
          </div>

          {debts.length === 0 ? (
            <SpotlightCard className="p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#D1FAE5] border border-[#111111] flex items-center justify-center text-[#111111] mx-auto">
                <Landmark className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base font-bold text-[#111111]">
                No loans added yet
              </h3>
              <p className="text-xs text-[#444444] max-w-md mx-auto">
                Add a Personal Loan, Education Loan, Home EMI, or Credit Card on the left to see its Good/Bad Loan remark and log every payment you make.
              </p>
            </SpotlightCard>
          ) : (
            debts.map((d) => {
              const paidOff = Math.max(0, Number(d.total) - Number(d.remaining));
              const paidPct = Math.min(100, Math.round((paidOff / Math.max(1, Number(d.total))) * 100));
              const loanInfo = classifyLoan(d);
              const payments = Array.isArray(d.payments) ? d.payments : [];
              const isPayOpen = openPaymentId === d.id;
              const isHistOpen = openHistoryId === d.id;

              return (
                <SpotlightCard key={d.id} className="p-5 space-y-4">
                  {/* Loan Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-extrabold text-[#111111]">
                          {d.name}
                        </h3>
                        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${loanInfo.badgeClass}`}>
                          {loanInfo.label}
                        </span>
                        {Number(d.interestRate) > 0 && (
                          <span className="rounded-md bg-[#FFF3B0] px-2 py-0.5 text-[10px] font-bold text-[#333333]">
                            {d.interestRate}% APR
                          </span>
                        )}
                        {Number(d.tenureMonths) > 0 && (
                          <span className="rounded-md bg-[#FFF3B0] px-2 py-0.5 text-[10px] font-semibold text-[#444444]">
                            {d.tenureMonths} mo
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#444444]">
                        Monthly EMI: <strong className="text-[#111111]">{currencySymbol}{Number(d.monthlyEmi).toLocaleString()}</strong> · Due day {d.dueDay} · Remaining:{' '}
                        <strong className="text-[#111111]">{currencySymbol}{Number(d.remaining).toLocaleString()}</strong> of {currencySymbol}{Number(d.total).toLocaleString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => handleOpenPayForm(d)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
                      >
                        <Wallet className="w-3.5 h-3.5 text-[#FFD84D]" />
                        {isPayOpen ? 'Close' : 'Log Payment'}
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => onDeleteDebt(d.id)}
                        title="Delete loan"
                        className="p-2 rounded-xl border border-[#111111] text-[#555555] hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#444444]">
                      <span>Paid Off: {currencySymbol}{paidOff.toLocaleString()} ({paidPct}%)</span>
                      <span>
                        {d.remaining <= 0 ? (
                          <span className="text-[#111111] font-bold">Fully Paid Off ✓</span>
                        ) : (
                          `${currencySymbol}${Number(d.remaining).toLocaleString()} left`
                        )}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${paidPct}%` }}
                        transition={{ duration: 0.6 }}
                        className={`h-full rounded-full ${
                          loanInfo.verdict === 'bad'
                            ? 'bg-[#B91C1C]'
                            : loanInfo.verdict === 'watch'
                            ? 'bg-[#FF6B35]'
                            : 'bg-[#111111]'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Good/Bad Loan Remark */}
                  <div className="rounded-xl bg-[#FFF9E6] border border-[#111111] px-3.5 py-2.5 text-xs text-[#333333]">
                    <strong className="text-[#111111]">Remark:</strong> {loanInfo.remark}
                  </div>

                  {/* Inline Log Payment Form */}
                  <AnimatePresence>
                    {isPayOpen && (
                      <motion.form
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        onSubmit={(e) => handleSubmitPayment(e, d.id)}
                        className="overflow-hidden"
                      >
                        <div className="rounded-2xl bg-[#D1FAE5] border border-[#111111] p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#111111]">
                              Record Payment Made on {d.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPayAmount(String(d.monthlyEmi))}
                              className="text-[11px] font-bold text-[#111111] underline cursor-pointer"
                            >
                              Fill Full EMI ({currencySymbol}{Number(d.monthlyEmi).toLocaleString()})
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                            <input
                              type="number"
                              required
                              min="1"
                              step="any"
                              placeholder={`Amount (${currencySymbol})`}
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              className="sm:col-span-3 rounded-xl border border-[#111111] bg-white px-3 py-2 text-xs font-bold text-[#111111]"
                            />
                            <input
                              type="date"
                              required
                              value={payDate}
                              onChange={(e) => setPayDate(e.target.value)}
                              className="sm:col-span-3 rounded-xl border border-[#111111] bg-white px-3 py-2 text-xs text-[#111111]"
                            />
                            <input
                              type="text"
                              placeholder="Note (e.g. Monthly EMI / Extra prepayment)"
                              value={payNote}
                              onChange={(e) => setPayNote(e.target.value)}
                              className="sm:col-span-4 rounded-xl border border-[#111111] bg-white px-3 py-2 text-xs text-[#111111]"
                            />
                            <button
                              type="submit"
                              className="sm:col-span-2 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white text-xs font-bold py-2 cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {/* Payment History Toggle & List */}
                  <div className="pt-2 border-t border-[#111111]">
                    <button
                      type="button"
                      onClick={() => setOpenHistoryId(isHistOpen ? null : d.id)}
                      className="w-full flex items-center justify-between text-xs font-bold text-[#333333] hover:text-[#111111] cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-[#111111]" />
                        Payment History ({payments.length} recorded)
                      </span>
                      {isHistOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    <AnimatePresence>
                      {isHistOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 divide-y divide-[#111111] rounded-xl bg-[#FFF9E6] border border-[#111111] px-3.5">
                            {payments.length === 0 ? (
                              <p className="py-3 text-center text-xs text-[#555555]">
                                No payments logged yet. Click <strong>Log Payment</strong> above whenever you pay an EMI or make an extra prepayment.
                              </p>
                            ) : (
                              payments.map((p) => (
                                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 group">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <CheckCircle2 className="w-4 h-4 text-[#111111] shrink-0" />
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold text-[#111111] truncate">{p.note}</div>
                                      <div className="text-[11px] text-[#555555]">{p.date}</div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-xs font-extrabold text-[#111111]">
                                      -{currencySymbol}{Number(p.amount).toLocaleString()}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => onDeletePayment(d.id, p.id)}
                                      title="Undo payment"
                                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#555555] hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </SpotlightCard>
              );
            })
          )}
        </div>
      </div>

      {/* Snowball vs. Avalanche Debt Payoff Simulator */}
      <DebtPayoffSimulator debts={debts} currencySymbol={currencySymbol} />
    </div>
  );
}
