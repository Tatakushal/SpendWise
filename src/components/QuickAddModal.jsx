import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  Landmark,
  Banknote,
  Target,
  Plus,
  Sparkles,
  CheckCircle2,
  ArrowLeftRight,
} from 'lucide-react';
import { classifyLoan, LOAN_PURPOSES } from '../utils/loanClassifier';

const TABS = [
  { id: 'income', label: '+ Income', icon: Wallet, activeBg: 'bg-[#00D67D] text-[#111111]' },
  { id: 'expense', label: '+ Expense', icon: Wallet, activeBg: 'bg-[#FF6B35] text-white' },
  { id: 'transfer', label: 'Transfer', icon: ArrowLeftRight, activeBg: 'bg-[#111111] text-[#FFD84D]' },
  { id: 'asset', label: 'Bank / Asset', icon: Landmark, activeBg: 'bg-[#FFD84D] text-[#111111]' },
  { id: 'loan', label: 'Loan / EMI', icon: Banknote, activeBg: 'bg-[#C4B5FD] text-[#111111]' },
  { id: 'goal', label: 'Goal / Habit', icon: Target, activeBg: 'bg-[#4F6BFF] text-white' },
];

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

const PRESETS_KEY = 'spendwise_quick_presets_v1';
const CUSTOM_CATS_KEY = 'spendwise_custom_categories_v1';
const DEFAULT_PRESETS = [
  { id: 'p-chai', title: 'Chai / Coffee', amount: 30, bucket: 'want', category: 'Dining & Hangouts' },
  { id: 'p-metro', title: 'Metro / Auto', amount: 50, bucket: 'need', category: 'Transport' },
  { id: 'p-lunch', title: 'Lunch / Mess', amount: 150, bucket: 'need', category: 'Food & Groceries' },
  { id: 'p-groc', title: 'Groceries', amount: 300, bucket: 'need', category: 'Food & Groceries' },
];

function readJsonStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const INCOME_CATEGORIES = [
  'Salary / Paycheck',
  'Pocket Money / Allowance',
  'Family Gift',
  'Freelance / Client Invoice',
  'Scholarship / Stipend',
  'Side Income / Cashback',
  'Other Income',
];

export default function QuickAddModal({
  isOpen,
  initialTab = 'income',
  benchmark,
  assets = [],
  currencySymbol = '₹',
  onClose,
  onAddTransaction,
  onTransferAccounts,
  onAddAsset,
  onAddDebt,
  onAddGoal,
  onAddHabit,
}) {
  const [tab, setTab] = useState(initialTab || 'income');

  const liquidAccounts = useMemo(
    () => assets.filter((a) => a.type === 'bank' || a.type === 'liquid'),
    [assets]
  );

  // Expense bucket (need / want / savings)
  const [expenseBucket, setExpenseBucket] = useState('need');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('');
  const [txAccountId, setTxAccountId] = useState('');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [presets, setPresets] = useState(() => readJsonStore(PRESETS_KEY, DEFAULT_PRESETS));
  const [customCats, setCustomCats] = useState(() => readJsonStore(CUSTOM_CATS_KEY, []));
  const [addingCustomCat, setAddingCustomCat] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');

  // Transfer state
  const [fromAccId, setFromAccId] = useState(() => assets[0]?.id || '');
  const [toAccId, setToAccId] = useState(() => assets[1]?.id || '');
  const [transferAmt, setTransferAmt] = useState('');
  const [transferNote, setTransferNote] = useState('');

  // Asset state
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState('bank');
  const [assetBank, setAssetBank] = useState(POPULAR_BANKS[0]);
  const [assetCustomBank, setAssetCustomBank] = useState('');
  const [assetValue, setAssetValue] = useState('');

  // Loan state
  const [loanName, setLoanName] = useState('');
  const [loanCategory, setLoanCategory] = useState('education');
  const [loanTotal, setLoanTotal] = useState('');
  const [loanRate, setLoanRate] = useState('9');
  const [loanEmi, setLoanEmi] = useState('');

  // Goal / Habit state
  const [goalMode, setGoalMode] = useState('goal');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [habitName, setHabitName] = useState('');

  const effectiveBucket = tab === 'income' ? 'income' : expenseBucket;

  const txCategories = useMemo(() => {
    const base =
      effectiveBucket === 'income'
        ? INCOME_CATEGORIES
        : benchmark?.persona?.categories?.[effectiveBucket] || ['General'];
    return [...new Set([...base, ...customCats])];
  }, [effectiveBucket, benchmark, customCats]);

  const handleSavePreset = () => {
    if (!txTitle.trim() || !txAmount || Number(txAmount) <= 0) return;
    const item = {
      id: `p-${Date.now()}`,
      title: txTitle.trim().slice(0, 32),
      amount: Number(txAmount),
      bucket: effectiveBucket === 'income' ? 'need' : effectiveBucket,
      category: activeTxCategory,
    };
    const next = [item, ...presets.filter((p) => p.title.toLowerCase() !== item.title.toLowerCase())].slice(0, 8);
    setPresets(next);
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleAddCustomCategory = () => {
    const clean = newCatInput.trim().slice(0, 32);
    if (!clean) return;
    const next = [...new Set([...customCats, clean])];
    setCustomCats(next);
    setTxCategory(clean);
    setNewCatInput('');
    setAddingCustomCat(false);
    try {
      localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(next));
    } catch {}
  };

  const activeTxCategory = txCategories.includes(txCategory) ? txCategory : txCategories[0];

  const liveLoanVerdict = useMemo(
    () => classifyLoan({ purpose: loanCategory, interestRate: Number(loanRate) || 0 }),
    [loanCategory, loanRate]
  );

  if (!isOpen) return null;

  const handleTxSubmit = (e) => {
    e.preventDefault();
    if (!txTitle.trim() || !txAmount || Number(txAmount) <= 0) return;
    onAddTransaction({
      title: txTitle.trim(),
      amount: Number(txAmount),
      bucket: effectiveBucket,
      category: activeTxCategory,
      accountId: txAccountId || liquidAccounts[0]?.id || null,
      date: txDate,
    });
    setTxTitle('');
    setTxAmount('');
    onClose();
  };

  const handleTransferSubmit = (e) => {
    e.preventDefault();
    const fId = fromAccId || assets[0]?.id;
    const tId = toAccId || assets[1]?.id;
    if (!fId || !tId || fId === tId || !transferAmt || Number(transferAmt) <= 0) return;
    onTransferAccounts?.({
      fromId: fId,
      toId: tId,
      amount: Number(transferAmt),
      note: transferNote,
    });
    setTransferAmt('');
    setTransferNote('');
    onClose();
  };

  const handleAssetSubmit = (e) => {
    e.preventDefault();
    if (!assetValue || Number(assetValue) <= 0) return;
    const resolvedBank =
      assetType === 'bank'
        ? assetBank === 'Other Bank'
          ? assetCustomBank.trim() || 'Bank Account'
          : assetBank
        : '';
    const resolvedName =
      assetName.trim() ||
      (assetType === 'bank' ? `${resolvedBank} Savings` : 'My Asset');
    onAddAsset({
      name: resolvedName,
      type: assetType,
      bankName: resolvedBank,
      value: Number(assetValue),
    });
    setAssetName('');
    setAssetCustomBank('');
    setAssetValue('');
    onClose();
  };

  const handleLoanSubmit = (e) => {
    e.preventDefault();
    if (!loanName.trim() || !loanTotal || Number(loanTotal) <= 0) return;
    onAddDebt({
      name: loanName.trim(),
      purpose: loanCategory,
      total: Number(loanTotal),
      remaining: Number(loanTotal),
      interestRate: Number(loanRate) || 0,
      monthlyEmi: Number(loanEmi) || 0,
      paidThisMonth: false,
    });
    setLoanName('');
    setLoanTotal('');
    setLoanEmi('');
    onClose();
  };

  const handleGoalHabitSubmit = (e) => {
    e.preventDefault();
    if (goalMode === 'goal') {
      if (!goalName.trim() || !goalTarget || Number(goalTarget) <= 0) return;
      onAddGoal({ name: goalName.trim(), target: Number(goalTarget), saved: 0, color: 'emerald' });
      setGoalName('');
      setGoalTarget('');
    } else {
      if (!habitName.trim()) return;
      onAddHabit(habitName.trim());
      setHabitName('');
    }
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Add"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 14 }}
        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white text-[#111111] border-[1.5px] sm:border-2 border-[#111111] shadow-[4px_4px_0px_#111111] sm:shadow-[7px_7px_0px_#111111]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 sm:px-5 sm:py-3.5 border-b-[1.5px] sm:border-b-2 border-[#111111] bg-[#FFD84D]">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#111111] shrink-0" />
            <span className="font-display text-xs sm:text-sm font-extrabold text-[#111111] truncate">
              Quick Add — Live Update
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick add"
            className="w-7 h-7 rounded-lg bg-white hover:bg-[#111111] hover:text-white border-[1.5px] sm:border-2 border-[#111111] flex items-center justify-center transition shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 6 Compact Switchable Tabs */}
        <div className="p-2.5 sm:p-3 bg-[#FFF9E6] border-b-[1.5px] sm:border-b-2 border-[#111111] grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-1 rounded-lg sm:rounded-xl border-[1.5px] sm:border-2 border-[#111111] py-1.5 sm:py-2 px-1.5 text-[10.5px] sm:text-[11px] font-extrabold transition cursor-pointer ${
                  active
                    ? `${t.activeBg} shadow-[2px_2px_0px_#111111]`
                    : 'bg-white text-[#333333] hover:bg-[#FFF3B0]'
                }`}
              >
                <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Forms */}
        <div className="p-3.5 sm:p-5">
          <AnimatePresence mode="wait">
            {(tab === 'income' || tab === 'expense') && (
              <motion.form
                key={tab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={handleTxSubmit}
                className="space-y-3"
              >
                {tab === 'expense' && (
                  <div className="space-y-2">
                    {/* 1-Tap Favorite Presets */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {presets.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setTxTitle(p.title);
                            setTxAmount(String(p.amount));
                            setExpenseBucket(p.bucket || 'need');
                            if (p.category) setTxCategory(p.category);
                          }}
                          className="shrink-0 rounded-full bg-[#FFF9E6] hover:bg-[#FFD84D] border border-[#111111] px-2.5 py-1 text-[10px] font-extrabold text-[#111111] transition cursor-pointer"
                        >
                          {p.title} · {currencySymbol}{p.amount}
                        </button>
                      ))}
                    </div>

                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                        Expense Type *
                      </label>
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                      {[
                        { id: 'need', label: 'Need', full: 'Need (Essential)', active: 'bg-[#111111] text-white' },
                        { id: 'want', label: 'Want', full: 'Want (Lifestyle)', active: 'bg-[#FF6B35] text-white' },
                        { id: 'savings', label: 'Save', full: 'Save / Invest', active: 'bg-[#4F6BFF] text-white' },
                      ].map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setExpenseBucket(b.id)}
                          className={`rounded-lg sm:rounded-xl border-[1.5px] sm:border-2 border-[#111111] py-1.5 sm:py-2 px-1.5 sm:px-2 text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                            expenseBucket === b.id
                              ? `${b.active} shadow-[2px_2px_0px_#111111]`
                              : 'bg-[#FFF9E6] text-[#111111] hover:bg-[#FFD84D]'
                          }`}
                        >
                          <span className="sm:hidden">{b.label}</span>
                          <span className="hidden sm:inline">{b.full}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Description *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={tab === 'income' ? 'e.g. Pocket Money / Salary / Gift' : 'e.g. Mess Food / Metro / Coffee'}
                      value={txTitle}
                      onChange={(e) => setTxTitle(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Amount ({currencySymbol}) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      placeholder="0"
                      value={txAmount}
                      onChange={(e) => setTxAmount(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-extrabold focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">
                        {tab === 'income' ? 'Income Source' : 'Category'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setAddingCustomCat((v) => !v)}
                        className="text-[10px] font-extrabold text-[#4F6BFF] hover:underline cursor-pointer"
                      >
                        {addingCustomCat ? 'Cancel' : '+ Custom'}
                      </button>
                    </div>
                    {addingCustomCat ? (
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={newCatInput}
                          onChange={(e) => setNewCatInput(e.target.value)}
                          placeholder="e.g. Gym, Pet Care"
                          className="flex-1 min-w-0 rounded-xl border-2 border-[#111111] bg-white px-2.5 py-1.5 text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomCategory}
                          className="rounded-xl bg-[#00D67D] border-2 border-[#111111] px-2.5 py-1.5 text-[11px] font-extrabold text-[#111111] cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    ) : (
                      <select
                        value={activeTxCategory}
                        onChange={(e) => setTxCategory(e.target.value)}
                        className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold"
                      >
                        {txCategories.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={txDate}
                      onChange={(e) => setTxDate(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold"
                    />
                  </div>
                </div>

                {liquidAccounts.length > 0 && (
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      {tab === 'income' ? 'Credit Into Bank / Wallet' : 'Deduct From Bank / Wallet'}
                    </label>
                    <select
                      value={txAccountId || liquidAccounts[0]?.id || ''}
                      onChange={(e) => setTxAccountId(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-extrabold"
                    >
                      {liquidAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.bankName ? `${acc.bankName} — ` : ''}{acc.name} ({currencySymbol}{Number(acc.value).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className={`flex-1 flex items-center justify-center gap-2 rounded-xl border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2.5 text-sm font-extrabold transition cursor-pointer ${
                      tab === 'income'
                        ? 'bg-[#00D67D] hover:bg-[#FFD84D] text-[#111111]'
                        : 'bg-[#FF6B35] hover:bg-[#111111] text-white'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    {tab === 'income'
                      ? 'Add Income'
                      : `Log ${expenseBucket === 'need' ? 'Need' : expenseBucket === 'want' ? 'Want' : 'Savings'}`}
                  </button>
                  {tab === 'expense' && txTitle.trim() && Number(txAmount) > 0 && (
                    <button
                      type="button"
                      onClick={handleSavePreset}
                      title="Save as 1-tap preset"
                      className="rounded-xl border-2 border-[#111111] bg-[#FFD84D] hover:bg-[#00D67D] shadow-[3px_3px_0px_#111111] px-3 py-2.5 text-xs font-extrabold text-[#111111] shrink-0 cursor-pointer"
                    >
                      Save Preset
                    </button>
                  )}
                </div>
              </motion.form>
            )}

            {tab === 'transfer' && (
              <motion.form
                key="transfer"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={handleTransferSubmit}
                className="space-y-3.5"
              >
                {assets.length < 2 ? (
                  <div className="rounded-2xl glass-subpanel p-5 text-center space-y-2">
                    <div className="text-xs font-extrabold text-[#111111]">
                      Add at least 2 Bank Accounts / Wallets to transfer between them
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('asset')}
                      className="rounded-xl bg-[#FFD84D] border-2 border-[#111111] px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                    >
                      + Add Bank / Wallet First
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                          From Account *
                        </label>
                        <select
                          value={fromAccId || assets[0]?.id}
                          onChange={(e) => setFromAccId(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-extrabold"
                        >
                          {assets.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({currencySymbol}{Number(a.value).toLocaleString()})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                          To Account *
                        </label>
                        <select
                          value={toAccId || assets[1]?.id}
                          onChange={(e) => setToAccId(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-extrabold"
                        >
                          {assets.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({currencySymbol}{Number(a.value).toLocaleString()})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                          Transfer Amount ({currencySymbol}) *
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          step="any"
                          placeholder="5000"
                          value={transferAmt}
                          onChange={(e) => setTransferAmt(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-extrabold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                          Note (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. ATM withdrawal / SIP funding"
                          value={transferNote}
                          onChange={(e) => setTransferNote(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] border-2 border-[#111111] shadow-[3px_3px_0px_#FFD84D] py-2.5 text-sm font-extrabold text-white transition cursor-pointer"
                    >
                      <ArrowLeftRight className="w-4 h-4 text-[#FFD84D]" />
                      Transfer Funds Now
                    </button>
                  </>
                )}
              </motion.form>
            )}

            {tab === 'asset' && (
              <motion.form
                key="asset"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={handleAssetSubmit}
                className="space-y-3.5"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Asset Type
                    </label>
                    <select
                      value={assetType}
                      onChange={(e) => setAssetType(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-extrabold"
                    >
                      <option value="bank">Bank Account</option>
                      <option value="liquid">Liquid Cash / Wallet</option>
                      <option value="investment">Investments (SIP / FD)</option>
                      <option value="property">Property / Gold</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Balance ({currencySymbol}) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      placeholder="15000"
                      value={assetValue}
                      onChange={(e) => setAssetValue(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-extrabold focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                    />
                  </div>
                </div>

                {assetType === 'bank' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                        Which Bank? *
                      </label>
                      <select
                        value={assetBank}
                        onChange={(e) => setAssetBank(e.target.value)}
                        className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-extrabold"
                      >
                        {POPULAR_BANKS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    {assetBank === 'Other Bank' ? (
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                          Custom Bank Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Karnataka Bank"
                          value={assetCustomBank}
                          onChange={(e) => setAssetCustomBank(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-xs font-bold"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                          Account Label (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Salary A/c ••4829"
                          value={assetName}
                          onChange={(e) => setAssetName(e.target.value)}
                          className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                    )}
                  </div>
                )}

                {assetType !== 'bank' && (
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Asset Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Cash Wallet / UPI / Nifty SIP / Gold"
                      value={assetName}
                      onChange={(e) => setAssetName(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#FFD84D] hover:bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2.5 text-sm font-extrabold text-[#111111] transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Save Bank / Asset
                </button>
              </motion.form>
            )}

            {tab === 'loan' && (
              <motion.form
                key="loan"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={handleLoanSubmit}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Loan Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Education Loan / Personal Loan"
                      value={loanName}
                      onChange={(e) => setLoanName(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Loan Type
                    </label>
                    <select
                      value={loanCategory}
                      onChange={(e) => setLoanCategory(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold"
                    >
                      {LOAN_PURPOSES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Balance ({currencySymbol}) *
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      required
                      min="1"
                      placeholder="50000"
                      value={loanTotal}
                      onChange={(e) => setLoanTotal(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-2.5 py-2 text-xs font-extrabold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      APR (%)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={loanRate}
                      onChange={(e) => setLoanRate(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-2.5 py-2 text-xs font-extrabold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Monthly EMI
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      placeholder="2500"
                      value={loanEmi}
                      onChange={(e) => setLoanEmi(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-2.5 py-2 text-xs font-extrabold"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-[#FFF9E6] border-2 border-[#111111] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#333333] truncate">{liveLoanVerdict.remark}</span>
                  <span className={`shrink-0 rounded-full border-2 px-2.5 py-0.5 text-[10px] font-extrabold ${liveLoanVerdict.badgeClass}`}>
                    {liveLoanVerdict.label}
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#C4B5FD] hover:bg-[#4F6BFF] hover:text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2.5 text-sm font-extrabold text-[#111111] transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Loan / EMI
                </button>
              </motion.form>
            )}

            {tab === 'goal' && (
              <motion.form
                key="goal"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={handleGoalHabitSubmit}
                className="space-y-3.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'goal', label: 'New Savings Jar' },
                    { id: 'habit', label: 'New Daily Habit' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setGoalMode(m.id)}
                      className={`rounded-xl border-2 border-[#111111] py-2 text-xs font-extrabold transition cursor-pointer ${
                        goalMode === m.id
                          ? 'bg-[#FFD84D] text-[#111111] shadow-[2px_2px_0px_#111111]'
                          : 'bg-[#FFF9E6] text-[#444444]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {goalMode === 'goal' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                        Goal Name *
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        placeholder="e.g. New Laptop / Trip"
                        value={goalName}
                        onChange={(e) => setGoalName(e.target.value)}
                        className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                        Target ({currencySymbol}) *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        placeholder="25000"
                        value={goalTarget}
                        onChange={(e) => setGoalTarget(e.target.value)}
                        className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-extrabold"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#555555] mb-1">
                      Daily Habit *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Log expenses before bed / Cook instead of ordering"
                      value={habitName}
                      onChange={(e) => setHabitName(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#FF6B35] hover:bg-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2.5 text-sm font-extrabold text-white transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {goalMode === 'goal' ? 'Create Savings Jar' : 'Add Daily Habit'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
