import { useEffect, useMemo, useState } from 'react';
import { Flame, Globe, ArrowRightLeft, Plus, TrendingUp, RefreshCw } from 'lucide-react';
import { triggerHaptic } from '../lib/nativeBridge';
import SpotlightCard from './SpotlightCard';

const FALLBACK_RATES_USD = {
  INR: 84.5,
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  AED: 3.67,
  SGD: 1.34,
  JPY: 152.0,
};

function yearsToTarget(startCorpus, monthlySip, annualReturnPct, stepUpPct, inflationPct, targetAmount) {
  if (startCorpus >= targetAmount) return 0;
  if (monthlySip <= 0 && startCorpus <= 0) return null;
  const realRate = (1 + annualReturnPct / 100) / (1 + inflationPct / 100) - 1;
  const monthlyRate = realRate / 12;
  let corpus = startCorpus;
  let sip = monthlySip;
  for (let m = 1; m <= 600; m++) {
    corpus = corpus * (1 + monthlyRate) + sip;
    if (m % 12 === 0) sip = sip * (1 + stepUpPct / 100);
    if (corpus >= targetAmount) return Math.round((m / 12) * 10) / 10;
  }
  return null;
}

export default function WealthLabPanel({
  state,
  netWorthData,
  currencySymbol = '₹',
  onAddTransaction,
}) {
  const defaultSip = Math.max(2000, Math.round((state?.settings?.monthlyIncome || 30000) * 0.2));
  const [monthlySip, setMonthlySip] = useState(defaultSip);
  const [returnRate, setReturnRate] = useState(12);
  const [stepUp, setStepUp] = useState(10);
  const [inflation, setInflation] = useState(6);

  // Live Multi-Currency FX State
  const [rates, setRates] = useState(FALLBACK_RATES_USD);
  const [ratesLive, setRatesLive] = useState(false);
  const [fxAmount, setFxAmount] = useState('100');
  const [fxFrom, setFxFrom] = useState('USD');
  const [fxTo, setFxTo] = useState(state?.settings?.currency || 'INR');
  const [fxNote, setFxNote] = useState('International Client / Travel');
  const [fxType, setFxType] = useState('expense');

  const fetchRates = async () => {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      const data = await res.json();
      if (data?.rates?.INR) {
        setRates({
          INR: data.rates.INR,
          USD: 1,
          EUR: data.rates.EUR || 0.92,
          GBP: data.rates.GBP || 0.79,
          AED: data.rates.AED || 3.67,
          SGD: data.rates.SGD || 1.34,
          JPY: data.rates.JPY || 152,
        });
        setRatesLive(true);
      }
    } catch {
      setRatesLive(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  const currentCorpus = Math.max(0, Number(netWorthData?.netWorth) || 0);
  const annualExpenses = Math.max(120000, (Number(state?.settings?.monthlyIncome) || 30000) * 0.65 * 12);
  const fireTarget = Math.round(annualExpenses * 25);

  const milestones = useMemo(() => {
    return [
      { label: '₹10 Lakh Milestone', amount: 1000000, bg: 'bg-[#D1FAE5]' },
      { label: '₹50 Lakh Milestone', amount: 5000000, bg: 'bg-[#FFF3B0]' },
      { label: '₹1 Crore Club', amount: 10000000, bg: 'bg-[#DBEAFE]' },
      { label: 'FIRE Freedom (25×)', amount: fireTarget, bg: 'bg-[#E9D5FF]' },
    ].map((m) => ({
      ...m,
      years: yearsToTarget(currentCorpus, monthlySip, returnRate, stepUp, inflation, m.amount),
    }));
  }, [currentCorpus, monthlySip, returnRate, stepUp, inflation, fireTarget]);

  const convertedAmount = useMemo(() => {
    const val = Number(fxAmount) || 0;
    const fromRate = rates[fxFrom] || 1;
    const toRate = rates[fxTo] || 1;
    return Math.round((val / fromRate) * toRate);
  }, [fxAmount, fxFrom, fxTo, rates]);

  const handleLogFx = (e) => {
    e.preventDefault();
    if (convertedAmount <= 0 || !onAddTransaction) return;
    triggerHaptic('success');
    onAddTransaction({
      title: `${fxNote.trim() || 'FX Entry'} (${fxAmount} ${fxFrom})`,
      amount: convertedAmount,
      type: fxType === 'income' ? 'income' : 'expense',
      bucket: fxType === 'income' ? 'income' : 'want',
      category: fxType === 'income' ? 'International Income' : 'Travel & FX',
      date: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. FIRE & Wealth Milestone Timeline Simulator */}
      <SpotlightCard className="p-5 sm:p-6 space-y-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
            <Flame className="w-3 h-3" />
            Inflation-Adjusted Wealth Timeline
          </div>
          <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold text-[#111111]">
            FIRE & ₹1 Crore Goal Simulator
          </h2>
          <p className="text-xs sm:text-sm text-[#444444] font-medium">
            Starting from your current Net Worth ({currencySymbol}{Math.round(currentCorpus).toLocaleString('en-IN')}), see real inflation-adjusted years to every milestone.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Monthly SIP / Savings', val: monthlySip, min: 1000, max: 150000, step: 1000, set: setMonthlySip, disp: `${currencySymbol}${monthlySip.toLocaleString('en-IN')}` },
            { label: 'Expected Return (p.a.)', val: returnRate, min: 6, max: 18, step: 0.5, set: setReturnRate, disp: `${returnRate}%` },
            { label: 'Annual SIP Step-Up', val: stepUp, min: 0, max: 25, step: 1, set: setStepUp, disp: `+${stepUp}%/yr` },
            { label: 'Inflation (CPI)', val: inflation, min: 3, max: 9, step: 0.5, set: setInflation, disp: `${inflation}%` },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-[#FFF9E6] border-2 border-[#111111] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-[#111111]">
                <span>{s.label}</span>
                <span className="text-[#4F6BFF] tabular-nums">{s.disp}</span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.val}
                onChange={(e) => s.set(Number(e.target.value))}
                className="w-full accent-[#4F6BFF] cursor-pointer"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {milestones.map((m) => (
            <div
              key={m.label}
              className={`rounded-2xl ${m.bg} border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-4 space-y-1`}
            >
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/75">
                <span>{m.label}</span>
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
              <div className="font-display text-2xl font-extrabold text-[#111111] tabular-nums">
                {m.years === 0 ? 'Achieved!' : m.years === null ? '50+ yrs' : `${m.years} yrs`}
              </div>
              <div className="text-[11px] font-bold text-[#111111]/75 tabular-nums">
                Target: {currencySymbol}{m.amount.toLocaleString('en-IN')}
              </div>
            </div>
          ))}
        </div>
      </SpotlightCard>

      {/* 2. Multi-Currency Live FX Converter & Quick Logger */}
      <SpotlightCard className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DBEAFE] border-2 border-[#111111] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
              <Globe className="w-3 h-3 text-[#4F6BFF]" />
              {ratesLive ? 'Live Exchange Rates' : 'Offline Fallback Rates'}
            </div>
            <h3 className="mt-1.5 font-display text-lg sm:text-xl font-extrabold text-[#111111]">
              Multi-Currency Travel & Freelance Converter
            </h3>
          </div>
          <button
            type="button"
            onClick={fetchRates}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF9E6] hover:bg-[#FFD84D] border-2 border-[#111111] px-3 py-1.5 text-xs font-extrabold text-[#111111] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh FX
          </button>
        </div>

        <form onSubmit={handleLogFx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="block text-[10px] font-extrabold uppercase text-[#555555] mb-1">Amount</label>
            <input
              type="number"
              min="1"
              value={fxAmount}
              onChange={(e) => setFxAmount(e.target.value)}
              className="w-full rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-sm font-extrabold text-[#111111]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-extrabold uppercase text-[#555555] mb-1">From</label>
            <select
              value={fxFrom}
              onChange={(e) => setFxFrom(e.target.value)}
              className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-2.5 py-2 text-xs font-extrabold text-[#111111]"
            >
              {Object.keys(rates).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-extrabold uppercase text-[#555555] mb-1">To</label>
            <select
              value={fxTo}
              onChange={(e) => setFxTo(e.target.value)}
              className="w-full rounded-xl border-2 border-[#111111] bg-[#D1FAE5] px-2.5 py-2 text-xs font-extrabold text-[#111111]"
            >
              {Object.keys(rates).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[10px] font-extrabold uppercase text-[#555555] mb-1">Converted Result</label>
            <div className="rounded-xl border-2 border-[#111111] bg-[#111111] text-[#FFD84D] px-3.5 py-2 font-display text-sm font-extrabold tabular-nums flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#00D67D]" />
                {convertedAmount.toLocaleString('en-IN')} {fxTo}
              </span>
              <span className="text-[10px] text-white/70">1 {fxFrom} = {((rates[fxTo] || 1) / (rates[fxFrom] || 1)).toFixed(2)} {fxTo}</span>
            </div>
          </div>

          <div className="sm:col-span-6">
            <input
              type="text"
              value={fxNote}
              onChange={(e) => setFxNote(e.target.value)}
              placeholder="Label (e.g., Upwork Payout or Dubai Hotel)"
              className="w-full rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-xs font-bold text-[#111111]"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={fxType}
              onChange={(e) => setFxType(e.target.value)}
              className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-extrabold text-[#111111]"
            >
              <option value="expense">Log as Expense</option>
              <option value="income">Log as Income</option>
            </select>
          </div>
          <button
            type="submit"
            className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2 text-xs font-extrabold text-[#111111] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Log Converted
          </button>
        </form>
      </SpotlightCard>
    </div>
  );
}
