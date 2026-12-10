import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  CheckCircle2,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';

export default function SplitsPanel({
  splits = [],
  currencySymbol = '₹',
  onAddSplit,
  onToggleSplitSettled,
  onDeleteSplit,
}) {
  const [person, setPerson] = useState('');
  const [description, setDescription] = useState('');
  const [totalBill, setTotalBill] = useState('');
  const [splitWays, setSplitWays] = useState('2');
  const [direction, setDirection] = useState('owed_to_me');
  const [filter, setFilter] = useState('open');

  const openSplits = splits.filter((s) => !s.settled);
  const owedToMe = openSplits
    .filter((s) => s.direction === 'owed_to_me')
    .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  const iOwe = openSplits
    .filter((s) => s.direction === 'i_owe')
    .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  const netBalance = owedToMe - iOwe;

  const ways = Math.max(1, Number(splitWays) || 1);
  const computedShare =
    totalBill && Number(totalBill) > 0 ? Math.round((Number(totalBill) / ways) * 100) / 100 : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!person.trim() || computedShare <= 0) return;
    onAddSplit({
      person: person.trim(),
      description:
        ways > 1
          ? `${description.trim() || 'Shared Bill'} (÷${ways})`
          : description.trim() || 'Shared Expense',
      amount: computedShare,
      direction,
    });
    setPerson('');
    setDescription('');
    setTotalBill('');
    setSplitWays('2');
  };

  const visible = splits.filter((s) => {
    if (filter === 'open') return !s.settled;
    if (filter === 'settled') return s.settled;
    return true;
  });

  return (
    <SpotlightCard className="p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C4B5FD] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
            <Users className="w-3.5 h-3.5" />
            Friends & Roommates Ledger
          </span>
          <h2 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
            Split Expenses & Settle Up
          </h2>
          <p className="text-xs text-[#444444] mt-0.5">
            Track dinners, hostel orders, shared auto rides, or flat rent—1-click settle syncs straight into your Main Account.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-[#FFF9E6] border-2 border-[#111111] p-1">
          {[
            { id: 'open', label: `Open (${openSplits.length})` },
            { id: 'settled', label: 'Settled' },
            { id: 'all', label: 'All' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3 py-1 text-xs font-extrabold transition cursor-pointer ${
                filter === f.id ? 'bg-[#111111] text-white' : 'text-[#444444] hover:text-[#111111]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/80 flex items-center gap-1">
            <ArrowDownLeft className="w-3.5 h-3.5" />
            Friends Owe You
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            {currencySymbol}<AnimatedNumber value={owedToMe} />
          </div>
        </div>

        <div className="rounded-2xl bg-[#FF6B35] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/85 flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            You Owe Friends
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold">
            {currencySymbol}<AnimatedNumber value={iOwe} />
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/80">
            Net Split Balance
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            {netBalance < 0 ? '-' : '+'}{currencySymbol}<AnimatedNumber value={Math.abs(netBalance)} />
          </div>
        </div>
      </div>

      {/* Quick Split Calculator Form */}
      <form onSubmit={handleSubmit} className="rounded-2xl glass-subpanel p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setDirection('owed_to_me')}
            className={`rounded-xl border-2 border-[#111111] py-2 text-xs font-extrabold transition cursor-pointer ${
              direction === 'owed_to_me'
                ? 'bg-[#00D67D] text-[#111111] shadow-[2px_2px_0px_#111111]'
                : 'bg-white text-[#444444]'
            }`}
          >
            They Owe Me (I paid)
          </button>
          <button
            type="button"
            onClick={() => setDirection('i_owe')}
            className={`rounded-xl border-2 border-[#111111] py-2 text-xs font-extrabold transition cursor-pointer ${
              direction === 'i_owe'
                ? 'bg-[#FF6B35] text-white shadow-[2px_2px_0px_#111111]'
                : 'bg-white text-[#444444]'
            }`}
          >
            I Owe Them (They paid)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            required
            placeholder="Friend / Roommate name"
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            className="sm:col-span-3 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-bold"
          />
          <input
            type="text"
            placeholder="For what? (e.g. Pizza / Flat WiFi)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="sm:col-span-4 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-semibold"
          />
          <input
            type="number"
            required
            min="1"
            step="any"
            placeholder={`Bill (${currencySymbol})`}
            value={totalBill}
            onChange={(e) => setTotalBill(e.target.value)}
            className="sm:col-span-2 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
          />
          <select
            value={splitWays}
            onChange={(e) => setSplitWays(e.target.value)}
            title="Split evenly by"
            className="sm:col-span-1 rounded-xl border-2 border-[#111111] bg-white px-1.5 py-2 text-xs font-extrabold"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>÷{n}</option>
            ))}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 flex items-center justify-center gap-1 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#00D67D] py-2 text-xs font-extrabold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add {computedShare > 0 ? `${currencySymbol}${computedShare}` : ''}
          </button>
        </div>
      </form>

      {/* Split List */}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {visible.length === 0 ? (
            <div className="rounded-2xl glass-subpanel p-6 text-center text-xs font-semibold text-[#555555]">
              All settled up! No {filter === 'open' ? 'pending' : ''} friend splits right now.
            </div>
          ) : (
            visible.map((s) => (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className={`rounded-2xl border-2 border-[#111111] p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                  s.settled ? 'bg-[#F3F4F6] opacity-75' : 'bg-white shadow-[3px_3px_0px_#111111]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl border-2 border-[#111111] flex items-center justify-center font-display text-xs font-extrabold shrink-0 ${
                      s.direction === 'owed_to_me' ? 'bg-[#00D67D] text-[#111111]' : 'bg-[#FF6B35] text-white'
                    }`}
                  >
                    {s.person.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#111111] truncate">{s.person}</span>
                      <span
                        className={`rounded-full border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold ${
                          s.direction === 'owed_to_me' ? 'bg-[#D1FAE5] text-[#111111]' : 'bg-[#FFE5D9] text-[#111111]'
                        }`}
                      >
                        {s.direction === 'owed_to_me' ? 'Owes you' : 'You owe'}
                      </span>
                    </div>
                    <div className="text-xs text-[#555555] truncate">
                      {s.description} · {s.date}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-display text-base font-extrabold text-[#111111]">
                    {currencySymbol}{Number(s.amount).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleSplitSettled(s.id, true)}
                    className={`inline-flex items-center gap-1 rounded-xl border-2 border-[#111111] px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                      s.settled
                        ? 'bg-white text-[#444444] hover:bg-[#FFD84D]'
                        : 'bg-[#00D67D] hover:bg-[#FFD84D] text-[#111111] shadow-[2px_2px_0px_#111111]'
                    }`}
                  >
                    {s.settled ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reopen
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Settle Up
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSplit(s.id)}
                    className="p-1.5 rounded-lg text-[#555555] hover:text-[#FF4D6D] hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </SpotlightCard>
  );
}
