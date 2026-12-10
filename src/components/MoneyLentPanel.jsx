import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HandCoins,
  Plus,
  Trash2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CalendarClock,
  Sparkles,
  Wallet,
} from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';
import DayOfMonthPicker from './DayOfMonthPicker';

function calcMonthlyRate(rate, unit) {
  const r = Math.max(0, Number(rate) || 0);
  return unit === 'monthly' ? r / 100 : r / 12 / 100;
}

function calcExpectedMonthly(principal, rate, unit, repaymentType, tenureMonths) {
  const P = Math.max(0, Number(principal) || 0);
  const r = calcMonthlyRate(rate, unit);
  const n = Math.max(1, Number(tenureMonths) || 12);
  if (P <= 0) return { monthly: 0, monthlyInterest: 0, totalInterest: 0 };

  if (repaymentType === 'interest_only') {
    const monthlyInterest = Math.round(P * r);
    return {
      monthly: monthlyInterest,
      monthlyInterest,
      totalInterest: Math.round(monthlyInterest * n),
    };
  }

  // Standard Reducing-Balance EMI
  if (r === 0) {
    const monthly = Math.round(P / n);
    return { monthly, monthlyInterest: 0, totalInterest: 0 };
  }
  const factor = Math.pow(1 + r, n);
  const emi = Math.round((P * r * factor) / (factor - 1));
  const totalInterest = Math.max(0, Math.round(emi * n - P));
  const monthlyInterest = Math.round(P * r);
  return { monthly: emi, monthlyInterest, totalInterest };
}

export default function MoneyLentPanel({
  lentLoans = [],
  currencySymbol = '₹',
  onAddLentLoan,
  onRecordLentPayment,
  onDeleteLentPayment,
  onDeleteLentLoan,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [borrower, setBorrower] = useState('');
  const [note, setNote] = useState('');
  const [principal, setPrincipal] = useState('');
  const [interestRate, setInterestRate] = useState('12');
  const [rateUnit, setRateUnit] = useState('yearly'); // 'yearly' | 'monthly'
  const [repaymentType, setRepaymentType] = useState('emi'); // 'emi' | 'interest_only'
  const [tenureMonths, setTenureMonths] = useState('12');
  const [dueDay, setDueDay] = useState('5');

  // Inline payment form state
  const [openPayId, setOpenPayId] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payInterest, setPayInterest] = useState('');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState('');
  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  const preview = useMemo(
    () => calcExpectedMonthly(principal, interestRate, rateUnit, repaymentType, tenureMonths),
    [principal, interestRate, rateUnit, repaymentType, tenureMonths]
  );

  const summary = useMemo(() => {
    const active = lentLoans.filter((l) => Number(l.remaining) > 0);
    const totalOut = active.reduce((s, l) => s + (Number(l.remaining) || 0), 0);
    const monthlyIn = active.reduce((s, l) => s + (Number(l.monthlyPayment) || 0), 0);
    const totalInterestEarned = lentLoans.reduce((s, l) => s + (Number(l.interestEarned) || 0), 0);
    return { totalOut, monthlyIn, totalInterestEarned, activeCount: active.length };
  }, [lentLoans]);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!borrower.trim() || !principal || Number(principal) <= 0) return;
    onAddLentLoan({
      borrower: borrower.trim(),
      note: note.trim(),
      principal: Number(principal),
      interestRate: Number(interestRate) || 0,
      rateUnit,
      repaymentType,
      tenureMonths: Number(tenureMonths) || 12,
      monthlyPayment: preview.monthly,
      dueDay: Number(dueDay) || 5,
    });
    setBorrower('');
    setNote('');
    setPrincipal('');
    setShowAdd(false);
  };

  const handleOpenPay = (loan) => {
    if (openPayId === loan.id) {
      setOpenPayId(null);
      return;
    }
    const r = calcMonthlyRate(loan.interestRate, loan.rateUnit);
    const currentMonthInterest = Math.round((Number(loan.remaining) || 0) * r);
    const expected =
      loan.repaymentType === 'interest_only'
        ? currentMonthInterest
        : Math.min(
            Math.round((Number(loan.remaining) || 0) + currentMonthInterest),
            Number(loan.monthlyPayment) || currentMonthInterest
          );

    setOpenPayId(loan.id);
    setPayAmount(String(expected));
    setPayInterest(String(Math.min(expected, currentMonthInterest)));
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayNote(
      loan.repaymentType === 'interest_only'
        ? 'Monthly interest received'
        : 'Monthly EMI received'
    );
  };

  const handleSubmitPay = (e, loanId) => {
    e.preventDefault();
    if (!payAmount || Number(payAmount) <= 0) return;
    onRecordLentPayment(loanId, {
      amount: Number(payAmount),
      interestPart: Number(payInterest) || 0,
      date: payDate,
      note: payNote,
    });
    setOpenPayId(null);
  };

  return (
    <SpotlightCard className="p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00D67D] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
            <HandCoins className="w-3.5 h-3.5" />
            Money Lent Out (Monthly Interest / EMI)
          </span>
          <h2 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
            People Paying You Back Monthly with Interest
          </h2>
          <p className="text-xs text-[#444444] mt-0.5">
            Track money someone borrowed from you—auto-calculates monthly EMI or monthly interest and adds every payment received straight into your Main Account.
          </p>
        </div>

        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#FFD84D] px-4 py-2 text-xs font-extrabold transition cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#FFD84D]" />
          {showAdd ? 'Close Form' : 'Lend Money (With Interest)'}
        </motion.button>
      </div>

      {/* 3 Vivid KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/85">
            Principal Still Out ({summary.activeCount} active)
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold">
            {currencySymbol}<AnimatedNumber value={summary.totalOut} />
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/80">
            Expected Monthly Inflow
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            +{currencySymbol}<AnimatedNumber value={summary.monthlyIn} />
            <span className="text-xs font-bold">/mo</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/80 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Total Interest Earned
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            +{currencySymbol}<AnimatedNumber value={summary.totalInterestEarned} />
          </div>
        </div>
      </div>

      {/* Add New Lent Loan Form */}
      <AnimatePresence>
        {showAdd && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleCreate}
            className="overflow-hidden"
          >
            <div className="rounded-2xl glass-subpanel p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                    Borrower Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul / Cousin / Colleague"
                    value={borrower}
                    onChange={(e) => setBorrower(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                    Purpose / Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bike purchase / Business capital"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Repayment Mode Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRepaymentType('emi')}
                  className={`rounded-xl border-2 border-[#111111] p-3 text-left transition cursor-pointer ${
                    repaymentType === 'emi'
                      ? 'bg-[#00D67D] shadow-[2px_2px_0px_#111111]'
                      : 'bg-white hover:bg-[#FFF3B0]'
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#111111]">Monthly EMI (Principal + Interest)</div>
                  <div className="text-[11px] text-[#333333] mt-0.5">
                    Pays a fixed monthly amount until principal reaches {currencySymbol}0.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRepaymentType('interest_only')}
                  className={`rounded-xl border-2 border-[#111111] p-3 text-left transition cursor-pointer ${
                    repaymentType === 'interest_only'
                      ? 'bg-[#FFD84D] shadow-[2px_2px_0px_#111111]'
                      : 'bg-white hover:bg-[#FFF3B0]'
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#111111]">Monthly Interest Only (Principal Later)</div>
                  <div className="text-[11px] text-[#333333] mt-0.5">
                    Pays interest every month and returns principal in lump sum or parts.
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                    Amount Lent ({currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="50000"
                    value={principal}
                    onChange={(e) => setPrincipal(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                    Interest Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={interestRate}
                    onChange={(e) => setInterestRate(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                    Rate Basis
                  </label>
                  <select
                    value={rateUnit}
                    onChange={(e) => setRateUnit(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#111111] bg-white px-2 py-2 text-xs font-extrabold"
                  >
                    <option value="yearly">% per Year (p.a.)</option>
                    <option value="monthly">% per Month</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                    Months
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="240"
                    value={tenureMonths}
                    onChange={(e) => setTenureMonths(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                    Due Day
                  </label>
                  <DayOfMonthPicker
                    value={Number(dueDay) || 5}
                    onChange={(d) => setDueDay(String(d))}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Live Calculation Banner */}
              <div className="rounded-xl bg-[#111111] text-white border-2 border-[#111111] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-white/75">Expected Monthly Payment: </span>
                  <strong className="font-display text-base text-[#00D67D]">
                    {currencySymbol}{preview.monthly.toLocaleString()}/mo
                  </strong>
                  <span className="text-white/70 ml-2">
                    (Total Interest over {tenureMonths} mo: <strong className="text-[#FFD84D]">{currencySymbol}{preview.totalInterest.toLocaleString()}</strong>)
                  </span>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] text-[#111111] border-2 border-[#111111] px-4 py-2 text-xs font-extrabold transition cursor-pointer"
                >
                  Save Lent Loan →
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Active Lent Loans List */}
      <div className="space-y-3.5">
        {lentLoans.length === 0 ? (
          <div className="rounded-2xl glass-subpanel p-6 text-center text-xs font-semibold text-[#555555]">
            No money lent out with interest yet. Click <strong>“Lend Money (With Interest)”</strong> above when someone borrows from you and pays you back monthly.
          </div>
        ) : (
          lentLoans.map((loan) => {
            const repaidPrincipal = Math.max(0, (Number(loan.principal) || 0) - (Number(loan.remaining) || 0));
            const repaidPct = Math.min(
              100,
              Math.round((repaidPrincipal / Math.max(1, Number(loan.principal) || 1)) * 100)
            );
            const isPayOpen = openPayId === loan.id;
            const isHistOpen = expandedHistoryId === loan.id;
            const rateLabel = `${loan.interestRate}% ${loan.rateUnit === 'monthly' ? '/mo' : 'p.a.'}`;

            return (
              <div
                key={loan.id}
                className="rounded-2xl bg-white border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-4 space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-extrabold text-[#111111]">
                        {loan.borrower}
                      </span>
                      <span className="rounded-full bg-[#FFD84D] border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold text-[#111111]">
                        {rateLabel}
                      </span>
                      <span className="rounded-full bg-[#D1FAE5] border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold text-[#111111]">
                        {loan.repaymentType === 'interest_only' ? 'Interest-Only Monthly' : 'Monthly EMI'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#555555]">
                        <CalendarClock className="w-3 h-3 text-[#4F6BFF]" />
                        Due Day {loan.dueDay}
                      </span>
                    </div>
                    <div className="text-xs text-[#444444]">
                      {loan.note && <span className="font-semibold text-[#111111] mr-2">{loan.note} ·</span>}
                      Expected: <strong className="text-[#111111]">{currencySymbol}{Number(loan.monthlyPayment).toLocaleString()}/mo</strong> · Interest Earned: <strong className="text-[#00875A]">{currencySymbol}{Number(loan.interestEarned || 0).toLocaleString()}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => handleOpenPay(loan)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3.5 py-1.5 text-xs font-extrabold text-[#111111] transition cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      {isPayOpen ? 'Close' : 'Record Payment Received'}
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => onDeleteLentLoan(loan.id)}
                      className="p-2 rounded-xl border-2 border-[#111111] text-[#555555] hover:text-[#FF4D6D] hover:bg-rose-50 cursor-pointer"
                      title="Delete record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Principal Repayment Progress */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#444444]">
                    <span>
                      Principal Returned: {currencySymbol}{repaidPrincipal.toLocaleString()} / {currencySymbol}{Number(loan.principal).toLocaleString()} ({repaidPct}%)
                    </span>
                    <span className="text-[#111111]">
                      {loan.remaining <= 0 ? (
                        <span className="inline-flex items-center gap-1 text-[#00875A]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Fully Repaid
                        </span>
                      ) : (
                        `${currencySymbol}${Number(loan.remaining).toLocaleString()} remaining`
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#FFFDF5] border-2 border-[#111111] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${repaidPct}%` }}
                      transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                      className="h-full bg-[#00D67D]"
                    />
                  </div>
                </div>

                {/* Inline Record Payment Received Form */}
                <AnimatePresence>
                  {isPayOpen && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={(e) => handleSubmitPay(e, loan.id)}
                      className="overflow-hidden"
                    >
                      <div className="rounded-2xl bg-[#D1FAE5] border-2 border-[#111111] p-4 space-y-3">
                        <div className="text-xs font-extrabold text-[#111111]">
                          Record Monthly Payment Received from {loan.borrower} (auto-adds to Main Account)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <div className="sm:col-span-3">
                            <label className="block text-[9px] font-extrabold uppercase text-[#333333] mb-0.5">
                              Total Received ({currencySymbol})
                            </label>
                            <input
                              type="number"
                              required
                              min="1"
                              step="any"
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-1.5 text-xs font-extrabold"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[9px] font-extrabold uppercase text-[#333333] mb-0.5">
                              Interest Portion ({currencySymbol})
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={payInterest}
                              onChange={(e) => setPayInterest(e.target.value)}
                              className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-1.5 text-xs font-extrabold"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[9px] font-extrabold uppercase text-[#333333] mb-0.5">
                              Date
                            </label>
                            <input
                              type="date"
                              required
                              value={payDate}
                              onChange={(e) => setPayDate(e.target.value)}
                              className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-1.5 text-xs font-bold"
                            />
                          </div>
                          <div className="sm:col-span-3 flex items-end">
                            <button
                              type="submit"
                              className="w-full rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] py-2 text-xs font-extrabold transition cursor-pointer"
                            >
                              Save Inflow ✓
                            </button>
                          </div>
                        </div>
                        <div className="text-[11px] font-semibold text-[#111111]">
                          Principal reduction: <strong>{currencySymbol}{Math.max(0, (Number(payAmount) || 0) - (Number(payInterest) || 0)).toLocaleString()}</strong> · Interest earned: <strong>{currencySymbol}{(Number(payInterest) || 0).toLocaleString()}</strong>
                        </div>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                {/* Expandable Payment History */}
                {(loan.payments || []).length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setExpandedHistoryId(isHistOpen ? null : loan.id)}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-[#4F6BFF] hover:underline cursor-pointer"
                    >
                      {isHistOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      {isHistOpen ? 'Hide' : 'Show'} Payment History ({loan.payments.length})
                    </button>

                    <AnimatePresence>
                      {isHistOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden mt-2 space-y-1.5"
                        >
                          {loan.payments.map((p) => (
                            <div
                              key={p.id}
                              className="rounded-xl glass-subpanel px-3 py-2 flex items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <span className="font-extrabold text-[#111111]">
                                  +{currencySymbol}{Number(p.amount).toLocaleString()}
                                </span>
                                <span className="text-[#444444] ml-2">
                                  (Principal {currencySymbol}{Number(p.principalPart || 0).toLocaleString()} · Interest {currencySymbol}{Number(p.interestPart || 0).toLocaleString()})
                                </span>
                                <div className="text-[10px] text-[#555555]">
                                  {p.date} · {p.note}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onDeleteLentPayment(loan.id, p.id)}
                                className="p-1 rounded-md text-[#555555] hover:text-[#FF4D6D] cursor-pointer"
                                title="Undo payment"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </SpotlightCard>
  );
}
