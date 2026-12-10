import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Sliders, Plus, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import SpotlightCard from './SpotlightCard';

export default function EnvelopesPanel({
  envelopes = [],
  transactions = [],
  benchmark,
  currencySymbol = '₹',
  onSetEnvelope,
  onDeleteEnvelope,
}) {
  const allCats = useMemo(() => {
    const need = benchmark?.persona?.categories?.need || [];
    const want = benchmark?.persona?.categories?.want || [];
    return [...new Set([...need, ...want, 'Dining & Hangouts', 'Shopping & Lifestyle', 'Groceries & Essentials'])];
  }, [benchmark]);

  const [category, setCategory] = useState(allCats[0] || 'Dining & Hangouts');
  const [limit, setLimit] = useState('');

  const spentByCategory = useMemo(() => {
    const currentYm = new Date().toISOString().slice(0, 7);
    const map = {};
    transactions.forEach((t) => {
      if (t.bucket !== 'need' && t.bucket !== 'want') return;
      if ((t.date || currentYm).slice(0, 7) !== currentYm) return;
      const key = (t.category || '').toLowerCase();
      map[key] = (map[key] || 0) + (Number(t.amount) || 0);
    });
    return map;
  }, [transactions]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!category || !limit || Number(limit) <= 0) return;
    onSetEnvelope({ category, limit: Number(limit) });
    setLimit('');
  };

  return (
    <SpotlightCard className="p-6 space-y-5">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
          <Sliders className="w-3.5 h-3.5" />
          Category Budget Envelopes
        </span>
        <h3 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
          Monthly Spending Caps & Soft Alerts
        </h3>
        <p className="text-xs text-[#444444] mt-0.5">
          Bars turn <strong>Butter Yellow at 80%</strong> and <strong>Coral Red at 100%</strong> so you catch leaks early.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl glass-subpanel p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:col-span-6 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-extrabold"
        >
          {allCats.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          type="number"
          required
          min="1"
          placeholder={`Monthly Cap (${currencySymbol})`}
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          className="sm:col-span-4 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-extrabold"
        />
        <button
          type="submit"
          className="sm:col-span-2 flex items-center justify-center gap-1 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] py-2 text-xs font-extrabold transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Set Cap
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {envelopes.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl glass-subpanel p-6 text-center text-xs font-semibold text-[#555555]">
            No category envelopes yet — set a monthly cap above (e.g. Dining Out: {currencySymbol}2,500) to activate live alerts.
          </div>
        ) : (
          envelopes.map((env) => {
            const spent = spentByCategory[env.category.toLowerCase()] || 0;
            const pct = Math.round((spent / Math.max(1, env.limit)) * 100);
            const isOver = pct >= 100;
            const isWarn = pct >= 80 && pct < 100;

            return (
              <div
                key={env.id}
                className="rounded-2xl bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#111111]">{env.category}</span>
                      {isOver ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FF4D6D] text-white border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold">
                          <AlertTriangle className="w-3 h-3" />
                          Over Cap!
                        </span>
                      ) : isWarn ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD84D] text-[#111111] border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold">
                          <AlertTriangle className="w-3 h-3" />
                          80%+ Alert
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#D1FAE5] text-[#111111] border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" />
                          Safe
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#444444] mt-0.5">
                      <strong className="text-[#111111]">{currencySymbol}{spent.toLocaleString()}</strong> of {currencySymbol}{Number(env.limit).toLocaleString()} ({pct}%)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEnvelope(env.id)}
                    className="p-1 rounded-lg text-[#555555] hover:text-[#FF4D6D] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="h-3 w-full rounded-full bg-[#FFFDF5] border-2 border-[#111111] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, pct)}%` }}
                    transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                    className={`h-full ${
                      isOver ? 'bg-[#FF4D6D]' : isWarn ? 'bg-[#FFD84D]' : 'bg-[#00D67D]'
                    }`}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </SpotlightCard>
  );
}
