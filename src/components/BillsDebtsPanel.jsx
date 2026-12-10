import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarClock, Landmark, Plus, CheckCircle2, Circle, Trash2 } from 'lucide-react';
import { LOAN_PURPOSES, classifyLoan } from '../utils/loanClassifier';
import SpotlightCard from './SpotlightCard';

export default function BillsDebtsPanel({
  bills,
  debts,
  benchmark,
  currencySymbol,
  onAddBill,
  onToggleBill,
  onDeleteBill,
  onAddDebt,
  onToggleDebtPaid,
  onDeleteDebt,
}) {
  const showDebtsSection = benchmark.flags.hasLoans || debts.length > 0;
  const [tab, setTab] = useState('bills');
  const [showAdd, setShowAdd] = useState(false);

  const [billName, setBillName] = useState('');
  const [billAmt, setBillAmt] = useState('');
  const [billDay, setBillDay] = useState('15');
  const [billType, setBillType] = useState('bill');

  const [debtName, setDebtName] = useState('');
  const [debtPurpose, setDebtPurpose] = useState('education');
  const [debtApr, setDebtApr] = useState('');
  const [debtTotal, setDebtTotal] = useState('');
  const [debtEmi, setDebtEmi] = useState('');
  const [debtDay, setDebtDay] = useState('10');

  const handleBillSubmit = (e) => {
    e.preventDefault();
    if (!billName.trim() || !billAmt) return;
    onAddBill({
      name: billName.trim(),
      amount: Number(billAmt),
      dueDay: Number(billDay) || 15,
      type: billType,
    });
    setBillName('');
    setBillAmt('');
    setShowAdd(false);
  };

  const handleDebtSubmit = (e) => {
    e.preventDefault();
    if (!debtName.trim() || !debtTotal || !debtEmi) return;
    onAddDebt({
      name: debtName.trim(),
      purpose: debtPurpose,
      interestRate: Number(debtApr) || 0,
      total: Number(debtTotal),
      remaining: Number(debtTotal),
      monthlyEmi: Number(debtEmi),
      dueDay: Number(debtDay) || 10,
    });
    setDebtName('');
    setDebtApr('');
    setDebtTotal('');
    setDebtEmi('');
    setShowAdd(false);
  };

  const monthlySubTotal = bills
    .filter((b) => b.type === 'subscription')
    .reduce((s, b) => s + (Number(b.amount) || 0), 0);

  return (
    <SpotlightCard className="p-5 space-y-4" delay={0.12}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[#111111] flex items-center gap-2">
            {tab === 'debts' ? (
              <Landmark className="w-4 h-4 text-[#111111]" />
            ) : (
              <CalendarClock className="w-4 h-4 text-[#111111]" />
            )}
            {showDebtsSection ? 'Bills, Subscriptions & Loans' : 'Bills & Subscriptions'}
          </h3>
          <p className="text-xs text-[#444444] mt-0.5">
            Subscriptions: {currencySymbol}
            {monthlySubTotal.toLocaleString()}/mo · Paying on time lifts your score
          </p>
        </div>

        <div className="flex items-center gap-2">
          {showDebtsSection && (
            <div className="flex rounded-xl bg-[#FFF3B0] border border-[#111111] p-0.5 text-xs font-bold">
              <button
                onClick={() => {
                  setTab('bills');
                  setShowAdd(false);
                }}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  tab === 'bills'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#444444] hover:text-[#111111]'
                }`}
              >
                Bills ({bills.length})
              </button>
              <button
                onClick={() => {
                  setTab('debts');
                  setShowAdd(false);
                }}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  tab === 'debts'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#444444] hover:text-[#111111]'
                }`}
              >
                Loans ({debts.length})
              </button>
            </div>
          )}

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#111111] bg-[#FFF9E6] hover:bg-[#FFF3B0] px-2.5 py-1.5 text-xs font-bold text-[#111111] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#111111]" />
            Add
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {showAdd && tab === 'bills' && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleBillSubmit}
            className="overflow-hidden"
          >
            <div className="rounded-2xl glass-subpanel p-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                required
                placeholder="e.g. Internet / Rent / Spotify"
                value={billName}
                onChange={(e) => setBillName(e.target.value)}
                className="sm:col-span-4 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <input
                type="number"
                required
                min="1"
                placeholder={`Amount (${currencySymbol})`}
                value={billAmt}
                onChange={(e) => setBillAmt(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <input
                type="number"
                min="1"
                max="31"
                placeholder="Due day"
                value={billDay}
                onChange={(e) => setBillDay(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <select
                value={billType}
                onChange={(e) => setBillType(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-[#111111] bg-white px-2 py-2 text-xs text-[#111111]"
              >
                <option value="bill">Bill</option>
                <option value="subscription">Sub</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white text-xs font-bold py-2 cursor-pointer"
              >
                Save
              </button>
            </div>
          </motion.form>
        )}

        {showAdd && tab === 'debts' && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleDebtSubmit}
            className="overflow-hidden"
          >
            <div className="rounded-2xl glass-subpanel p-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                required
                placeholder="e.g. Education Loan / Credit Card"
                value={debtName}
                onChange={(e) => setDebtName(e.target.value)}
                className="sm:col-span-5 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <select
                value={debtPurpose}
                onChange={(e) => setDebtPurpose(e.target.value)}
                className="sm:col-span-4 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              >
                {LOAN_PURPOSES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                max="60"
                step="0.1"
                placeholder="APR %"
                value={debtApr}
                onChange={(e) => setDebtApr(e.target.value)}
                className="sm:col-span-3 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <input
                type="number"
                required
                min="1"
                placeholder={`Total (${currencySymbol})`}
                value={debtTotal}
                onChange={(e) => setDebtTotal(e.target.value)}
                className="sm:col-span-5 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <input
                type="number"
                required
                min="1"
                placeholder={`Monthly EMI (${currencySymbol})`}
                value={debtEmi}
                onChange={(e) => setDebtEmi(e.target.value)}
                className="sm:col-span-4 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <button
                type="submit"
                className="sm:col-span-3 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white text-xs font-bold py-2 cursor-pointer"
              >
                Add Loan
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {tab === 'bills' ? (
        <div className="divide-y divide-[#111111]">
          {bills.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#555555]">
              No recurring bills tracked yet.
            </p>
          ) : (
            bills.map((b) => (
              <div
                key={b.id}
                className="py-2.5 flex items-center justify-between gap-3 group"
              >
                <button
                  onClick={() => onToggleBill(b.id)}
                  className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                >
                  {b.paid ? (
                    <CheckCircle2 className="w-5 h-5 text-[#111111] shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#CFC8B9] hover:text-[#4F6BFF] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold truncate ${
                        b.paid ? 'line-through text-[#555555]' : 'text-[#111111]'
                      }`}
                    >
                      {b.name}
                    </div>
                    <div className="text-[11px] text-[#555555]">
                      Due day {b.dueDay} · <span className="capitalize">{b.type}</span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-[#111111]">
                    {currencySymbol}
                    {Number(b.amount).toLocaleString()}
                  </span>
                  <button
                    onClick={() => onDeleteBill(b.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#555555] hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {debts.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#555555]">
              No active loans added yet. Click "+ Add" above to track an EMI.
            </p>
          ) : (
            debts.map((d) => {
              const paidOffPct = Math.min(
                100,
                Math.round(((d.total - d.remaining) / Math.max(1, d.total)) * 100)
              );
              const loanInfo = classifyLoan(d);
              return (
                <motion.div
                  key={d.id}
                  whileHover={{ y: -2 }}
                  className="rounded-2xl glass-subpanel p-4 group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-[#111111]">{d.name}</span>
                        <span
                          className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${loanInfo.badgeClass}`}
                        >
                          {loanInfo.label}
                        </span>
                        {Number(d.interestRate) > 0 && (
                          <span className="rounded-md bg-[#FFF3B0] px-1.5 py-0.5 text-[10px] font-bold text-[#333333]">
                            {d.interestRate}% APR
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#444444] mt-1">
                        EMI: <strong className="text-[#111111]">{currencySymbol}{Number(d.monthlyEmi).toLocaleString()}/mo</strong> · Remaining: {currencySymbol}{Number(d.remaining).toLocaleString()} ({paidOffPct}% paid off)
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        onClick={() => onToggleDebtPaid(d.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          d.paidThisMonth
                            ? 'bg-[#D1FAE5] text-[#111111] border border-[#111111]'
                            : 'bg-[#111111] text-white hover:bg-[#2C2A24]'
                        }`}
                      >
                        {d.paidThisMonth ? 'EMI Paid ✓' : 'Mark EMI Paid'}
                      </motion.button>
                      <button
                        onClick={() => onDeleteDebt(d.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#555555] hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${paidOffPct}%` }}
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
                  <p className="mt-2 text-[11px] text-[#333333] leading-relaxed">
                    <span className="font-bold text-[#111111]">Remark:</span> {loanInfo.remark}
                  </p>
                </motion.div>
              );
            })
          )}
        </div>
      )}
    </SpotlightCard>
  );
}
