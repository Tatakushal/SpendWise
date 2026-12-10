import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Snowflake, Zap, CalendarCheck2, Sparkles } from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';

function simulatePayoff(debts, extraMonthly, strategy = 'avalanche') {
  const active = debts
    .filter((d) => Number(d.remaining) > 0)
    .map((d) => ({
      id: d.id,
      name: d.name,
      balance: Number(d.remaining) || 0,
      apr: Math.max(0, Number(d.interestRate) || 10),
      emi: Math.max(250, Number(d.monthlyEmi) || Math.round((Number(d.remaining) || 0) * 0.04)),
    }));

  if (active.length === 0) {
    return { months: 0, totalInterest: 0, order: [] };
  }

  let months = 0;
  let totalInterest = 0;
  const maxMonths = 360;
  const order = [];

  while (active.some((l) => l.balance > 0.5) && months < maxMonths) {
    months += 1;
    // Accrue monthly interest
    active.forEach((l) => {
      if (l.balance <= 0) return;
      const interest = (l.balance * (l.apr / 100)) / 12;
      l.balance += interest;
      totalInterest += interest;
    });

    // Pay minimum EMIs first; roll freed EMIs into extra pool
    let extraPool = extraMonthly;
    active.forEach((l) => {
      if (l.balance <= 0) {
        extraPool += l.emi;
        return;
      }
      const pay = Math.min(l.balance, l.emi);
      l.balance -= pay;
      if (l.balance <= 0.5) {
        l.balance = 0;
        if (!order.includes(l.name)) order.push(l.name);
      }
    });

    // Apply extra pool by chosen strategy
    const targets = active
      .filter((l) => l.balance > 0)
      .sort((a, b) =>
        strategy === 'avalanche' ? b.apr - a.apr : a.balance - b.balance
      );

    for (const t of targets) {
      if (extraPool <= 0) break;
      const pay = Math.min(t.balance, extraPool);
      t.balance -= pay;
      extraPool -= pay;
      if (t.balance <= 0.5) {
        t.balance = 0;
        if (!order.includes(t.name)) order.push(t.name);
      }
    }
  }

  return {
    months,
    totalInterest: Math.round(totalInterest),
    order,
  };
}

export default function DebtPayoffSimulator({ debts = [], currencySymbol = '₹' }) {
  const [strategy, setStrategy] = useState('avalanche');
  const [extraMonthly, setExtraMonthly] = useState(2000);

  const activeDebts = debts.filter((d) => Number(d.remaining) > 0);

  const sim = useMemo(() => {
    const baseline = simulatePayoff(activeDebts, 0, strategy);
    const accelerated = simulatePayoff(activeDebts, extraMonthly, strategy);
    const monthsSaved = Math.max(0, baseline.months - accelerated.months);
    const interestSaved = Math.max(0, baseline.totalInterest - accelerated.totalInterest);

    const targetDate = new Date();
    targetDate.setMonth(targetDate.getMonth() + accelerated.months);
    const debtFreeLabel =
      accelerated.months === 0
        ? 'Debt-Free Now!'
        : targetDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

    return { baseline, accelerated, monthsSaved, interestSaved, debtFreeLabel };
  }, [activeDebts, extraMonthly, strategy]);

  if (activeDebts.length === 0) return null;

  return (
    <SpotlightCard className="p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
            <Zap className="w-3.5 h-3.5" />
            Debt Payoff Simulator
          </span>
          <h3 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
            Snowball vs. Avalanche Accelerator
          </h3>
          <p className="text-xs text-[#444444] mt-0.5">
            Drag the slider to see how adding an extra monthly payment slashes interest and brings your debt-free date closer.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#FFF9E6] border-2 border-[#111111] p-1">
          <button
            type="button"
            onClick={() => setStrategy('avalanche')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              strategy === 'avalanche'
                ? 'bg-[#FF6B35] text-white border border-[#111111]'
                : 'text-[#333333] hover:text-[#111111]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Avalanche (Highest APR)
          </button>
          <button
            type="button"
            onClick={() => setStrategy('snowball')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              strategy === 'snowball'
                ? 'bg-[#4F6BFF] text-white border border-[#111111]'
                : 'text-[#333333] hover:text-[#111111]'
            }`}
          >
            <Snowflake className="w-3.5 h-3.5" />
            Snowball (Smallest First)
          </button>
        </div>
      </div>

      {/* Interactive Extra Monthly Payment Slider */}
      <div className="rounded-2xl glass-subpanel p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-extrabold text-[#111111]">
            Extra Monthly Payment Toward Debt:
          </span>
          <span className="rounded-full bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-0.5 font-display text-sm font-extrabold text-[#111111]">
            +{currencySymbol}{extraMonthly.toLocaleString()}/mo
          </span>
        </div>

        <div className="relative h-6 flex items-center">
          <div className="w-full h-3.5 rounded-full bg-white border-2 border-[#111111] overflow-hidden">
            <motion.div
              animate={{ width: `${(extraMonthly / 25000) * 100}%` }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="h-full bg-gradient-to-r from-[#00D67D] via-[#FFD84D] to-[#FF6B35]"
            />
          </div>
          <motion.div
            animate={{ left: `calc(${(extraMonthly / 25000) * 100}% - 12px)` }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="pointer-events-none absolute w-6 h-6 rounded-full bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
          />
          <input
            type="range"
            min="0"
            max="25000"
            step="500"
            value={extraMonthly}
            onChange={(e) => setExtraMonthly(Number(e.target.value))}
            className="absolute inset-0 w-full opacity-0 cursor-pointer"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[0, 1000, 2000, 5000, 10000, 25000].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setExtraMonthly(val)}
              className={`flex-1 min-w-[56px] rounded-lg border-2 border-[#111111] py-1 text-[10px] font-extrabold transition cursor-pointer ${
                extraMonthly === val
                  ? 'bg-[#111111] text-[#FFD84D]'
                  : 'bg-white text-[#111111] hover:bg-[#FFD84D]'
              }`}
            >
              {val === 0 ? `${currencySymbol}0` : `+${currencySymbol}${val >= 1000 ? `${val / 1000}k` : val}`}
            </button>
          ))}
        </div>
      </div>

      {/* Live Results */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4"
        >
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/80 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Interest Saved
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            {currencySymbol}<AnimatedNumber value={sim.interestSaved} />
          </div>
          <div className="text-[11px] font-semibold text-[#111111]/80 mt-0.5">
            vs. {currencySymbol}{sim.baseline.totalInterest.toLocaleString()} baseline interest
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4"
        >
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/80">
            Time Cut Off
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
            <AnimatedNumber value={sim.monthsSaved} /> months
          </div>
          <div className="text-[11px] font-semibold text-[#111111]/80 mt-0.5">
            {sim.accelerated.months} mo instead of {sim.baseline.months} mo
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-2xl bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4"
        >
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/85 flex items-center gap-1">
            <CalendarCheck2 className="w-3.5 h-3.5" />
            New Debt-Free Date
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold">
            {sim.debtFreeLabel}
          </div>
          <div className="text-[11px] font-semibold text-white/85 mt-0.5 truncate">
            First payoff: {sim.accelerated.order[0] || activeDebts[0]?.name}
          </div>
        </motion.div>
      </div>
    </SpotlightCard>
  );
}
