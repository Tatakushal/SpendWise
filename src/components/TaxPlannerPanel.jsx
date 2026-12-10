import { useMemo, useState } from 'react';
import { Calculator, Sparkles, CheckCircle2 } from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';

// Simplified Indian FY 2025-26 New Regime vs Old Regime estimator
function calcNewRegimeTax(annualIncome) {
  const stdDed = 75000;
  const taxable = Math.max(0, annualIncome - stdDed);
  if (taxable <= 1200000) return 0; // Section 87A rebate up to 12L taxable
  let tax = 0;
  const slabs = [
    [400000, 0],
    [400000, 0.05],
    [400000, 0.1],
    [400000, 0.15],
    [400000, 0.2],
    [400000, 0.25],
    [Infinity, 0.3],
  ];
  let rem = taxable;
  for (const [size, rate] of slabs) {
    const chunk = Math.min(rem, size);
    tax += chunk * rate;
    rem -= chunk;
    if (rem <= 0) break;
  }
  return Math.round(tax * 1.04); // +4% cess
}

function calcOldRegimeTax(annualIncome, ded80C, ded80D, otherDed) {
  const stdDed = 50000;
  const totalDed = stdDed + Math.min(150000, ded80C) + Math.min(75000, ded80D) + Math.max(0, otherDed);
  const taxable = Math.max(0, annualIncome - totalDed);
  if (taxable <= 500000) return 0;
  let tax = 0;
  if (taxable > 250000) tax += Math.min(250000, taxable - 250000) * 0.05;
  if (taxable > 500000) tax += Math.min(500000, taxable - 500000) * 0.2;
  if (taxable > 1000000) tax += (taxable - 1000000) * 0.3;
  return Math.round(tax * 1.04);
}

export default function TaxPlannerPanel({ state, currencySymbol = '₹' }) {
  const defaultAnnual = (Number(state.settings?.monthlyIncome) || 55000) * 12;
  const [annualIncome, setAnnualIncome] = useState(String(defaultAnnual || 660000));
  const [health80D, setHealth80D] = useState('25000');
  const [hraOrOther, setHraOrOther] = useState('0');

  // Auto-read 80C eligible investments (PPF / EPF / ELSS / Mutual Fund SIPs)
  const auto80C = useMemo(() => {
    const fromSips = (state.sips || []).reduce((sum, s) => {
      const t = `${s.type} ${s.name}`.toLowerCase();
      if (/ppf|epf|elss|tax|nps/.test(t)) {
        return sum + (Number(s.monthlyAmount) || 0) * 12 + (Number(s.currentValue) || 0);
      }
      return sum;
    }, 0);
    return Math.min(150000, Math.round(fromSips));
  }, [state.sips]);

  const result = useMemo(() => {
    const inc = Math.max(0, Number(annualIncome) || 0);
    const d80D = Math.max(0, Number(health80D) || 0);
    const dOther = Math.max(0, Number(hraOrOther) || 0);
    const newTax = calcNewRegimeTax(inc);
    const oldTax = calcOldRegimeTax(inc, auto80C, d80D, dOther);
    const winner = newTax <= oldTax ? 'new' : 'old';
    const savings = Math.abs(newTax - oldTax);
    return { inc, newTax, oldTax, winner, savings };
  }, [annualIncome, auto80C, health80D, hraOrOther]);

  const pct80C = Math.min(100, Math.round((auto80C / 150000) * 100));

  return (
    <SpotlightCard className="p-6 space-y-5">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
          <Calculator className="w-3.5 h-3.5" />
          Tax-Saving & Regime Estimator (FY 2025-26)
        </span>
        <h3 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
          New Regime vs. Old Regime Quick Comparator
        </h3>
        <p className="text-xs text-[#444444] mt-0.5">
          Automatically reads your PPF / EPF / ELSS SIPs toward the ₹1.5L Section 80C cap and shows which regime saves you more.
        </p>
      </div>

      {/* Inputs */}
      <div className="rounded-2xl glass-subpanel p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
            Annual Gross Income ({currencySymbol})
          </label>
          <input
            type="number"
            min="0"
            value={annualIncome}
            onChange={(e) => setAnnualIncome(e.target.value)}
            className="w-full rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-sm font-extrabold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
            Health Insurance — Sec 80D ({currencySymbol})
          </label>
          <input
            type="number"
            min="0"
            value={health80D}
            onChange={(e) => setHealth80D(e.target.value)}
            className="w-full rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-sm font-extrabold"
          />
        </div>
        <div>
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
            HRA / Home / Edu Loan Int. ({currencySymbol})
          </label>
          <input
            type="number"
            min="0"
            value={hraOrOther}
            onChange={(e) => setHraOrOther(e.target.value)}
            className="w-full rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-sm font-extrabold"
          />
        </div>
      </div>

      {/* Auto 80C Progress */}
      <div className="rounded-2xl bg-white border-2 border-[#111111] p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-extrabold">
          <span>Section 80C Auto-Tracked (PPF / EPF / ELSS)</span>
          <span>
            {currencySymbol}{auto80C.toLocaleString()} / {currencySymbol}1,50,000 ({pct80C}%)
          </span>
        </div>
        <div className="h-3 w-full rounded-full bg-[#FFFDF5] border-2 border-[#111111] overflow-hidden">
          <div style={{ width: `${pct80C}%` }} className="h-full bg-[#4F6BFF] transition-all duration-500" />
        </div>
      </div>

      {/* Side-by-Side Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          className={`rounded-2xl border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] ${
            result.winner === 'new' ? 'bg-[#00D67D]' : 'bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#111111]">
              New Tax Regime
            </span>
            {result.winner === 'new' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#111111] text-[#FFD84D] px-2.5 py-0.5 text-[10px] font-extrabold">
                <CheckCircle2 className="w-3 h-3" /> Best Choice
              </span>
            )}
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-[#111111]">
            {currencySymbol}<AnimatedNumber value={result.newTax} />
          </div>
          <div className="text-[11px] font-semibold text-[#111111]/80 mt-1">
            Includes ₹75,000 Standard Deduction · Zero tax up to ₹12L taxable
          </div>
        </div>

        <div
          className={`rounded-2xl border-2 border-[#111111] p-5 shadow-[4px_4px_0px_#111111] ${
            result.winner === 'old' ? 'bg-[#00D67D]' : 'bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#111111]">
              Old Tax Regime
            </span>
            {result.winner === 'old' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#111111] text-[#FFD84D] px-2.5 py-0.5 text-[10px] font-extrabold">
                <CheckCircle2 className="w-3 h-3" /> Best Choice
              </span>
            )}
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-[#111111]">
            {currencySymbol}<AnimatedNumber value={result.oldTax} />
          </div>
          <div className="text-[11px] font-semibold text-[#111111]/80 mt-1">
            Uses ₹50,000 Std Ded + 80C + 80D + HRA/Loan deductions
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-[#111111] text-white border-2 border-[#111111] p-3.5 flex items-center gap-2 text-xs font-bold">
        <Sparkles className="w-4 h-4 text-[#FFD84D] shrink-0" />
        <span>
          {result.savings === 0
            ? 'Both regimes result in identical tax for your current income & deductions!'
            : `${result.winner === 'new' ? 'New Regime' : 'Old Regime'} saves you ${currencySymbol}${result.savings.toLocaleString()} this year.`}
        </span>
      </div>
    </SpotlightCard>
  );
}
