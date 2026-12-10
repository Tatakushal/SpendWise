import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Landmark,
  Plus,
  Trash2,
  ShieldCheck,
  TrendingUp,
  Coins,
  Briefcase,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';

const POPULAR_BANKS = [
  'SBI (State Bank of India)',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Canara Bank',
  'Punjab National Bank (PNB)',
  'Bank of Baroda',
  'IDFC First Bank',
  'Union Bank of India',
  'IndusInd Bank',
  'Federal Bank',
  'Other Bank',
];

const ASSET_TYPE_META = {
  bank: { label: 'Bank Account', badge: 'bg-[#DBEAFE] text-[#111111] border-[#111111]', dot: 'bg-[#4F6BFF]' },
  liquid: { label: 'Liquid Cash', badge: 'bg-[#D1FAE5] text-[#111111] border-[#111111]', dot: 'bg-[#00D67D]' },
  investment: { label: 'Investments', badge: 'bg-[#FFF3B0] text-[#111111] border-[#111111]', dot: 'bg-[#FFD84D]' },
  property: { label: 'Property / Valuables', badge: 'bg-[#FFE5D9] text-[#9A3412] border-[#111111]', dot: 'bg-[#FF6B35]' },
};

const TIER_STYLES = {
  emerald: 'bg-[#D1FAE5] text-[#111111] border-[#111111]',
  teal: 'bg-[#D1FAE5] text-[#166534] border-[#111111]',
  amber: 'bg-[#FFE5D9] text-[#9A3412] border-[#111111]',
  orange: 'bg-[#FFE5D9] text-[#9A3412] border-[#111111]',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
};

export default function NetWorthPanel({
  assets,
  netWorthData,
  currencySymbol,
  onAddAsset,
  onDeleteAsset,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [showEfFormula, setShowEfFormula] = useState(false);
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [type, setType] = useState('bank');
  const [bankChoice, setBankChoice] = useState(POPULAR_BANKS[0]);
  const [customBank, setCustomBank] = useState('');

  const {
    netWorth,
    totalAssets,
    totalLiabilities,
    runwayMonths,
    score,
    tier,
    breakdown,
    tips,
    emergencyFund,
  } = netWorthData;

  const tierStyle = TIER_STYLES[tier.color] || TIER_STYLES.emerald;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value) return;
    const resolvedBank =
      type === 'bank'
        ? bankChoice === 'Other Bank'
          ? customBank.trim() || 'Bank Account'
          : bankChoice
        : '';
    const resolvedName =
      name.trim() ||
      (type === 'bank' ? `${resolvedBank} Savings` : 'My Asset');
    onAddAsset({
      name: resolvedName,
      value: Number(value),
      type,
      bankName: resolvedBank,
    });
    setName('');
    setValue('');
    setCustomBank('');
    setShowAdd(false);
  };

  return (
    <SpotlightCard className="p-5 sm:p-6 space-y-5" delay={0.05}>
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#111111]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3B0] border border-[#111111] px-2.5 py-0.5 text-xs font-bold text-[#111111]">
              <Landmark className="w-3.5 h-3.5 text-[#111111]" />
              Net Worth & Resilience
            </span>
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${tierStyle}`}>
              {tier.label}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-3">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111111]">
              {netWorth < 0 ? '-' : ''}
              {currencySymbol}
              <AnimatedNumber value={Math.abs(netWorth)} />
            </h2>
            <span className="text-xs font-medium text-[#444444]">
              Assets {currencySymbol}
              <AnimatedNumber value={totalAssets} /> − Loans {currencySymbol}
              <AnimatedNumber value={totalLiabilities} />
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-[#111111] text-[#FFFDF5] px-4 py-2.5 shadow-sm">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFD84D]">
              Net Worth Score
            </div>
            <div className="text-xs text-[#B7D3C2]">Parameter-fair</div>
          </div>
          <div className="pl-3 border-l border-white/15 text-right">
            <AnimatedNumber
              value={score}
              className="font-display text-2xl font-extrabold text-white leading-none"
            />
            <span className="text-xs text-[#9BC0AA]">/100</span>
          </div>
        </div>
      </div>

      {/* 3 Breakdown Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {breakdown.map((item) => (
          <motion.div
            key={item.id}
            whileHover={{ y: -2 }}
            className="rounded-2xl glass-subpanel p-3.5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#111111]">{item.label}</span>
              <span className="font-display font-extrabold text-[#111111]">
                <AnimatedNumber value={item.score} />
                <span className="text-[#555555] font-normal">/{item.max}</span>
              </span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${item.percent}%` }}
                transition={{ duration: 0.65 }}
                className={`h-full rounded-full ${
                  item.percent >= 80
                    ? 'bg-[#111111]'
                    : item.percent >= 55
                    ? 'bg-[#FF6B35]'
                    : 'bg-[#B91C1C]'
                }`}
              />
            </div>
            <p className="mt-2 text-[11px] text-[#444444] leading-relaxed">{item.summary}</p>
          </motion.div>
        ))}
      </div>

      {/* Assets List & Emergency Fund Blueprint */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#111111] flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-[#111111]" />
              What You Own ({assets.length} asset{assets.length === 1 ? '' : 's'})
            </span>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#111111] bg-[#FFF9E6] hover:bg-[#FFF3B0] px-2.5 py-1 text-xs font-bold text-[#111111] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#111111]" />
              Add Asset
            </motion.button>
          </div>

          <AnimatePresence>
            {showAdd && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleSubmit}
                className="overflow-hidden"
              >
                <div className="rounded-2xl glass-subpanel p-3.5 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="sm:col-span-4 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold text-[#111111]"
                    >
                      <option value="bank">Bank Account</option>
                      <option value="liquid">Liquid Cash / Wallet</option>
                      <option value="investment">Investment</option>
                      <option value="property">Property / Valuable</option>
                    </select>
                    <input
                      type="text"
                      required={type !== 'bank'}
                      placeholder={
                        type === 'bank'
                          ? 'Account label (e.g. Salary A/c, Savings ••4829)'
                          : 'e.g. Cash Wallet / Index Fund / Gold'
                      }
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="sm:col-span-4 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                    />
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder={`Balance (${currencySymbol})`}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      className="sm:col-span-2 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-2 text-xs font-extrabold text-[#111111]"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] text-xs font-extrabold py-2 cursor-pointer"
                    >
                      Save
                    </button>
                  </div>

                  {type === 'bank' && (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center pt-1">
                      <span className="sm:col-span-3 text-[11px] font-extrabold text-[#111111]">
                        Which Bank Account?
                      </span>
                      <select
                        value={bankChoice}
                        onChange={(e) => setBankChoice(e.target.value)}
                        className={`${
                          bankChoice === 'Other Bank' ? 'sm:col-span-4' : 'sm:col-span-9'
                        } rounded-xl border-2 border-[#111111] bg-white px-2.5 py-1.5 text-xs font-bold text-[#111111]`}
                      >
                        {POPULAR_BANKS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                      {bankChoice === 'Other Bank' && (
                        <input
                          type="text"
                          required
                          placeholder="Enter bank name..."
                          value={customBank}
                          onChange={(e) => setCustomBank(e.target.value)}
                          className="sm:col-span-5 rounded-xl border-2 border-[#111111] bg-white px-3 py-1.5 text-xs font-bold text-[#111111]"
                        />
                      )}
                    </div>
                  )}
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="divide-y divide-[#111111] rounded-2xl glass-subpanel px-3.5">
            {assets.length === 0 ? (
              <p className="py-5 text-center text-xs text-[#555555]">
                Add your cash balance, savings, or investments to calculate your Net Worth Score.
              </p>
            ) : (
              assets.map((a) => {
                const meta = ASSET_TYPE_META[a.type] || ASSET_TYPE_META.liquid;
                return (
                  <div
                    key={a.id}
                    className="py-3 flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`} />
                      <span className="text-sm font-semibold text-[#111111] truncate">
                        {a.name}
                      </span>
                      <span className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                        {a.bankName ? `${a.bankName} · ` : ''}{meta.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-[#111111]">
                        {currencySymbol}
                        {Number(a.value).toLocaleString()}
                      </span>
                      <button
                        onClick={() => onDeleteAsset(a.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#555555] hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                        title="Remove asset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Emergency Fund Blueprint */}
        <div className="lg:col-span-5 rounded-2xl glass-subpanel p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#111111] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#111111]" />
              Emergency Fund Need
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                TIER_STYLES[emergencyFund?.status?.color] || TIER_STYLES.emerald
              }`}
            >
              {emergencyFund?.status?.label || 'Active'}
            </span>
          </div>

          {emergencyFund && (
            <div className="space-y-2.5">
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-2xl font-extrabold text-[#111111]">
                    {currencySymbol}
                    <AnimatedNumber value={emergencyFund.targetAmount} />
                  </span>
                  <span className="text-[11px] font-bold text-[#111111]">
                    {emergencyFund.recommendedMonths} mo target
                  </span>
                </div>
                <div className="relative mt-2 h-2.5 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${emergencyFund.fundedPercent}%` }}
                    transition={{ duration: 0.7 }}
                    className="h-full rounded-full bg-[#111111]"
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#444444]">
                  <span>
                    Saved: <strong className="text-[#111111]">{currencySymbol}{emergencyFund.liquidCash.toLocaleString()}</strong> ({emergencyFund.fundedPercent}%)
                  </span>
                  <span>
                    {emergencyFund.gapAmount > 0 ? (
                      <>Gap: <strong className="text-[#B91C1C]">{currencySymbol}{emergencyFund.gapAmount.toLocaleString()}</strong></>
                    ) : (
                      <strong className="text-[#111111]">Goal Met ✓</strong>
                    )}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-white border border-[#111111] p-2.5 text-[11px] text-[#333333] space-y-1">
                <div className="flex items-center justify-between">
                  <span>Monthly Survival Cost:</span>
                  <strong className="text-[#111111]">
                    {currencySymbol}{emergencyFund.monthlySurvivalCost.toLocaleString()}/mo
                  </strong>
                </div>
                <div className="text-[10px] text-[#555555]">
                  Essentials ({currencySymbol}{emergencyFund.baseLivingEssentials.toLocaleString()})
                  {emergencyFund.mandatoryEmiTotal > 0
                    ? ` + Mandatory EMIs (${currencySymbol}${emergencyFund.mandatoryEmiTotal.toLocaleString()})`
                    : ''}
                </div>
                {emergencyFund.monthsToGoal > 0 && (
                  <div className="pt-1 border-t border-[#FFF3B0] text-[10px] text-[#111111] font-semibold">
                    At your savings pace ({currencySymbol}{emergencyFund.monthlySavingsPace.toLocaleString()}/mo), you’ll reach 100% in ~{emergencyFund.monthsToGoal} month{emergencyFund.monthsToGoal === 1 ? '' : 's'}.
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowEfFormula((v) => !v)}
                className="w-full flex items-center justify-between text-[11px] font-bold text-[#111111] hover:underline cursor-pointer"
              >
                <span>How your {emergencyFund.recommendedMonths} months were calculated</span>
                {showEfFormula ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              <AnimatePresence>
                {showEfFormula && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-xl bg-[#D1FAE5] border border-[#111111] p-2.5 space-y-1 text-[11px]">
                      {emergencyFund.factors.map((f, idx) => (
                        <div key={idx} className="flex items-center justify-between text-[#222222]">
                          <span>{f.label}</span>
                          <span className="font-bold text-[#111111]">
                            {f.months > 0 ? `+${f.months}` : f.months} mo
                          </span>
                        </div>
                      ))}
                      <div className="pt-1 border-t border-[#111111] flex items-center justify-between font-bold text-[#111111]">
                        <span>Total Recommended</span>
                        <span>{emergencyFund.recommendedMonths} mo ({runwayMonths} mo now)</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {tips.length > 0 && (
            <div className="pt-2 border-t border-[#111111] space-y-1.5">
              <div className="text-[11px] font-bold text-[#111111] flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-[#111111]" />
                Next Step
              </div>
              {tips.map((t, idx) => (
                <p key={idx} className="text-[11px] text-[#444444] leading-relaxed">
                  {t}
                </p>
              ))}
            </div>
          )}

          {totalLiabilities > 0 && (
            <div className="pt-2 border-t border-[#111111] flex items-center justify-between text-[11px] text-[#444444]">
              <span className="flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                Linked Loans / Debts
              </span>
              <span className="font-bold text-[#B91C1C]">
                -{currencySymbol}
                {totalLiabilities.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}
