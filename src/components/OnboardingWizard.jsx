import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  GraduationCap,
  Briefcase,
  Laptop,
  Users,
  PauseCircle,
  HeartHandshake,
  SlidersHorizontal,
  Activity,
  Home,
  Landmark,
  ShieldCheck,
  Scale,
  Tag,
  X,
} from 'lucide-react';
import {
  PERSONAS,
  getHousingOptions,
  INCOME_STABILITY_OPTIONS,
  computeFairBenchmark,
} from '../data/personas';
import { CURRENCIES, createDemoState } from '../data/demoData';
import { calculateFinanceScore } from '../utils/financeScore';
import { calculateNetWorthScore } from '../utils/netWorthScore';
import AnimatedNumber from './AnimatedNumber';
import DayOfMonthPicker from './DayOfMonthPicker';

const ALL_STEPS = [
  { id: 'profession', title: 'Who are you right now?', subtitle: 'Pick your life stage so SpendWise speaks your language.' },
  { id: 'stability', title: 'Income & housing reality', subtitle: 'Rent and variable income shouldn’t unfairly punish your score.' },
  { id: 'household', title: 'Who depends on you?', subtitle: 'Supporting a family naturally shifts essential spending.' },
  { id: 'loans', title: 'Loans & currency', subtitle: 'We distinguish Good Loans from Bad Loans automatically.' },
];

const PERSONA_VISUALS = {
  student: { icon: GraduationCap, accent: 'bg-[#00D67D]', text: 'text-[#111111]' },
  salaried: { icon: Briefcase, accent: 'bg-[#4F6BFF]', text: 'text-white' },
  freelancer: { icon: Laptop, accent: 'bg-[#FFD84D]', text: 'text-[#111111]' },
  family: { icon: Users, accent: 'bg-[#FF6B35]', text: 'text-white' },
  jobless: { icon: PauseCircle, accent: 'bg-[#C4B5FD]', text: 'text-[#111111]' },
  retired: { icon: HeartHandshake, accent: 'bg-[#111111]', text: 'text-white' },
  custom: { icon: SlidersHorizontal, accent: 'bg-[#00D67D]', text: 'text-[#111111]' },
};

const DEFAULT_INCOME_INR = {
  student: 8000,
  salaried: 55000,
  freelancer: 45000,
  family: 85000,
  jobless: 15000,
  retired: 35000,
  custom: 40000,
};

const DEFAULT_INCOME_INTL = {
  student: 500,
  salaried: 4200,
  freelancer: 3800,
  family: 6500,
  jobless: 1200,
  retired: 3000,
  custom: 3500,
};

function getSuggestedIncome(profId, currencyCode) {
  const table = currencyCode === 'INR' ? DEFAULT_INCOME_INR : DEFAULT_INCOME_INTL;
  return table[profId] ?? (currencyCode === 'INR' ? 25000 : 2500);
}

export default function OnboardingWizard({
  isOpen,
  freshMode = false,
  initialProfile,
  initialCurrency,
  initialIncome,
  onComplete,
  onSkip,
  onClose,
}) {
  const startCurrency = initialCurrency || 'INR';
  const startProf = initialProfile?.profession || 'student';

  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState(() => ({
    ...PERSONAS[startProf].defaultProfile,
    ...(initialProfile || {}),
  }));
  const [currency, setCurrency] = useState(startCurrency);
  const [incomeDay, setIncomeDay] = useState(1);
  const [monthlyIncome, setMonthlyIncome] = useState(() =>
    initialIncome && Number(initialIncome) > 0
      ? String(initialIncome)
      : String(getSuggestedIncome(startProf, startCurrency))
  );
  const [lastChangedNote, setLastChangedNote] = useState(
    'Pick any option on the left to watch your fair parameters morph live.'
  );

  const isStudent = profile.profession === 'student';
  const activeSteps = useMemo(() => {
    if (!isStudent) return ALL_STEPS;
    return [
      ALL_STEPS[0],
      {
        id: 'stability',
        title: 'Allowance & living setup',
        subtitle: 'Hostellers and day scholars have very different daily essentials.',
      },
      {
        id: 'loans',
        title: 'Education loans & currency',
        subtitle: 'Education loans are treated as Good Loans — never penalized unfairly.',
      },
    ];
  }, [isStudent]);

  const safeStep = Math.min(step, activeSteps.length - 1);
  const currentStep = activeSteps[safeStep];
  const currencyObj = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  const numericIncome = Math.max(0, Number(monthlyIncome) || 0);
  const formatNum = (n) =>
    Math.round(Number(n) || 0).toLocaleString(currencyObj.code === 'INR' ? 'en-IN' : 'en-US');

  const livePreview = useMemo(() => {
    const benchmark = computeFairBenchmark(profile);
    const demoState = createDemoState(profile.profession);
    const mergedState = {
      ...demoState,
      transactions: freshMode ? [] : demoState.transactions,
      bills: freshMode ? [] : demoState.bills,
      debts: freshMode ? [] : demoState.debts,
      settings: {
        ...demoState.settings,
        currency: currencyObj.code,
        currencySymbol: currencyObj.symbol,
        monthlyIncome: numericIncome || getSuggestedIncome(profile.profession, currencyObj.code),
        lifeProfile: profile,
        targets: benchmark.targets,
      },
    };
    const financeScore = calculateFinanceScore(demoState);
    const netWorth = calculateNetWorthScore(mergedState);
    return { benchmark, financeScore, netWorth };
  }, [profile, currencyObj, numericIncome, freshMode]);

  if (!isOpen) return null;

  const selectProfession = (profId) => {
    const p = PERSONAS[profId];
    setProfile({ ...p.defaultProfile });
    const suggested = getSuggestedIncome(profId, currency);
    setMonthlyIncome(String(suggested));
    setLastChangedNote(
      `Switched to ${p.label}: fair split shifted to ${p.baseTargets.need}/${p.baseTargets.want}/${p.baseTargets.savings}% with tailored categories.`
    );
  };

  const updateField = (patch, note) => {
    setProfile((prev) => ({ ...prev, ...patch }));
    if (note) setLastChangedNote(note);
  };

  const handleFinish = () => {
    onComplete({
      lifeProfile: profile,
      currency: currencyObj.code,
      currencySymbol: currencyObj.symbol,
      monthlyIncome: numericIncome,
      incomeDay: Math.min(28, Math.max(1, Number(incomeDay) || 1)),
      targets: livePreview.benchmark.targets,
    });
  };

  const incomeFieldMeta = (() => {
    if (profile.profession === 'student') {
      return profile.incomeStability === 'unstable'
        ? {
            label: 'Approx. Monthly Pocket Money + Part-Time Earnings',
            placeholder: currency === 'INR' ? 'e.g. 10000' : 'e.g. 600',
            hint: 'A rough monthly average is plenty — never lowers your Habit Score.',
          }
        : {
            label: 'Monthly Pocket Money / Allowance',
            placeholder: currency === 'INR' ? 'e.g. 8000' : 'e.g. 500',
            hint: 'Used to calculate your fair food/study guide & starter emergency cushion.',
          };
    }
    if (profile.profession === 'jobless') {
      return {
        label: 'Approx. Monthly Support / Side Income (0 if on savings)',
        placeholder: '0',
        hint: 'Enter 0 if living purely off savings during your break.',
      };
    }
    if (profile.incomeStability === 'unstable') {
      return {
        label: 'Approx. Average Monthly Income (Rough Estimate)',
        placeholder: currency === 'INR' ? 'e.g. 45000' : 'e.g. 3800',
        hint: 'Used to size your fair Runway & Emergency Fund — never penalizes slow months.',
      };
    }
    return {
      label: 'Monthly Take-Home Income',
      placeholder: currency === 'INR' ? 'e.g. 55000' : 'e.g. 4200',
      hint: 'Used for budget guides & emergency target — your Habit Score stays 100% income-agnostic.',
    };
  })();

  const { benchmark, financeScore, netWorth } = livePreview;
  const housingOptions = getHousingOptions(profile.profession);
  const selectablePersonas = Object.values(PERSONAS).filter((p) => p.id !== 'custom');

  const handleDismiss = onClose || onSkip;

  return (
    <div
      onClick={handleDismiss}
      className="fixed inset-0 z-50 flex items-stretch lg:items-center justify-center bg-[#111111]/75 backdrop-blur-sm p-0 lg:p-5 overflow-hidden lg:overflow-y-auto"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="w-full max-w-5xl h-[100dvh] lg:h-auto rounded-none lg:rounded-3xl bg-[#FFFDF5] text-[#111111] lg:border-2 border-[#111111] lg:shadow-[8px_8px_0px_#111111] overflow-hidden flex flex-col lg:my-auto"
      >
        {/* TOP HEADER BAR */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 pt-[max(0.85rem,env(safe-area-inset-top))] lg:pt-4 pb-3 sm:pb-4 border-b-2 border-[#111111] bg-[#FFD84D] onboarding-safe-top shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#FFFFFF] flex items-center justify-center text-[#FFD84D] shrink-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-xs sm:text-base font-extrabold text-[#111111] truncate">
                {freshMode ? 'Personalize SpendWise' : 'SpendWise Demo Setup'}
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-[#111111]/80 truncate">
                Step {safeStep + 1} of {activeSteps.length}
                <span className="hidden sm:inline"> · Watch your fair formula morph live</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1">
              {activeSteps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`h-2 sm:h-2.5 rounded-full border-2 border-[#111111] transition-all cursor-pointer ${
                    idx === safeStep
                      ? 'w-6 sm:w-8 bg-[#4F6BFF]'
                      : idx < safeStep
                      ? 'w-2.5 sm:w-3 bg-[#00D67D]'
                      : 'w-2.5 sm:w-3 bg-white'
                  }`}
                  aria-label={`Go to step ${idx + 1}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-1 rounded-xl bg-white hover:bg-[#111111] hover:text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-[#111111] transition cursor-pointer"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Go back and close onboarding"
              title="Go back"
              className="w-8 h-8 rounded-xl bg-white hover:bg-[#111111] hover:text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* MOBILE-ONLY COMPACT LIVE SPLIT PILL (replaces tall bottom preview card on phones) */}
        <div className="lg:hidden px-4 py-2 bg-[#111111] text-white flex items-center justify-between gap-2 text-[10px] font-extrabold shrink-0">
          <span className="text-[#FFD84D] truncate">
            {benchmark.persona.label}: {benchmark.targets.need}% Need · {benchmark.targets.want}% Want · {benchmark.targets.savings}% Save
          </span>
          <span className="rounded-md bg-[#00D67D] text-[#111111] px-2 py-0.5 shrink-0">
            {netWorth.emergencyFund.targetMonths}mo Safety
          </span>
        </div>

        {/* MAIN SPLIT STUDIO */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT: INTERACTIVE QUESTION DECK */}
          <div className="lg:col-span-7 flex flex-col justify-between min-h-0 bg-[#FFFDF5]">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                className="space-y-4 sm:space-y-5"
              >
                <div>
                  <span className="hidden sm:inline-flex items-center rounded-full bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
                    Question {safeStep + 1} of {activeSteps.length}
                  </span>
                  <h2 className="sm:mt-2.5 font-display text-xl sm:text-3xl font-extrabold text-[#111111] tracking-tight leading-tight">
                    {currentStep.title}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm font-medium text-[#444444]">
                    {currentStep.subtitle}
                  </p>
                </div>

                {/* STEP 1: 2x3 ZERO-SCROLL NEO-BRUTALIST PERSONA GRID (2 cols on phone too!) */}
                {currentStep.id === 'profession' && (
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    {selectablePersonas.map((p) => {
                      const active = profile.profession === p.id;
                      const visual = PERSONA_VISUALS[p.id] || PERSONA_VISUALS.student;
                      const Icon = visual.icon;
                      return (
                        <motion.button
                          key={p.id}
                          type="button"
                          whileHover={{ y: -3, scale: 1.01 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => selectProfession(p.id)}
                          className={`text-left rounded-2xl border-2 border-[#111111] p-3 sm:p-3.5 transition flex flex-col justify-between gap-2 cursor-pointer ${
                            active
                              ? `${visual.accent} ${visual.text} shadow-[3px_3px_0px_#111111] sm:shadow-[4px_4px_0px_#111111]`
                              : 'bg-white text-[#111111] hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#111111]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl border-2 border-[#111111] flex items-center justify-center shrink-0 ${
                                active ? 'bg-white text-[#111111]' : 'bg-[#FFF3B0] text-[#111111]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                            <span
                              className={`hidden sm:inline-block rounded-full border-2 border-[#111111] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                                active ? 'bg-[#111111] text-[#FFD84D]' : 'bg-[#FFF9E6] text-[#111111]'
                              }`}
                            >
                              {p.badge}
                            </span>
                          </div>
                          <div>
                            <div className="font-display text-xs sm:text-sm font-extrabold leading-snug">
                              {p.label}
                            </div>
                            <div
                              className={`text-[10px] sm:text-[11px] mt-0.5 leading-snug line-clamp-2 ${
                                active ? 'opacity-90 font-medium' : 'text-[#555555]'
                              }`}
                            >
                              {p.tagline}
                            </div>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {/* STEP 2: STABILITY, INCOME/POCKET MONEY & HOUSING */}
                {currentStep.id === 'stability' && (
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#333333] mb-2 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#4F6BFF]" />
                        {isStudent ? 'Allowance / Part-Time Rhythm' : 'Income Stability'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {INCOME_STABILITY_OPTIONS.map((opt) => {
                          const active = profile.incomeStability === opt.id;
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              whileHover={{ y: -2 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() =>
                                updateField(
                                  { incomeStability: opt.id },
                                  opt.id === 'unstable'
                                    ? 'Unstable income detected: increased Runway savings buffer & Emergency Fund target.'
                                    : 'Steady rhythm selected: balanced Needs/Wants/Savings split applied.'
                                )
                              }
                              className={`text-left rounded-2xl border-2 border-[#111111] p-3.5 transition cursor-pointer ${
                                active
                                  ? 'bg-[#00D67D] text-[#111111] shadow-[3px_3px_0px_#111111]'
                                  : 'bg-white hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#111111]'
                              }`}
                            >
                              <div className="text-xs font-extrabold text-[#111111]">{opt.label}</div>
                              <div className="text-[11px] text-[#333333] mt-0.5">{opt.desc}</div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Income / Pocket Money Input + Recurring Credit Day */}
                    <div className="rounded-2xl border-2 border-[#111111] bg-[#FFF9E6] shadow-[3px_3px_0px_#111111] p-4 space-y-3">
                      <label className="block text-xs font-extrabold text-[#111111]">
                        {incomeFieldMeta.label}
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-xl bg-[#FFD84D] border-2 border-[#111111] px-3.5 py-2 text-sm font-extrabold text-[#111111]">
                          {currencyObj.symbol}
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          placeholder={incomeFieldMeta.placeholder}
                          value={monthlyIncome}
                          onChange={(e) => {
                            setMonthlyIncome(e.target.value);
                            setLastChangedNote(
                              `Updated ${isStudent ? 'monthly allowance' : 'monthly income'} to ${currencyObj.symbol}${formatNum(e.target.value)} — budget amounts & emergency target adjusted live (Habit Score stays income-agnostic).`
                            );
                          }}
                          className="flex-1 min-w-[120px] rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-sm font-extrabold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                        />
                        <DayOfMonthPicker
                          value={incomeDay}
                          onChange={(d) => {
                            setIncomeDay(d);
                            setLastChangedNote(
                              `Scheduled your recurring ${isStudent ? 'pocket money' : 'salary'} credit on Day ${d} of every month.`
                            );
                          }}
                          label={isStudent ? 'Credit:' : 'Salary:'}
                        />
                      </div>
                      <p className="text-[11px] font-medium text-[#444444]">
                        {incomeFieldMeta.hint} Automatically creates a recurring credit on Day {incomeDay} of every month.
                      </p>
                    </div>

                    {/* Housing / Living Setup */}
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#333333] mb-2 flex items-center gap-1.5">
                        <Home className="w-3.5 h-3.5 text-[#FF6B35]" />
                        {isStudent ? 'Campus Living Situation' : 'Housing Situation'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {housingOptions.map((opt) => {
                          const active = profile.housing === opt.id;
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              whileHover={{ y: -2 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() =>
                                updateField(
                                  { housing: opt.id },
                                  `Housing set to ${opt.label}: fair Needs % & Emergency Fund runway calibrated automatically.`
                                )
                              }
                              className={`text-left rounded-2xl border-2 border-[#111111] p-3 transition cursor-pointer ${
                                active
                                  ? 'bg-[#FFD84D] text-[#111111] shadow-[3px_3px_0px_#111111]'
                                  : 'bg-white hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#111111]'
                              }`}
                            >
                              <div className="text-xs font-extrabold text-[#111111]">{opt.label}</div>
                              <div className="text-[11px] text-[#333333] mt-0.5 leading-snug">{opt.desc}</div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: HOUSEHOLD & DEPENDENTS (HIDDEN FOR STUDENTS) */}
                {currentStep.id === 'household' && (
                  <div className="space-y-5">
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#333333] mb-2 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#4F6BFF]" />
                        Marital Status
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {['single', 'married'].map((m) => {
                          const active = profile.maritalStatus === m;
                          return (
                            <motion.button
                              key={m}
                              type="button"
                              whileHover={{ y: -2 }}
                              whileTap={{ scale: 0.97 }}
                              onClick={() =>
                                updateField(
                                  { maritalStatus: m },
                                  m === 'married'
                                    ? 'Married / Partnered: added shared essentials room and balanced savings target.'
                                    : 'Single: independent budget ratios applied.'
                                )
                              }
                              className={`rounded-2xl border-2 border-[#111111] py-3.5 text-sm font-extrabold capitalize transition cursor-pointer ${
                                active
                                  ? 'bg-[#00D67D] text-[#111111] shadow-[3px_3px_0px_#111111]'
                                  : 'bg-white text-[#111111] hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#111111]'
                              }`}
                            >
                              {m}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-2xl border-2 border-[#111111] bg-[#FFF9E6] shadow-[3px_3px_0px_#111111] p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-extrabold text-[#111111]">
                          Financial Dependents
                        </div>
                        <div className="text-xs text-[#444444] mt-0.5">
                          Children, parents, or family members you support (+0.75 mo runway each)
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.max(0, (profile.dependents || 0) - 1);
                            updateField(
                              { dependents: next },
                              `Dependents set to ${next}: Needs allowance & liquid runway updated automatically.`
                            );
                          }}
                          className="w-9 h-9 rounded-xl bg-white hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] font-extrabold text-base cursor-pointer"
                        >
                          −
                        </button>
                        <span className="font-display text-2xl font-extrabold w-7 text-center text-[#111111]">
                          {profile.dependents || 0}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.min(8, (profile.dependents || 0) + 1);
                            updateField(
                              { dependents: next },
                              `Supporting ${next} dependent${next > 1 ? 's' : ''}: fair Needs % and Emergency Fund Runway increased.`
                            );
                          }}
                          className="w-9 h-9 rounded-xl bg-white hover:bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] font-extrabold text-base cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: LOANS & CURRENCY */}
                {currentStep.id === 'loans' && (
                  <div className="space-y-5">
                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() =>
                        updateField(
                          { hasLoans: !profile.hasLoans },
                          !profile.hasLoans
                            ? 'Active Loans enabled: unlocked Loans & EMIs tab + Good vs. Bad Loan remarks.'
                            : 'No active loans: Debt tracker stays tucked away cleanly.'
                        )
                      }
                      className={`w-full flex items-center justify-between rounded-2xl border-2 border-[#111111] p-4 transition cursor-pointer ${
                        profile.hasLoans
                          ? 'bg-[#00D67D] text-[#111111] shadow-[4px_4px_0px_#111111]'
                          : 'bg-white text-[#111111] hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#111111]'
                      }`}
                    >
                      <div className="flex items-center gap-3 text-left">
                        <div className="w-10 h-10 rounded-xl bg-[#FFD84D] border-2 border-[#111111] flex items-center justify-center shrink-0">
                          <Landmark className="w-5 h-5 text-[#111111]" />
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-[#111111]">
                            {isStudent ? 'I have an education loan or student EMI' : 'I have active loans or EMIs'}
                          </div>
                          <div className="text-xs text-[#333333] mt-0.5">
                            Education & home loans are rated as Good Loans — never punished unfairly.
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-7 h-7 rounded-lg border-2 border-[#111111] flex items-center justify-center shrink-0 ${
                          profile.hasLoans ? 'bg-[#111111] text-[#FFD84D]' : 'bg-white'
                        }`}
                      >
                        {profile.hasLoans && <Check className="w-4 h-4" />}
                      </span>
                    </motion.button>

                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#333333] mb-2">
                        Preferred Currency
                      </div>
                      <div className="grid grid-cols-4 gap-2.5">
                        {CURRENCIES.map((c) => {
                          const active = currency === c.code;
                          return (
                            <motion.button
                              key={c.code}
                              type="button"
                              whileHover={{ y: -2 }}
                              whileTap={{ scale: 0.96 }}
                              onClick={() => {
                                setCurrency(c.code);
                                setMonthlyIncome(String(getSuggestedIncome(profile.profession, c.code)));
                                setLastChangedNote(`Display currency switched to ${c.label}.`);
                              }}
                              className={`rounded-xl border-2 border-[#111111] py-2.5 text-xs font-extrabold transition cursor-pointer ${
                                active
                                  ? 'bg-[#4F6BFF] text-white shadow-[3px_3px_0px_#111111]'
                                  : 'bg-white text-[#111111] hover:bg-[#FFD84D] shadow-[2px_2px_0px_#111111]'
                              }`}
                            >
                              {c.label}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            </div>

            {/* STICKY FOOTER NAVIGATION (Thumb-zone on phones) */}
            <div className="px-4 sm:px-6 lg:px-7 py-3.5 border-t-2 border-[#111111] bg-white lg:bg-transparent flex items-center justify-between gap-3 shrink-0 safe-bottom-bar">
              <button
                type="button"
                onClick={() => {
                  if (safeStep === 0) handleDismiss?.();
                  else setStep((s) => Math.max(0, s - 1));
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FFF3B0] px-4 py-2.5 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {safeStep === 0 ? 'Go Back' : 'Back'}
              </button>

              {safeStep < activeSteps.length - 1 ? (
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setStep((s) => Math.min(activeSteps.length - 1, s + 1))}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4F6BFF] hover:bg-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-5 sm:px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white transition cursor-pointer"
                >
                  Next
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={handleFinish}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-5 sm:px-6 py-2.5 text-xs sm:text-sm font-extrabold text-[#111111] transition cursor-pointer"
                >
                  {freshMode ? 'Launch Workspace' : 'Launch Demo'}
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              )}
            </div>
          </div>

          {/* RIGHT: INTERACTIVE LIVE BLUEPRINT PREVIEW (Desktop/Tablet only so phones stay zero-scroll!) */}
          <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-[#0E111B] via-[#13182B] to-[#0B0E17] text-white p-6 flex-col justify-between gap-4 relative overflow-hidden">
            {/* Soft ambient depth glows */}
            <div className="pointer-events-none absolute -top-20 -right-16 w-60 h-60 rounded-full bg-[#4F6BFF]/25 blur-3xl" />
            <div className="pointer-events-none absolute bottom-10 -left-16 w-56 h-56 rounded-full bg-[#00D67D]/18 blur-3xl" />

            <div className="relative z-10 space-y-4">
              {/* Top Live Pill + Persona Tag */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 text-[10.5px] font-bold text-white">
                  <span className="relative flex h-2 w-2">
                    <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#00D67D]" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00D67D]" />
                  </span>
                  Live Blueprint
                </span>
                <span className="rounded-full bg-[#FFD84D]/15 border border-[#FFD84D]/35 px-2.5 py-0.5 text-[10.5px] font-bold text-[#FFD84D]">
                  {benchmark.persona.label} Plan
                </span>
              </div>

              {/* Dynamic Reaction Note */}
              <motion.div
                key={lastChangedNote}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/12 px-3.5 py-2.5 flex items-start gap-2 text-xs text-white/90 leading-relaxed"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FFD84D] shrink-0 mt-0.5" />
                <span>{lastChangedNote}</span>
              </motion.div>

              {/* HERO VISUAL: Animated Live 3-Segment SVG Donut + Breakdown */}
              {(() => {
                const r = 42;
                const c = 2 * Math.PI * r;
                const needPct = benchmark.targets.need;
                const wantPct = benchmark.targets.want;
                const savePct = benchmark.targets.savings;
                const needLen = (needPct / 100) * c;
                const wantLen = (wantPct / 100) * c;
                const saveLen = (savePct / 100) * c;
                return (
                  <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/12 p-4 flex items-center gap-4">
                    <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 drop-shadow-[0_0_12px_rgba(79,107,255,0.28)]">
                        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                        <motion.circle
                          cx="50"
                          cy="50"
                          r={r}
                          fill="none"
                          stroke="#00D67D"
                          strokeWidth="10"
                          strokeLinecap="butt"
                          animate={{ strokeDasharray: `${needLen} ${c}`, strokeDashoffset: 0 }}
                          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                        />
                        <motion.circle
                          cx="50"
                          cy="50"
                          r={r}
                          fill="none"
                          stroke="#FFD84D"
                          strokeWidth="10"
                          strokeLinecap="butt"
                          animate={{ strokeDasharray: `${wantLen} ${c}`, strokeDashoffset: -needLen }}
                          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                        />
                        <motion.circle
                          cx="50"
                          cy="50"
                          r={r}
                          fill="none"
                          stroke="#4F6BFF"
                          strokeWidth="10"
                          strokeLinecap="butt"
                          animate={{ strokeDasharray: `${saveLen} ${c}`, strokeDashoffset: -(needLen + wantLen) }}
                          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-white/55">
                          Monthly
                        </span>
                        <span className="font-display text-xs font-extrabold text-white tabular-nums leading-tight mt-0.5">
                          {numericIncome > 0
                            ? `${currencyObj.symbol}${formatNum(numericIncome)}`
                            : `${needPct}/${wantPct}/${savePct}`}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="text-[11px] font-bold text-white/80 flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5 text-[#FFD84D]" />
                        Fair Split Target
                      </div>
                      {[
                        { label: 'Needs', pct: needPct, dot: 'bg-[#00D67D]', text: 'text-[#00D67D]' },
                        { label: 'Wants', pct: wantPct, dot: 'bg-[#FFD84D]', text: 'text-[#FFD84D]' },
                        { label: 'Save', pct: savePct, dot: 'bg-[#4F6BFF]', text: 'text-[#93A8FF]' },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex items-center gap-1.5 text-white/85 font-medium">
                            <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                            {row.label}
                            <span className={`text-[10px] font-bold ${row.text}`}>{row.pct}%</span>
                          </span>
                          {numericIncome > 0 && (
                            <span className="font-display font-bold text-white tabular-nums">
                              {currencyObj.symbol}{formatNum((numericIncome * row.pct) / 100)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Visual Animated Score Weight Bars */}
              <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/12 p-3.5 space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                  How Your 0–100 Score Is Weighted
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  {[
                    { label: 'Spending Balance', val: benchmark.weights.balance, bar: 'bg-[#00D67D]', color: 'text-[#00D67D]' },
                    { label: 'Goal Consistency', val: benchmark.weights.goals, bar: 'bg-[#FFD84D]', color: 'text-[#FFD84D]' },
                    { label: 'Bills & Subs', val: benchmark.weights.bills, bar: 'bg-[#C4B5FD]', color: 'text-[#C4B5FD]' },
                    { label: 'Mindful Habits', val: benchmark.weights.habits, bar: 'bg-[#FF6B35]', color: 'text-[#FF8C61]' },
                  ].map((w) => (
                    <div key={w.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-white/80 font-medium truncate">{w.label}</span>
                        <strong className={`font-display font-bold tabular-nums ${w.color}`}>
                          <AnimatedNumber value={w.val} />
                        </strong>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <motion.div
                          animate={{ width: `${Math.min(100, (w.val / 40) * 100)}%` }}
                          transition={{ type: 'spring', stiffness: 240, damping: 24 }}
                          className={`h-full rounded-full ${w.bar}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Emergency Shield & Tailored Categories */}
              <div className="rounded-2xl bg-gradient-to-br from-[#00D67D]/12 to-[#4F6BFF]/10 border border-[#00D67D]/25 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-[#00D67D]/20 border border-[#00D67D]/40 flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4 text-[#00D67D]" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Emergency Runway</div>
                      <div className="text-[10.5px] text-white/65">
                        {currencyObj.symbol}{formatNum(netWorth.emergencyFund.monthlySurvivalCost)}/mo essentials
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-sm font-extrabold text-[#FFD84D] tabular-nums">
                      {currencyObj.symbol}{formatNum(netWorth.emergencyFund.targetAmount)}
                    </div>
                    <div className="text-[10px] font-semibold text-[#00D67D]">
                      {netWorth.emergencyFund.recommendedMonths} months buffer
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                  {[
                    ...benchmark.persona.categories.need.slice(0, 3),
                    ...benchmark.persona.categories.savings.slice(0, 2),
                  ].map((cat) => (
                    <span
                      key={cat}
                      className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white/90"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* FOOTER STATUS: SLEEK GRADIENT READY CARD */}
            <div className="relative z-10 rounded-2xl bg-gradient-to-r from-[#00D67D] to-[#34D399] text-[#0B0E17] p-3.5 flex items-center justify-between gap-3 shadow-[0_8px_24px_rgba(0,214,125,0.25)]">
              {freshMode ? (
                <>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B0E17]/70">
                      Fresh Account Ready
                    </div>
                    <div className="text-xs font-extrabold text-[#0B0E17]">
                      Starts cleanly at {currencyObj.symbol}0 — zero fake data
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 text-right shrink-0">
                    <div className="rounded-xl bg-[#0B0E17]/10 px-2.5 py-1">
                      <div className="text-[9px] font-bold text-[#0B0E17]/70">Habit</div>
                      <div className="font-display text-sm font-extrabold text-[#0B0E17]">0/100</div>
                    </div>
                    <div className="rounded-xl bg-[#0B0E17]/10 px-2.5 py-1">
                      <div className="text-[9px] font-bold text-[#0B0E17]/70">Net Worth</div>
                      <div className="font-display text-sm font-extrabold text-[#0B0E17]">0/100</div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B0E17]/70">
                      Sample {benchmark.persona.label} Demo
                    </div>
                    <div className="text-xs font-extrabold text-[#0B0E17]">
                      Live Demo Preview Ready
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 text-right shrink-0">
                    <div className="rounded-xl bg-[#0B0E17]/10 px-2.5 py-1">
                      <div className="text-[9px] font-bold text-[#0B0E17]/70">Habit</div>
                      <div className="font-display text-sm font-extrabold text-[#0B0E17]">
                        {financeScore.total}/100
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0B0E17]/10 px-2.5 py-1">
                      <div className="text-[9px] font-bold text-[#0B0E17]/70">Net Worth</div>
                      <div className="font-display text-sm font-extrabold text-[#0B0E17]">
                        {netWorth.score}/100
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
