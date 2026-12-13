import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Repeat, Plus, Trash2, PauseCircle, PlayCircle, Flame, Sparkles } from 'lucide-react';
import { sanitizeText } from '../utils/security';
import { triggerHaptic } from '../lib/nativeBridge';
import SpotlightCard from './SpotlightCard';
import DayOfMonthPicker from './DayOfMonthPicker';

const PRESETS = [
  { name: 'Netflix', amount: 199, cycle: 'monthly', category: 'Streaming' },
  { name: 'Spotify', amount: 119, cycle: 'monthly', category: 'Music' },
  { name: 'YouTube Premium', amount: 149, cycle: 'monthly', category: 'Streaming' },
  { name: 'Amazon Prime', amount: 1499, cycle: 'yearly', category: 'Shopping' },
  { name: 'Gym Membership', amount: 1500, cycle: 'monthly', category: 'Fitness' },
  { name: 'Jio / Airtel Fiber', amount: 799, cycle: 'monthly', category: 'Internet' },
  { name: 'iCloud / Google One', amount: 130, cycle: 'monthly', category: 'Cloud' },
  { name: 'ChatGPT Plus', amount: 1950, cycle: 'monthly', category: 'AI Tools' },
];

export default function SubscriptionsPanel({ user, currencySymbol = '₹', onLogSubscription }) {
  const storageKey = `spendwise_subscriptions_v1_${user?.uid || 'guest'}`;
  const [subs, setSubs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch {
      return [];
    }
  });
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [cycle, setCycle] = useState('monthly');
  const [day, setDay] = useState(5);

  useEffect(() => {
    try {
      setSubs(JSON.parse(localStorage.getItem(storageKey) || '[]'));
    } catch {
      setSubs([]);
    }
  }, [storageKey]);

  const persist = (next) => {
    setSubs(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const stats = useMemo(() => {
    let activeAnnual = 0;
    let pausedAnnual = 0;
    subs.forEach((s) => {
      const annual = s.cycle === 'yearly' ? s.amount : s.amount * 12;
      if (s.paused) pausedAnnual += annual;
      else activeAnnual += annual;
    });
    return {
      activeMonthly: Math.round(activeAnnual / 12),
      activeAnnual: Math.round(activeAnnual),
      pausedAnnual: Math.round(pausedAnnual),
      activeCount: subs.filter((s) => !s.paused).length,
    };
  }, [subs]);

  const addSub = (entry) => {
    const cleanName = sanitizeText(entry.name, 48);
    const num = Math.round(Number(entry.amount) || 0);
    if (!cleanName || num <= 0) return;
    triggerHaptic('light');
    persist([
      {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        amount: num,
        cycle: entry.cycle || 'monthly',
        day: Number(entry.day) || 5,
        paused: false,
      },
      ...subs,
    ]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    addSub({ name, amount, cycle, day });
    setName('');
    setAmount('');
  };

  const togglePause = (id) => {
    triggerHaptic('light');
    persist(subs.map((s) => (s.id === id ? { ...s, paused: !s.paused } : s)));
  };

  const deleteSub = (id) => {
    persist(subs.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Top Annual Burn KPI Banner */}
      <SpotlightCard className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE5D9] border-2 border-[#111111] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
              <Flame className="w-3 h-3 text-[#FF6B35]" />
              Annual Burn & Cancel Simulator
            </div>
            <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold text-[#111111]">
              Subscriptions & Renewals
            </h2>
            <p className="text-xs sm:text-sm text-[#444444] font-medium">
              Small ₹199–₹999 renewals silently add up. Toggle Pause on any subscription to simulate your instant yearly savings!
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#FFE5D9] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/75">
              Annual Burn ({stats.activeCount} active)
            </div>
            <div className="font-display text-2xl font-extrabold text-[#111111] tabular-nums mt-0.5">
              {currencySymbol}
              {stats.activeAnnual.toLocaleString('en-IN')}/yr
            </div>
          </div>
          <div className="rounded-2xl bg-[#FFF3B0] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/75">
              Monthly Equivalent
            </div>
            <div className="font-display text-2xl font-extrabold text-[#111111] tabular-nums mt-0.5">
              {currencySymbol}
              {stats.activeMonthly.toLocaleString('en-IN')}/mo
            </div>
          </div>
          <div className="rounded-2xl bg-[#D1FAE5] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/75">
              Simulated Yearly Savings
            </div>
            <div className="font-display text-2xl font-extrabold text-[#111111] tabular-nums mt-0.5">
              +{currencySymbol}
              {stats.pausedAnnual.toLocaleString('en-IN')}/yr
            </div>
          </div>
        </div>

        {/* 1-Tap Popular Presets */}
        <div className="space-y-2">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">
            1-Tap Quick Add Popular Subscriptions
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => addSub({ ...p, day: 5 })}
                className="rounded-xl border-2 border-[#111111] bg-[#FFF9E6] hover:bg-[#FFD84D] px-3 py-1.5 text-[11px] font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] transition cursor-pointer"
              >
                + {p.name} ({currencySymbol}{p.amount}/{p.cycle === 'yearly' ? 'yr' : 'mo'})
              </button>
            ))}
          </div>
        </div>
      </SpotlightCard>

      {/* Custom Add Form + Active List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SpotlightCard className="lg:col-span-5 p-5 space-y-3.5">
          <h3 className="font-display text-base font-extrabold text-[#111111]">Add Custom Subscription</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Service name (e.g., Hotstar, Notion)"
              className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3.5 py-2 text-xs font-bold text-[#111111]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`Cost (${currencySymbol})`}
                className="w-full rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-xs font-extrabold text-[#111111]"
              />
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
                className="w-full rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-bold text-[#111111]"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                Renewal Day
              </label>
              <DayOfMonthPicker value={day} onChange={setDay} />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4F6BFF] hover:bg-[#111111] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2.5 text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#FFD84D]" />
              Add Subscription
            </button>
          </form>
        </SpotlightCard>

        <SpotlightCard className="lg:col-span-7 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-extrabold text-[#111111]">
              Tracked Subscriptions ({subs.length})
            </h3>
            <span className="text-[11px] font-bold text-[#555555]">Pause to simulate cancel</span>
          </div>
          {subs.length === 0 ? (
            <div className="rounded-2xl bg-[#FFF9E6] border-2 border-dashed border-[#111111]/40 p-8 text-center space-y-1.5">
              <Sparkles className="w-6 h-6 mx-auto text-[#4F6BFF]" />
              <div className="text-xs font-extrabold text-[#111111]">No subscriptions tracked yet</div>
              <p className="text-[11px] text-[#555555]">Tap any quick-add preset above or add your own.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {subs.map((s) => {
                const yearly = s.cycle === 'yearly' ? s.amount : s.amount * 12;
                return (
                  <motion.div
                    key={s.id}
                    layout
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#111111] p-3.5 ${
                      s.paused ? 'bg-[#F3F4F6] opacity-70' : 'bg-white shadow-[3px_3px_0px_#111111]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#FFD84D] border-2 border-[#111111] flex items-center justify-center text-[#111111] shrink-0">
                        <Repeat className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className={`text-xs font-extrabold text-[#111111] truncate ${s.paused ? 'line-through' : ''}`}>
                          {s.name}
                        </div>
                        <div className="text-[10px] font-bold text-[#555555]">
                          Renews Day {s.day} · {currencySymbol}{yearly.toLocaleString('en-IN')}/yr
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-sm font-extrabold tabular-nums text-[#111111] mr-1">
                        {currencySymbol}{s.amount.toLocaleString('en-IN')}
                        <span className="text-[10px] font-bold text-[#555555]">/{s.cycle === 'yearly' ? 'yr' : 'mo'}</span>
                      </span>
                      {onLogSubscription && !s.paused && (
                        <button
                          type="button"
                          onClick={() => onLogSubscription(s)}
                          className="rounded-lg bg-[#D1FAE5] hover:bg-[#00D67D] border border-[#111111] px-2 py-1 text-[10px] font-extrabold text-[#111111] cursor-pointer"
                        >
                          Log Paid
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => togglePause(s.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border border-[#111111] px-2 py-1 text-[10px] font-extrabold cursor-pointer ${
                          s.paused ? 'bg-[#FFD84D] text-[#111111]' : 'bg-[#FFF9E6] text-[#111111]'
                        }`}
                      >
                        {s.paused ? <PlayCircle className="w-3 h-3" /> : <PauseCircle className="w-3 h-3" />}
                        {s.paused ? 'Resume' : 'Pause'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSub(s.id)}
                        aria-label="Delete subscription"
                        className="p-1.5 rounded-lg bg-[#FFE5D9] hover:bg-[#FF4D6D] hover:text-white border border-[#111111] text-[#111111] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}
