import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CreditCard,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import DayOfMonthPicker from './DayOfMonthPicker';

export default function CreditCardsPanel({
  creditCards = [],
  currencySymbol = '₹',
  onAddCard,
  onAddSpend,
  onPayBill,
  onDeleteCard,
}) {
  const [name, setName] = useState('');
  const [bank, setBank] = useState('');
  const [limit, setLimit] = useState('');
  const [currentSpend, setCurrentSpend] = useState('');
  const [statementDay, setStatementDay] = useState(15);
  const [dueDay, setDueDay] = useState(5);
  const [spendInputs, setSpendInputs] = useState({});

  const totalLimit = creditCards.reduce((s, c) => s + (Number(c.limit) || 0), 0);
  const totalSpend = creditCards.reduce((s, c) => s + (Number(c.currentSpend) || 0), 0);
  const overallUtil = totalLimit > 0 ? Math.round((totalSpend / totalLimit) * 100) : 0;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim() || !limit || Number(limit) <= 0) return;
    onAddCard({
      name: name.trim(),
      bank: bank.trim(),
      limit: Number(limit),
      currentSpend: Number(currentSpend) || 0,
      statementDay,
      dueDay,
    });
    setName('');
    setBank('');
    setLimit('');
    setCurrentSpend('');
  };

  return (
    <SpotlightCard className="p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C4B5FD] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
            <CreditCard className="w-3.5 h-3.5" />
            Credit Cards & 30% CIBIL Guard
          </span>
          <h3 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
            Keep Utilization Under 30% & Never Pay 36% APR
          </h3>
          <p className="text-xs text-[#444444] mt-0.5">
            Track card limits, statement/due days, and pay full bills in 1 click straight from your Main Bank Account.
          </p>
        </div>

        {totalLimit > 0 && (
          <div
            className={`rounded-2xl border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-4 py-2 text-right ${
              overallUtil >= 50
                ? 'bg-[#FF4D6D] text-white'
                : overallUtil >= 30
                ? 'bg-[#FFD84D] text-[#111111]'
                : 'bg-[#00D67D] text-[#111111]'
            }`}
          >
            <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
              Total Utilization
            </div>
            <div className="font-display text-xl font-extrabold leading-none mt-0.5">
              {overallUtil}%
            </div>
          </div>
        )}
      </div>

      {/* Add Card Form */}
      <form onSubmit={handleCreate} className="rounded-2xl glass-subpanel p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            required
            placeholder="Card Name (e.g. HDFC Millennia / SBI Cashback)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sm:col-span-4 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-bold"
          />
          <input
            type="text"
            placeholder="Bank (e.g. HDFC)"
            value={bank}
            onChange={(e) => setBank(e.target.value)}
            className="sm:col-span-2 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-semibold"
          />
          <input
            type="number"
            required
            min="1000"
            placeholder={`Limit (${currencySymbol})`}
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="sm:col-span-3 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
          />
          <input
            type="number"
            min="0"
            placeholder={`Current Spend (${currencySymbol})`}
            value={currentSpend}
            onChange={(e) => setCurrentSpend(e.target.value)}
            className="sm:col-span-3 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <DayOfMonthPicker value={statementDay} onChange={setStatementDay} label="Bill:" align="left" />
            <DayOfMonthPicker value={dueDay} onChange={setDueDay} label="Due:" align="left" />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#00D67D] px-4 py-2 text-xs font-extrabold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Credit Card
          </button>
        </div>
      </form>

      {/* Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {creditCards.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl glass-subpanel p-6 text-center text-xs font-semibold text-[#555555]">
            No credit cards added yet — add one above to monitor your 30% CIBIL utilization guard.
          </div>
        ) : (
          creditCards.map((c) => {
            const util = Math.min(100, Math.round(((Number(c.currentSpend) || 0) / Math.max(1, Number(c.limit) || 1)) * 100));
            const isHigh = util >= 50;
            const isWarn = util >= 30 && util < 50;
            return (
              <div
                key={c.id}
                className="rounded-2xl bg-white border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-sm font-extrabold text-[#111111]">{c.name}</span>
                      {c.bank && (
                        <span className="rounded-full bg-[#DBEAFE] border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold">
                          {c.bank}
                        </span>
                      )}
                      {isHigh ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FF4D6D] text-white border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold">
                          <AlertTriangle className="w-3 h-3" /> High CIBIL Risk ({util}%)
                        </span>
                      ) : isWarn ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFD84D] text-[#111111] border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold">
                          <AlertTriangle className="w-3 h-3" /> Over 30% ({util}%)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D1FAE5] text-[#111111] border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold">
                          <ShieldCheck className="w-3 h-3" /> Healthy ({util}%)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#444444] mt-0.5">
                      Spend: <strong className="text-[#111111]">{currencySymbol}{Number(c.currentSpend).toLocaleString()}</strong> / {currencySymbol}{Number(c.limit).toLocaleString()} · Bill Day {c.statementDay} · Due Day {c.dueDay}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCard(c.id)}
                    className="p-1 text-[#555555] hover:text-[#FF4D6D] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Utilization Bar with 30% marker */}
                <div className="relative h-3 w-full rounded-full bg-[#FFFDF5] border-2 border-[#111111] overflow-hidden">
                  <div className="absolute left-[30%] top-0 bottom-0 w-0.5 bg-[#111111]/50 z-10" title="30% Healthy Limit" />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${util}%` }}
                    transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                    className={`h-full ${isHigh ? 'bg-[#FF4D6D]' : isWarn ? 'bg-[#FFD84D]' : 'bg-[#00D67D]'}`}
                  />
                </div>

                {/* Quick Add Spend + Pay Full Bill */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min="1"
                    placeholder={`+ Spend (${currencySymbol})`}
                    value={spendInputs[c.id] || ''}
                    onChange={(e) => setSpendInputs((prev) => ({ ...prev, [c.id]: e.target.value }))}
                    className="w-28 rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-2.5 py-1.5 text-xs font-extrabold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Number(spendInputs[c.id]) || 0;
                      if (amt > 0) {
                        onAddSpend(c.id, amt);
                        setSpendInputs((prev) => ({ ...prev, [c.id]: '' }));
                      }
                    }}
                    className="rounded-xl bg-[#FFF3B0] hover:bg-[#FFD84D] border-2 border-[#111111] px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                  >
                    + Spend
                  </button>
                  {Number(c.currentSpend) > 0 && (
                    <button
                      type="button"
                      onClick={() => onPayBill(c.id)}
                      className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-1.5 text-xs font-extrabold text-[#111111] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Pay Full Bill
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </SpotlightCard>
  );
}
