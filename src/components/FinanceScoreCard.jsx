import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  SlidersHorizontal,
  Info,
  TrendingUp,
  Scale,
  CheckCircle2,
  Share2,
} from 'lucide-react';
import { shareOrDownloadScoreCard } from '../utils/shareScoreCard';
import { triggerHaptic } from '../lib/nativeBridge';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';

const GRADE_STYLES = {
  emerald: { ring: '#00D67D', badge: 'bg-[#00D67D] text-[#111111] border-[#111111]' },
  teal: { ring: '#4F6BFF', badge: 'bg-[#4F6BFF] text-white border-[#111111]' },
  amber: { ring: '#FFD84D', badge: 'bg-[#FFD84D] text-[#111111] border-[#111111]' },
  orange: { ring: '#FF6B35', badge: 'bg-[#FF6B35] text-white border-[#111111]' },
  rose: { ring: '#FF4D6D', badge: 'bg-[#FF4D6D] text-white border-[#111111]' },
};

const INCOME_DEMO_SCALES = [
  { id: 'low', label: '0.25× Income', mult: 0.25 },
  { id: 'actual', label: 'Your Actual', mult: 1 },
  { id: 'high', label: '5× Income', mult: 5 },
];

export default function FinanceScoreCard({
  scoreData,
  currencySymbol,
  onOpenProfileModal,
}) {
  const [showFormulaInfo, setShowFormulaInfo] = useState(false);
  const [incomeScale, setIncomeScale] = useState('actual');
  const [sharing, setSharing] = useState(false);
  const [shareDone, setShareDone] = useState(false);

  const handleShareCard = async () => {
    setSharing(true);
    triggerHaptic('medium');
    try {
      const res = await shareOrDownloadScoreCard({ scoreData });
      if (res === 'shared' || res === 'downloaded') {
        setShareDone(true);
        setTimeout(() => setShareDone(false), 2600);
      }
    } finally {
      setSharing(false);
    }
  };

  const { total, grade, pillars, tips, ratios, benchmark } = scoreData;
  const style = GRADE_STYLES[grade.color] || GRADE_STYLES.emerald;

  const activeMult = INCOME_DEMO_SCALES.find((s) => s.id === incomeScale)?.mult || 1;
  const simulatedTotal = Math.round(ratios.totalTracked * activeMult);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (total / 100) * circumference;

  return (
    <SpotlightCard className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b-2 border-[#111111]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] px-3 py-0.5 text-xs font-extrabold text-[#111111] border-2 border-[#111111]">
              <Scale className="w-3.5 h-3.5" />
              Income-Agnostic Score
            </span>
            <span className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-extrabold border-2 ${style.badge}`}>
              {grade.label}
            </span>
          </div>
          <h2 className="mt-2 font-display text-lg sm:text-xl font-extrabold text-[#111111]">
            Your Habit & Spending Score
          </h2>
          <p className="text-xs sm:text-sm text-[#444444] mt-0.5 font-medium">{grade.desc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            disabled={sharing}
            onClick={handleShareCard}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111111] bg-[#00D67D] hover:bg-[#FFD84D] px-3.5 py-2 text-xs font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] transition cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-3.5 h-3.5 text-[#111111]" />
            {shareDone ? 'Card Saved ✓' : sharing ? 'Creating...' : 'Share Score Card'}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onOpenProfileModal}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111111] bg-[#FFF9E6] hover:bg-[#FFD84D] px-3.5 py-2 text-xs font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] transition cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#111111]" />
            Morph My Profile
          </motion.button>
        </div>
      </div>

      {/* Active Life-Context Badges */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-[#555555] mr-1">Tuned for:</span>
        {benchmark.contextTags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center rounded-lg bg-[#FFF3B0] border border-[#111111] px-2.5 py-1 text-xs font-semibold text-[#222222]"
          >
            {tag}
          </span>
        ))}
        <button
          onClick={() => setShowFormulaInfo((v) => !v)}
          className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-[#111111] hover:underline cursor-pointer"
        >
          <Info className="w-3.5 h-3.5" />
          {showFormulaInfo ? 'Hide fair formula' : 'Why is this fair?'}
        </button>
      </div>

      <AnimatePresence>
        {showFormulaInfo && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-2xl bg-[#D1FAE5] border border-[#111111] p-4 text-xs text-[#111111] space-y-1.5">
              <div className="font-bold text-[#111111]">
                Personalized Target Split: {benchmark.targets.need}% Needs · {benchmark.targets.want}% Wants · {benchmark.targets.savings}%{' '}
                {benchmark.flags.hasLoans ? 'Savings & Debt Payoff' : benchmark.flags.incomeStability === 'unstable' ? 'Runway & Tax Buffer' : 'Savings'}
              </div>
              <ul className="space-y-1 list-disc list-inside text-[#222222]">
                {benchmark.explanations.map((exp, idx) => (
                  <li key={idx}>{exp}</li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Grid: Gauge + 4 Pillars */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-2xl glass-subpanel p-5">
          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg className="relative w-40 h-40 -rotate-90" viewBox="0 0 136 136">
              <circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="12"
              />
              <motion.circle
                cx="68"
                cy="68"
                r={radius}
                fill="none"
                stroke={style.ring}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <AnimatedNumber
                value={total}
                className="font-display text-4xl font-extrabold text-[#111111] leading-none"
              />
              <span className="text-xs font-medium text-[#555555] mt-1">out of 100</span>
            </div>
          </div>

          <div className="mt-4 w-full text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#555555]">
              Proof: Same Habits, Any Income
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-white p-1 border border-[#111111]">
              {INCOME_DEMO_SCALES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setIncomeScale(s.id)}
                  className={`relative rounded-lg py-1 text-[11px] font-bold transition cursor-pointer ${
                    incomeScale === s.id ? 'text-[#FFFDF5]' : 'text-[#444444] hover:text-[#111111]'
                  }`}
                >
                  {incomeScale === s.id && (
                    <motion.span
                      layoutId="incomeProofPill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#111111]"
                    />
                  )}
                  <span className="relative z-10">{s.label}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#444444]">
              Tracked flow:{' '}
              <strong className="text-[#111111]">
                {currencySymbol}
                <AnimatedNumber value={simulatedTotal} />
              </strong>{' '}
              → Score stays <strong className="text-[#111111]">{total}/100</strong>
            </p>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {pillars.map((p) => (
              <motion.div
                key={p.id}
                whileHover={{ y: -2 }}
                className="rounded-2xl glass-subpanel p-4 transition-colors hover:border-[#111111]"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-[#111111]">{p.label}</span>
                  <span className="font-display font-extrabold text-[#111111]">
                    <AnimatedNumber value={p.score} />
                    <span className="text-xs font-normal text-[#555555]">/{p.max}</span>
                  </span>
                </div>
                <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#FFFDF5] border-2 border-[#111111] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${p.percent}%` }}
                    transition={{ duration: 0.65 }}
                    className={`h-full rounded-full ${
                      p.percent >= 80
                        ? 'bg-[#00D67D]'
                        : p.percent >= 55
                        ? 'bg-[#FFD84D]'
                        : 'bg-[#FF4D6D]'
                    }`}
                  />
                </div>
                <p className="mt-2 text-xs text-[#444444] leading-relaxed">{p.summary}</p>
              </motion.div>
            ))}
          </div>

          <div className="rounded-2xl glass-subpanel p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#111111] mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" />
              Fastest Ways to Lift Your Score
            </div>
            {tips.length === 0 ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Everything is on track! Keep logging expenses and maintaining your streaks.
              </div>
            ) : (
              <div className="space-y-2">
                {tips.map((tip, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-3 text-xs text-[#333333]"
                  >
                    <div className="flex items-start gap-2">
                      <TrendingUp className="w-3.5 h-3.5 text-[#111111] mt-0.5 shrink-0" />
                      <span>{tip.text}</span>
                    </div>
                    <span className="shrink-0 rounded-md bg-[#D1FAE5] border border-[#111111] px-2 py-0.5 font-bold text-[#111111]">
                      +{tip.potentialGain} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}
