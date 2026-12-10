import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  CalendarClock,
  Landmark,
} from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';
import DayOfMonthPicker from './DayOfMonthPicker';

const INVESTMENT_TYPES = [
  { id: 'Fixed Deposit (FD)', group: 'fixed', defaultRate: 7.2, isLumpSum: true, badge: 'bg-[#DBEAFE]' },
  { id: 'Recurring Deposit (RD)', group: 'fixed', defaultRate: 7.0, isLumpSum: false, badge: 'bg-[#DBEAFE]' },
  { id: 'Mutual Fund SIP', group: 'equity', defaultRate: 12.0, isLumpSum: false, badge: 'bg-[#D1FAE5]' },
  { id: 'Index Fund / ETF', group: 'equity', defaultRate: 12.0, isLumpSum: false, badge: 'bg-[#D1FAE5]' },
  { id: 'Stocks / Equity', group: 'equity', defaultRate: 14.0, isLumpSum: true, badge: 'bg-[#D1FAE5]' },
  { id: 'PPF / EPF', group: 'fixed', defaultRate: 7.1, isLumpSum: false, badge: 'bg-[#FFF3B0]' },
  { id: 'NPS (Pension)', group: 'equity', defaultRate: 10.0, isLumpSum: false, badge: 'bg-[#FFF3B0]' },
  { id: 'Gold / SGB', group: 'gold', defaultRate: 10.5, isLumpSum: true, badge: 'bg-[#FFD84D]' },
  { id: 'Bonds / T-Bills', group: 'fixed', defaultRate: 7.8, isLumpSum: true, badge: 'bg-[#DBEAFE]' },
  { id: 'Real Estate / REIT', group: 'other', defaultRate: 9.0, isLumpSum: true, badge: 'bg-[#FFE5D9]' },
  { id: 'Crypto / Digital', group: 'other', defaultRate: 15.0, isLumpSum: true, badge: 'bg-[#E9D5FF]' },
  { id: 'Other Investment', group: 'other', defaultRate: 8.0, isLumpSum: true, badge: 'bg-[#F3F4F6]' },
];

const FILTER_TABS = [
  { id: 'all', label: 'All Assets' },
  { id: 'fixed', label: 'FDs, RDs, PPF & Bonds' },
  { id: 'equity', label: 'SIPs, Funds & Stocks' },
  { id: 'gold', label: 'Gold & SGB' },
  { id: 'other', label: 'Real Estate & Other' },
];

function getTypeMeta(typeId) {
  return (
    INVESTMENT_TYPES.find((t) => t.id === typeId) ||
    INVESTMENT_TYPES.find((t) => typeId?.toLowerCase().includes('fd')) ||
    INVESTMENT_TYPES[2]
  );
}

function projectCompounding(sips, years) {
  const points = [];
  for (let y = 1; y <= years; y += 1) {
    let invested = 0;
    let totalValue = 0;
    sips.forEach((s) => {
      const P0 = Math.max(0, Number(s.currentValue) || 0);
      const pmt = Math.max(0, Number(s.monthlyAmount) || 0);
      const r = Math.max(0, Number(s.expectedReturn) || 8) / 100 / 12;
      const n = y * 12;

      invested += P0 + pmt * n;
      const fvLump = P0 * Math.pow(1 + r, n);
      const fvSip = r > 0 ? pmt * ((Math.pow(1 + r, n) - 1) / r) * (1 + r) : pmt * n;
      totalValue += fvLump + fvSip;
    });
    points.push({
      year: y,
      invested: Math.round(invested),
      totalValue: Math.round(totalValue),
      gain: Math.max(0, Math.round(totalValue - invested)),
    });
  }
  return points;
}

export default function InvestmentsPanel({
  sips = [],
  currencySymbol = '₹',
  onAddSip,
  onLogSipContribution,
  onDeleteSip,
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState(INVESTMENT_TYPES[0].id);
  const [institution, setInstitution] = useState('');
  const [monthlyAmount, setMonthlyAmount] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [expectedReturn, setExpectedReturn] = useState('7.2');
  const [dayOfMonth, setDayOfMonth] = useState('10');
  const [maturityDate, setMaturityDate] = useState('');
  const [horizonYears, setHorizonYears] = useState(5);
  const [filterGroup, setFilterGroup] = useState('all');

  const selectedMeta = getTypeMeta(type);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    const meta = getTypeMeta(nextType);
    setExpectedReturn(String(meta.defaultRate));
    if (meta.isLumpSum) setMonthlyAmount('');
  };

  const summary = useMemo(() => {
    const totalCurrent = sips.reduce((sum, s) => sum + (Number(s.currentValue) || 0), 0);
    const totalMonthly = sips.reduce((sum, s) => sum + (Number(s.monthlyAmount) || 0), 0);
    const curve = projectCompounding(sips, horizonYears);
    const finalPt = curve[curve.length - 1] || { invested: 0, totalValue: 0, gain: 0 };

    // Allocation mix
    const mix = { fixed: 0, equity: 0, gold: 0, other: 0 };
    sips.forEach((s) => {
      const grp = getTypeMeta(s.type).group;
      mix[grp] = (mix[grp] || 0) + (Number(s.currentValue) || 0);
    });

    return { totalCurrent, totalMonthly, curve, finalPt, mix };
  }, [sips, horizonYears]);

  const visibleItems = useMemo(() => {
    if (filterGroup === 'all') return sips;
    return sips.filter((s) => getTypeMeta(s.type).group === filterGroup);
  }, [sips, filterGroup]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddSip({
      name: name.trim(),
      type,
      institution: institution.trim(),
      monthlyAmount: Number(monthlyAmount) || 0,
      currentValue: Number(currentValue) || 0,
      expectedReturn: Number(expectedReturn) || selectedMeta.defaultRate,
      dayOfMonth: Number(dayOfMonth) || 10,
      maturityDate,
    });
    setName('');
    setInstitution('');
    setMonthlyAmount('');
    setCurrentValue('');
    setMaturityDate('');
  };

  const chartBars = useMemo(() => {
    if (summary.curve.length <= 6) return summary.curve;
    const step = (summary.curve.length - 1) / 5;
    return Array.from({ length: 6 }, (_, i) => summary.curve[Math.round(i * step)]);
  }, [summary.curve]);
  const maxBar = Math.max(1, ...chartBars.map((b) => b.totalValue));

  return (
    <div className="space-y-6">
      <SpotlightCard className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00D67D] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
              <TrendingUp className="w-3.5 h-3.5" />
              FDs, RDs, SIPs, Gold, PPF & Stocks
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#111111]">
              Complete Investments & Compounding Portfolio
            </h2>
            <p className="text-xs text-[#444444] mt-0.5">
              Track Fixed Deposits (FDs), Recurring Deposits (RDs), Mutual Fund SIPs, PPF/EPF, NPS, Gold/SGB, Bonds, Stocks, and Real Estate in one place.
            </p>
          </div>
        </div>

        {/* 3 Vivid KPI Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-2xl bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/85">
              Total Invested / Current Value
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold">
              {currencySymbol}<AnimatedNumber value={summary.totalCurrent} />
            </div>
            <div className="text-[11px] text-white/85 mt-0.5">
              Monthly SIP / RD: {currencySymbol}{summary.totalMonthly.toLocaleString()}/mo
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/80">
              Projected Value in {horizonYears} Years
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
              {currencySymbol}<AnimatedNumber value={summary.finalPt.totalValue} />
            </div>
            <div className="text-[11px] font-semibold text-[#111111]/80 mt-0.5">
              Principal Invested: {currencySymbol}{summary.finalPt.invested.toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/80 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Compounding & Interest Gain
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[#111111]">
              +{currencySymbol}<AnimatedNumber value={summary.finalPt.gain} />
            </div>
            <div className="text-[11px] font-semibold text-[#111111]/80 mt-0.5">
              FD interest + SIP / equity growth
            </div>
          </div>
        </div>

        {/* Asset Allocation Strip */}
        {summary.totalCurrent > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: 'FDs / RDs / PPF / Bonds', val: summary.mix.fixed, bg: 'bg-[#DBEAFE]' },
              { label: 'SIPs / Funds / Stocks', val: summary.mix.equity, bg: 'bg-[#D1FAE5]' },
              { label: 'Gold / SGB', val: summary.mix.gold, bg: 'bg-[#FFD84D]' },
              { label: 'Real Estate / Other', val: summary.mix.other, bg: 'bg-[#FFE5D9]' },
            ].map((m) => {
              const pct = Math.round((m.val / Math.max(1, summary.totalCurrent)) * 100);
              return (
                <div
                  key={m.label}
                  className={`rounded-xl ${m.bg} border-2 border-[#111111] px-3 py-2 text-xs`}
                >
                  <div className="text-[10px] font-extrabold uppercase text-[#111111]/75 truncate">
                    {m.label}
                  </div>
                  <div className="font-display text-sm font-extrabold text-[#111111] mt-0.5">
                    {currencySymbol}{m.val.toLocaleString()} ({pct}%)
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Interactive Compounding Horizon Slider + Bar Chart */}
        {sips.length > 0 && (
          <div className="rounded-2xl glass-subpanel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#111111]">
                  Compounding & FD Growth Horizon:
                </span>
                <span className="rounded-full bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-0.5 font-display text-xs font-extrabold">
                  {horizonYears} {horizonYears === 1 ? 'Year' : 'Years'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-[#4F6BFF] border border-[#111111]" />
                  Principal
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-[#00D67D] border border-[#111111]" />
                  Interest / Growth
                </span>
              </div>
            </div>

            {/* Custom Neo-Brutalist Gradient Slider + Thumb */}
            <div className="space-y-2.5">
              <div className="relative h-6 flex items-center">
                <div className="w-full h-3.5 rounded-full bg-white border-2 border-[#111111] overflow-hidden">
                  <motion.div
                    animate={{ width: `${((horizonYears - 1) / 24) * 100}%` }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="h-full bg-gradient-to-r from-[#00D67D] via-[#FFD84D] to-[#4F6BFF]"
                  />
                </div>
                <motion.div
                  animate={{ left: `calc(${((horizonYears - 1) / 24) * 100}% - 12px)` }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                  className="pointer-events-none absolute w-6 h-6 rounded-full bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[9px] font-extrabold text-[#111111]"
                >
                  {horizonYears}
                </motion.div>
                <input
                  type="range"
                  min="1"
                  max="25"
                  value={horizonYears}
                  onChange={(e) => setHorizonYears(Number(e.target.value))}
                  className="absolute inset-0 w-full opacity-0 cursor-pointer"
                  aria-label="Compounding horizon in years"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[1, 3, 5, 10, 15, 20, 25].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setHorizonYears(yr)}
                    className={`flex-1 min-w-[46px] rounded-lg border-2 border-[#111111] py-1 text-[10px] font-extrabold transition cursor-pointer ${
                      horizonYears === yr
                        ? 'bg-[#111111] text-[#FFD84D] shadow-[2px_2px_0px_#00D67D]'
                        : 'bg-white text-[#111111] hover:bg-[#FFD84D]'
                    }`}
                  >
                    {yr} {yr === 1 ? 'Yr' : 'Yrs'}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-44 flex items-end justify-around gap-3 pt-4">
              {chartBars.map((pt) => {
                const totalH = Math.max(8, Math.round((pt.totalValue / maxBar) * 100));
                const invShare = pt.totalValue > 0 ? Math.round((pt.invested / pt.totalValue) * 100) : 100;
                return (
                  <div key={pt.year} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
                    <span className="text-[10px] font-extrabold text-[#111111]">
                      {currencySymbol}
                      {pt.totalValue >= 100000
                        ? `${(pt.totalValue / 100000).toFixed(1)}L`
                        : pt.totalValue.toLocaleString()}
                    </span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${totalH}%` }}
                      transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                      className="w-full max-w-[54px] rounded-t-xl border-2 border-[#111111] overflow-hidden flex flex-col justify-end bg-[#00D67D]"
                    >
                      <div style={{ height: `${invShare}%` }} className="w-full bg-[#4F6BFF]" />
                    </motion.div>
                    <span className="text-[11px] font-extrabold text-[#111111]">Yr {pt.year}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Smart Adaptive Add Form (FD / RD / SIP / PPF / Gold / Stocks / Bonds / Crypto) */}
        <form onSubmit={handleSubmit} className="rounded-2xl glass-subpanel p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <select
              value={type}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="sm:col-span-3 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
            >
              {INVESTMENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder={
                selectedMeta.isLumpSum
                  ? 'e.g. SBI 3-Year FD / Sovereign Gold Bond / Reliance'
                  : 'e.g. HDFC RD / Nifty 50 SIP / PPF Account'
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="sm:col-span-5 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-bold"
            />
            <input
              type="text"
              placeholder="Bank / Broker (e.g. SBI, Zerodha, Groww)"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="sm:col-span-4 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-3">
              <label className="block text-[9px] font-extrabold uppercase text-[#555555] mb-0.5">
                {selectedMeta.isLumpSum ? `Principal / Value (${currencySymbol})` : `Current Value (${currencySymbol})`}
              </label>
              <input
                type="number"
                required={selectedMeta.isLumpSum}
                min="0"
                placeholder="50000"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
              />
            </div>

            {!selectedMeta.isLumpSum ? (
              <div className="sm:col-span-3">
                <label className="block text-[9px] font-extrabold uppercase text-[#555555] mb-0.5">
                  Monthly SIP / RD ({currencySymbol})
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="2500"
                  value={monthlyAmount}
                  onChange={(e) => setMonthlyAmount(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
                />
              </div>
            ) : (
              <div className="sm:col-span-3">
                <label className="block text-[9px] font-extrabold uppercase text-[#555555] mb-0.5">
                  Maturity Date (Optional)
                </label>
                <input
                  type="date"
                  value={maturityDate}
                  onChange={(e) => setMaturityDate(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-bold"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-[9px] font-extrabold uppercase text-[#555555] mb-0.5">
                Rate / Return (%)
              </label>
              <input
                type="number"
                min="0"
                max="40"
                step="0.1"
                value={expectedReturn}
                onChange={(e) => setExpectedReturn(e.target.value)}
                className="w-full rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[9px] font-extrabold uppercase text-[#555555] mb-0.5">
                {selectedMeta.isLumpSum ? 'Review Day' : 'Debit Day'}
              </label>
              <DayOfMonthPicker
                value={Number(dayOfMonth) || 10}
                onChange={(d) => setDayOfMonth(String(d))}
                className="w-full"
              />
            </div>

            <div className="sm:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#00D67D] py-2 text-xs font-extrabold transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>
        </form>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterGroup(f.id)}
              className={`rounded-xl border-2 border-[#111111] px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                filterGroup === f.id
                  ? 'bg-[#FFD84D] text-[#111111] shadow-[2px_2px_0px_#111111]'
                  : 'bg-white text-[#444444] hover:bg-[#FFF9E6]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Active Investments List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleItems.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl glass-subpanel p-6 text-center text-xs font-semibold text-[#555555]">
              No investments in this category yet — add an FD, RD, PPF, Gold SGB, Stock, or Mutual Fund SIP above!
            </div>
          ) : (
            visibleItems.map((s) => {
              const meta = getTypeMeta(s.type);
              return (
                <div
                  key={s.id}
                  className="rounded-2xl bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-[#111111] truncate">{s.name}</span>
                      <span className={`rounded-full ${meta.badge} border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold`}>
                        {s.type}
                      </span>
                      <span className="rounded-full bg-[#FFF3B0] border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold">
                        {s.expectedReturn}% p.a.
                      </span>
                    </div>
                    <div className="text-xs text-[#444444] flex flex-wrap items-center gap-2">
                      <span>
                        Value: <strong className="text-[#111111]">{currencySymbol}{Number(s.currentValue).toLocaleString()}</strong>
                      </span>
                      {s.institution && (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-[#111111]">
                          <Landmark className="w-3 h-3 text-[#4F6BFF]" />
                          {s.institution}
                        </span>
                      )}
                      {Number(s.monthlyAmount) > 0 && (
                        <span className="inline-flex items-center gap-0.5">
                          <CalendarClock className="w-3 h-3 text-[#4F6BFF]" />
                          Day {s.dayOfMonth}: {currencySymbol}{Number(s.monthlyAmount).toLocaleString()}/mo
                        </span>
                      )}
                      {s.maturityDate && (
                        <span className="text-[11px] font-bold text-[#00875A]">
                          Matures: {s.maturityDate}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {Number(s.monthlyAmount) > 0 && (
                      <button
                        type="button"
                        onClick={() => onLogSipContribution(s.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-1.5 text-xs font-extrabold text-[#111111] transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Log Deposit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteSip(s.id)}
                      className="p-1.5 rounded-lg text-[#555555] hover:text-[#FF4D6D] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </SpotlightCard>
    </div>
  );
}
