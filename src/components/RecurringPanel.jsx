import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Repeat,
  Plus,
  Play,
  Trash2,
  CalendarClock,
  CheckCircle2,
  Pause,
} from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import DayOfMonthPicker from './DayOfMonthPicker';

export default function RecurringPanel({
  recurring = [],
  currencySymbol = '₹',
  onAddRecurring,
  onToggleRecurring,
  onDeleteRecurring,
  onRunDueNow,
}) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [bucket, setBucket] = useState('need');
  const [dayOfMonth, setDayOfMonth] = useState('1');

  const currentYm = new Date().toISOString().slice(0, 7);
  const dueCount = recurring.filter((r) => r.active && r.lastLoggedMonth !== currentYm).length;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !amount || Number(amount) <= 0) return;
    onAddRecurring({
      title: title.trim(),
      amount: Number(amount),
      bucket,
      category:
        bucket === 'income'
          ? 'Recurring Income'
          : bucket === 'savings'
          ? 'Auto SIP / Savings'
          : 'Recurring Bill / Sub',
      dayOfMonth: Number(dayOfMonth) || 1,
    });
    setTitle('');
    setAmount('');
  };

  return (
    <SpotlightCard className="p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
            <Repeat className="w-3.5 h-3.5" />
            Recurring Auto-Transactions
          </span>
          <h3 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
            Monthly Schedule & Upcoming Bills
          </h3>
          <p className="text-xs text-[#444444] mt-0.5">
            Set up monthly pocket money, salary, rent, SIPs, or subscriptions—log all due items for {currentYm} in 1 click.
          </p>
        </div>

        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.96 }}
          type="button"
          disabled={dueCount === 0}
          onClick={onRunDueNow}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-4 py-2 text-xs font-extrabold text-[#111111] transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Play className="w-3.5 h-3.5" />
          {dueCount > 0 ? `Log ${dueCount} Due Item${dueCount > 1 ? 's' : ''} Now` : `All Logged for ${currentYm} ✓`}
        </motion.button>
      </div>

      {/* Add Recurring Rule Form */}
      <form onSubmit={handleSubmit} className="rounded-2xl glass-subpanel p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          required
          placeholder="e.g. Pocket Money / Rent / Nifty SIP / Spotify"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="sm:col-span-4 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-bold"
        />
        <select
          value={bucket}
          onChange={(e) => setBucket(e.target.value)}
          className="sm:col-span-2 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
        >
          <option value="income">+ Income</option>
          <option value="need">Need</option>
          <option value="want">Want</option>
          <option value="savings">Save / SIP</option>
        </select>
        <input
          type="number"
          required
          min="1"
          placeholder={`Amount (${currencySymbol})`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="sm:col-span-2 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
        />
        <div className="sm:col-span-2">
          <DayOfMonthPicker
            value={Number(dayOfMonth) || 1}
            onChange={(d) => setDayOfMonth(String(d))}
            className="w-full"
          />
        </div>
        <button
          type="submit"
          className="sm:col-span-2 flex items-center justify-center gap-1 rounded-xl bg-[#4F6BFF] hover:bg-[#111111] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] py-2 text-xs font-extrabold transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Rule
        </button>
      </form>

      {/* Upcoming Calendar Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {recurring.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl glass-subpanel p-6 text-center text-xs font-semibold text-[#555555]">
            No recurring rules yet — add your monthly allowance, salary, rent, or subscriptions above.
          </div>
        ) : (
          [...recurring]
            .sort((a, b) => a.dayOfMonth - b.dayOfMonth)
            .map((r) => {
              const loggedThisMonth = r.lastLoggedMonth === currentYm;
              return (
                <div
                  key={r.id}
                  className={`rounded-2xl border-2 border-[#111111] p-3.5 flex items-center justify-between gap-3 ${
                    r.active ? 'bg-white shadow-[3px_3px_0px_#111111]' : 'bg-[#F3F4F6] opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#FFD84D] border-2 border-[#111111] flex flex-col items-center justify-center shrink-0 leading-none">
                      <span className="text-[9px] font-extrabold uppercase">Day</span>
                      <span className="font-display text-sm font-extrabold">{r.dayOfMonth}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-extrabold text-[#111111] truncate">{r.title}</span>
                        {loggedThisMonth && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D1FAE5] border border-[#111111] px-1.5 py-0.5 text-[9px] font-extrabold text-[#111111]">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            Logged
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-[#555555] capitalize">
                        {r.bucket} · {currencySymbol}{Number(r.amount).toLocaleString()}/mo
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleRecurring(r.id)}
                      title={r.active ? 'Pause rule' : 'Resume rule'}
                      className="p-1.5 rounded-lg border border-[#111111] bg-[#FFF9E6] hover:bg-[#FFD84D] cursor-pointer"
                    >
                      {r.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecurring(r.id)}
                      className="p-1.5 rounded-lg text-[#555555] hover:text-[#FF4D6D] hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
        )}
      </div>
    </SpotlightCard>
  );
}
