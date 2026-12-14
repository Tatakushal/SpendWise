import { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Send, CheckCircle2, Wand2, Zap, HelpCircle, Mic, MicOff } from 'lucide-react';

const EXAMPLES = [
  { label: 'Swiggy ₹450 + Split Rohan', text: 'Paid 450 for Swiggy dinner and split 225 with Rohan' },
  { label: 'Pocket Money 8k', text: 'Recived 8k pockt mony' },
  { label: 'Goal: Laptop 50k', text: 'Add goal New Laptop 50k' },
  { label: 'Habit: Log Daily', text: 'Add habit Log expenses before bed' },
];

// Fast Levenshtein distance for typo-tolerant command parsing
function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

function fuzzyHas(words, keywords) {
  return words.some((w) =>
    keywords.some((kw) => {
      if (w === kw) return true;
      if (w.length < 3 || kw.length < 3) return false;
      if (w.includes(kw) || kw.includes(w)) return Math.abs(w.length - kw.length) <= 2;
      const maxDist = kw.length >= 6 ? 2 : 1;
      return Math.abs(w.length - kw.length) <= maxDist && editDistance(w, kw) <= maxDist;
    })
  );
}

// Supports "450", "8k", "1.5k", "1.2l", "1 lakh", "₹15,000"
function extractAmount(str) {
  const m = str.match(/(?:rs\.?|inr|₹|\$)?\s*([0-9,]+(?:\.[0-9]+)?)\s*(k|l|lac|lakh)?\b/i);
  if (!m) return null;
  let val = parseFloat(m[1].replace(/,/g, ''));
  if (!Number.isFinite(val) || val <= 0) return null;
  const suffix = (m[2] || '').toLowerCase();
  if (suffix === 'k') val *= 1000;
  else if (suffix === 'l' || suffix === 'lac' || suffix === 'lakh') val *= 100000;
  return Math.round(val * 100) / 100;
}

const INCOME_WORDS = ['received', 'got', 'salary', 'pocket', 'money', 'allowance', 'credited', 'gift', 'freelance', 'income', 'stipend', 'bonus', 'refund'];
const SAVE_WORDS = ['saved', 'save', 'sip', 'invest', 'invested', 'mutual', 'ppf', 'gold', 'nifty', 'deposit', 'fd'];
const WANT_WORDS = [
  'swiggy', 'zomato', 'pizza', 'coffee', 'cafe', 'starbucks', 'movie', 'cinema',
  'netflix', 'spotify', 'shopping', 'mall', 'amazon', 'myntra', 'party', 'dinner',
  'lunch', 'snack', 'burger', 'hangout', 'outing', 'trip', 'outside', 'club', 'pub',
  'drinks', 'bar', 'date', 'weekend', 'concert', 'clothes', 'shoes', 'sneakers',
  'gadget', 'gaming', 'biryani', 'momos', 'dessert', 'icecream', 'treat', 'fun',
];
const WANT_PHRASES = /\b(went\s+out|go(?:ing)?\s+out|hung\s+out|hang\s+out|eat\s+out|ate\s+out|dine\s+out|night\s+out)\b/i;
const GOAL_WORDS = ['goal', 'jar', 'target', 'wishlist'];
const HABIT_WORDS = ['habit', 'streak', 'routine'];
const LENT_WORDS = ['lent', 'lend', 'owes', 'owed'];
const BORROW_WORDS = ['borrowed', 'borrow', 'owe'];
const BILL_WORDS = ['bill', 'subscription', 'sub', 'netflix', 'spotify', 'wifi', 'broadband', 'recharge'];
const SPLIT_WORDS = ['split', 'share', 'shared', 'divide'];
const TRANSFER_WORDS = [
  'transfer', 'move', 'moved', 'withdraw', 'withdrew', 'atm', 'shift', 'shifted',
  'take', 'took', 'convert', 'converted', 'change', 'changed', 'pull', 'pulled',
  'put', 'deposit', 'deposited', 'cashout',
];
const CASH_WORDS = ['liquid', 'cash', 'wallet', 'hand'];

function parseNaturalCommand(input, assets = []) {
  const text = input.trim();
  if (!text) return null;
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9.\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  // 1. Habit creation (no amount required)
  if (fuzzyHas(words, HABIT_WORDS)) {
    const cleaned = text
      .replace(/^(?:please\s+)?(?:add|new|create|make|start|set)\s+(?:a\s+|an\s+|my\s+|new\s+)?/i, '')
      .replace(/^(?:daily\s+)?[a-z]*hab[a-z]*\s*(?:to|for|of|:|-)?\s*/i, '')
      .trim();
    if (cleaned.length >= 2) {
      return {
        kind: 'habit',
        title: cleaned.charAt(0).toUpperCase() + cleaned.slice(1),
      };
    }
  }

  const amount = extractAmount(text);
  if (!amount) return null;

  // 2. Goal creation
  if (fuzzyHas(words, GOAL_WORDS)) {
    const cleaned = text
      .replace(/(?:rs\.?|inr|₹|\$)?\s*[0-9,]+(?:\.[0-9]+)?\s*(k|l|lac|lakh)?/gi, '')
      .replace(/\b(please|add|create|make|set|start|new|a|an|my|the|goal|goall|jar|target|saving|savings|save|buy|buying|for|of|to)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      kind: 'goal',
      title: cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'New Savings Goal',
      amount,
    };
  }

  // 2.5 Account Transfer / Cash Withdrawal or Cash Deposit
  const hasTransferVerb =
    (fuzzyHas(words, TRANSFER_WORDS) && (fuzzyHas(words, CASH_WORDS) || /\b(to|into)\b/i.test(text))) ||
    /\b(to|into)\s+(liquid\s+)?(cash|wallet|bank|account|acc)\b/i.test(text);

  if (hasTransferVerb) {
    const bankAssets = assets.filter((a) => a.type === 'bank');
    const liquidAssets = assets.filter((a) => a.type === 'liquid');

    const toMatch = text.match(/(?:to|into)\s+([a-z0-9 ]{2,28})/i);
    const fromMatch = text.match(/(?:from|frm)\s+([a-z0-9 ]{2,28})/i);
    const toPhrase = (toMatch?.[1] || '').toLowerCase();
    const toWords = toPhrase.split(/\s+/).filter(Boolean);

    const wantsBankDest =
      fuzzyHas(toWords, ['bank', 'account', 'acc', 'savings', 'hdfc', 'sbi', 'icici', 'axis', 'kotak', 'canara', 'pnb']) &&
      !fuzzyHas(toWords, CASH_WORDS);
    const wantsCashDest = !wantsBankDest && (fuzzyHas(toWords, CASH_WORDS) || (!toMatch && fuzzyHas(words, CASH_WORDS)));

    const findByPhrase = (phrase) => {
      if (!phrase) return null;
      const pWords = phrase.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
      return assets.find((a) => {
        const aTokens = `${a.name} ${a.bankName || ''} ${a.type}`.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
        return fuzzyHas(pWords, aTokens);
      });
    };

    let fromAcc = null;
    let toAcc = null;

    if (wantsBankDest) {
      fromAcc = findByPhrase(fromMatch?.[1]) || liquidAssets[0] || assets.find((a) => a.type === 'liquid') || null;
      toAcc = findByPhrase(toMatch?.[1]) || bankAssets[0] || assets.find((a) => a.id !== fromAcc?.id) || null;
    } else {
      fromAcc =
        findByPhrase(fromMatch?.[1]) ||
        bankAssets[0] ||
        assets.find((a) => a.type !== 'liquid') ||
        assets[0] ||
        null;
      toAcc = findByPhrase(toMatch?.[1]) || (wantsCashDest ? liquidAssets[0] : null);
    }

    if (toAcc && fromAcc && toAcc.id === fromAcc.id) toAcc = null;

    if (fromAcc && (toAcc || wantsCashDest)) {
      return {
        kind: 'transfer',
        amount,
        fromId: fromAcc.id,
        fromLabel: fromAcc.name,
        toId: toAcc ? toAcc.id : '__NEW_LIQUID_CASH__',
        toLabel: toAcc ? toAcc.name : 'Liquid Cash Wallet',
        note: wantsBankDest
          ? `Cash deposit: ${fromAcc.name} → ${toAcc.name}`
          : wantsCashDest
          ? `Cash withdrawal: ${fromAcc.name} → ${toAcc ? toAcc.name : 'Liquid Cash Wallet'}`
          : `Transfer: ${fromAcc.name} → ${toAcc.name}`,
      };
    }
  }

  // 2.6 Add Bill / Subscription (e.g. "add bill wifi 799", "subscription netflix 499")
  if (fuzzyHas(words, ['bill', 'subscription']) && fuzzyHas(words, ['add', 'new', 'create', 'set', 'monthly', 'subscription'])) {
    const cleaned = text
      .replace(/(?:rs\.?|inr|₹|\$)?\s*[0-9,]+(?:\.[0-9]+)?\s*(k|l|lac|lakh)?/gi, '')
      .replace(/\b(please|add|new|create|set|a|an|my|monthly|bill|subscription|for|of)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      kind: 'bill',
      title: cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Monthly Bill',
      amount,
      isSubscription: fuzzyHas(words, ['subscription', 'netflix', 'spotify', 'prime', 'youtube']),
    };
  }

  // 2.7 Money Lent Out WITH Interest % (e.g. "lent 50k to rahul at 12%", "gave 20k loan to amit 2% monthly")
  const rateMatch = text.match(/([0-9]+(?:\.[0-9]+)?)\s*%/);
  if (rateMatch && fuzzyHas(words, [...LENT_WORDS, 'gave', 'give']) && !fuzzyHas(words, ['took', 'my'])) {
    const rate = parseFloat(rateMatch[1]);
    const isMonthly = fuzzyHas(words, ['monthly', 'month', 'pm']);
    const personMatch = text.match(/(?:to)\s+([A-Za-z][A-Za-z0-9 ]{1,20})/i);
    const borrower = personMatch
      ? personMatch[1].replace(/\s+(?:at|for|with|on|@).*$/i, '').trim()
      : 'Borrower';
    return {
      kind: 'lent_loan',
      borrower: borrower.charAt(0).toUpperCase() + borrower.slice(1),
      principal: amount,
      interestRate: rate,
      rateUnit: isMonthly ? 'monthly' : 'yearly',
    };
  }

  // 2.8 I Owe Someone (e.g. "i owe ananya 400", "borrowed 1k from vikram")
  if (
    (/\bi\s+owe\b/i.test(text) || fuzzyHas(words, ['borrowed'])) &&
    !rateMatch
  ) {
    const personMatch = text.match(/(?:owe|from)\s+([A-Za-z][A-Za-z0-9 ]{1,20})/i);
    const person = personMatch
      ? personMatch[1].replace(/\s*(?:rs\.?|inr|₹|\$)?\s*[0-9,]+.*$/i, '').trim()
      : 'Friend';
    return {
      kind: 'split_only',
      person: person ? person.charAt(0).toUpperCase() + person.slice(1) : 'Friend',
      amount,
      title: `Borrowed from ${person || 'Friend'}`,
      direction: 'i_owe',
    };
  }

  // 3. Money lent / person owes you (standalone split)
  if (fuzzyHas(words, LENT_WORDS) && !fuzzyHas(words, ['paid', 'spent', 'bought', 'swiggy', 'zomato', 'dinner', 'food'])) {
    const personMatch = text.match(/(?:to|by|from)\s+([A-Za-z][A-Za-z0-9 ]{1,20})/i)
      || text.match(/^([A-Za-z][A-Za-z0-9]{1,18})\s+owes/i);
    const person = personMatch ? personMatch[1].trim() : 'Friend';
    return {
      kind: 'split_only',
      person: person.charAt(0).toUpperCase() + person.slice(1),
      amount,
      title: `Lent to ${person}`,
      direction: 'owed_to_me',
    };
  }

  // 4. Standard Transaction (+ optional Split + Bank Account matching)
  let bucket = 'need';
  if (fuzzyHas(words, INCOME_WORDS)) bucket = 'income';
  else if (fuzzyHas(words, SAVE_WORDS)) bucket = 'savings';
  else if (WANT_PHRASES.test(text) || fuzzyHas(words, WANT_WORDS)) bucket = 'want';

  const category =
    bucket === 'income'
      ? fuzzyHas(words, ['pocket', 'allowance'])
        ? 'Pocket Money / Allowance'
        : fuzzyHas(words, ['salary'])
        ? 'Salary / Paycheck'
        : 'Income'
      : bucket === 'savings'
      ? 'Investments / SIP'
      : bucket === 'want'
      ? fuzzyHas(words, ['shopping', 'mall', 'clothes', 'shoes', 'sneakers', 'amazon', 'myntra', 'gadget'])
        ? 'Shopping & Lifestyle'
        : 'Dining & Hangouts'
      : 'Groceries & Essentials';

  // Fuzzy match saved Bank / Wallet name
  let matchedAccount = null;
  for (const acc of assets) {
    const accTokens = `${acc.name} ${acc.bankName || ''}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    if (fuzzyHas(words, accTokens)) {
      matchedAccount = acc;
      break;
    }
  }

  // Typo-tolerant split detection (e.g. "splt 225 wth Rohan", "split with Amit")
  let split = null;
  if (fuzzyHas(words, SPLIT_WORDS)) {
    const splitWithAmt = text.match(/[a-z]*(?:spli|spil|shar)[a-z]*\s+(?:₹|rs\.?)?\s*([0-9,]+(?:\.[0-9]+)?\s*[kl]?)\s+[a-z]{2,5}\s+([A-Za-z][A-Za-z0-9 ]{1,20})/i);
    const splitHalf = text.match(/[a-z]*(?:spli|spil|shar)[a-z]*\s+[a-z]{2,5}\s+([A-Za-z][A-Za-z0-9 ]{1,20})/i);
    if (splitWithAmt) {
      const spAmt = extractAmount(splitWithAmt[1]) || Math.round(amount / 2);
      split = {
        person: splitWithAmt[2].trim(),
        amount: spAmt,
        direction: 'owed_to_me',
      };
    } else if (splitHalf) {
      split = {
        person: splitHalf[1].trim(),
        amount: Math.round((amount / 2) * 100) / 100,
        direction: 'owed_to_me',
      };
    }
  }

  const forMatch = text.match(/(?:for|on|in)\s+([A-Za-z0-9 &._-]{2,32})/i);
  const cleanFallback = text
    .replace(/(?:rs\.?|inr|₹|\$)?\s*[0-9,]+(?:\.[0-9]+)?\s*(k|l|lac|lakh)?/gi, '')
    .replace(/\b(i|and|paid|spent|sepent|spnt|spend|received|recived|got|from|frm)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const title = forMatch
    ? forMatch[1].replace(/\s+(?:from|frm|and|split|splt|spilt|in|with|wth).*$/i, '').trim()
    : cleanFallback || (bucket === 'want' ? 'Outing / Hangout' : 'Expense');

  return {
    kind: 'transaction',
    title: title.charAt(0).toUpperCase() + title.slice(1),
    amount,
    bucket,
    category,
    accountId: matchedAccount?.id || null,
    accountLabel: matchedAccount?.name || null,
    split,
  };
}

export default function SmartCoachBar({
  assets = [],
  scoreData,
  netWorthData,
  currencySymbol = '₹',
  onExecuteParsed,
  compact = false,
}) {
  const [query, setQuery] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [bucketOverride, setBucketOverride] = useState(null);
  const [swapTransfer, setSwapTransfer] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const toggleVoice = () => {
    setVoiceError('');
    if (!speechSupported) {
      setVoiceError('Voice input is not supported in this browser.');
      return;
    }
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setListening(false);
      return;
    }
    try {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SR();
      rec.lang = 'en-IN';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onstart = () => setListening(true);
      rec.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((r) => r[0]?.transcript || '')
          .join(' ')
          .trim();
        if (transcript) {
          setQuery(transcript);
          setBucketOverride(null);
          setSwapTransfer(false);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setVoiceError('Could not hear clearly — check microphone permission and try again.');
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
    }
  };
  const parsedRaw = useMemo(() => parseNaturalCommand(query, assets), [query, assets]);
  const parsed = useMemo(() => {
    if (!parsedRaw) return null;
    if (parsedRaw.kind === 'transaction' && bucketOverride) {
      return { ...parsedRaw, bucket: bucketOverride };
    }
    if (parsedRaw.kind === 'transfer' && swapTransfer && parsedRaw.toId !== '__NEW_LIQUID_CASH__') {
      return {
        ...parsedRaw,
        fromId: parsedRaw.toId,
        fromLabel: parsedRaw.toLabel,
        toId: parsedRaw.fromId,
        toLabel: parsedRaw.fromLabel,
        note: `Transfer: ${parsedRaw.toLabel} → ${parsedRaw.fromLabel}`,
      };
    }
    return parsedRaw;
  }, [parsedRaw, bucketOverride, swapTransfer]);

  const coachTip = useMemo(() => {
    if (scoreData.total === 0) {
      return 'Supports typos & shorthands (e.g. "recived 8k pockt mony", "swigyy 450 splt 225 wth rohan", "add goal laptop 50k").';
    }
    if (scoreData.tips?.length > 0) {
      return `${scoreData.tips[0].text} (+${scoreData.tips[0].potentialGain} Habit pts)`;
    }
    return `You're cruising at ${scoreData.total}/100 Habit Score with ${netWorthData.runwayMonths} mo liquid runway!`;
  }, [scoreData, netWorthData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!parsed) return;
    onExecuteParsed(parsed);
    setQuery('');
    setBucketOverride(null);
    setSwapTransfer(false);
  };

  if (compact) {
    return (
      <div className="space-y-1.5">
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Zap className="w-3.5 h-3.5 text-[#4F6BFF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setBucketOverride(null);
                setSwapTransfer(false);
              }}
              placeholder={listening ? 'Listening...' : 'Type or speak: "swiggy 450", "got 5k"'}
              className="w-full rounded-xl border-[1.5px] border-[#111111] bg-white shadow-[2px_2px_0px_#111111] pl-8 pr-9 py-2 text-xs font-semibold text-[#111111] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
            />
            {speechSupported && (
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg border border-[#111111] flex items-center justify-center transition cursor-pointer ${
                  listening
                    ? 'bg-[#FF4D6D] text-white animate-pulse'
                    : 'bg-[#FFD84D] text-[#111111]'
                }`}
              >
                {listening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={!parsed}
            aria-label="Log smart entry"
            className="w-9 h-9 rounded-xl bg-[#00D67D] text-[#111111] border-[1.5px] border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {voiceError && (
          <div className="text-[10px] font-bold text-[#FF4D6D] px-1">{voiceError}</div>
        )}

        {parsed && (
          <div className="rounded-xl bg-[#D1FAE5] border-[1.5px] border-[#111111] px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#111111]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#00875A] shrink-0" />
            <span className="truncate">
              {parsed.kind === 'transaction'
                ? `${parsed.title} · ${currencySymbol}${parsed.amount.toLocaleString()} (${parsed.bucket.toUpperCase()})`
                : parsed.kind === 'transfer'
                ? `Transfer ${currencySymbol}${parsed.amount.toLocaleString()}: ${parsed.fromLabel} → ${parsed.toLabel}`
                : parsed.kind === 'goal'
                ? `Goal: ${parsed.title} (${currencySymbol}${parsed.amount.toLocaleString()})`
                : parsed.kind === 'habit'
                ? `Habit: ${parsed.title}`
                : `${parsed.title || parsed.person || 'Ready'} · ${currencySymbol}${(parsed.amount || parsed.principal || 0).toLocaleString()}`}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      className="rounded-3xl bg-white border-2 border-[#111111] shadow-[5px_5px_0px_#111111] overflow-hidden"
    >
      {/* Top Accent Strip */}
      <div className="px-5 py-3 bg-[#FFF9E6] border-b-2 border-[#111111] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
            <Wand2 className="w-3 h-3 text-[#FFD84D]" />
            Smart Quick Entry
          </span>
          <span className="text-xs font-bold text-[#444444] hidden sm:inline">
            Typo-tolerant · Expenses, Income, Splits, Goals & Habits
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {EXAMPLES.slice(0, 3).map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => setQuery(ex.text)}
              className="rounded-full bg-white hover:bg-[#FFD84D] border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold text-[#111111] transition cursor-pointer"
            >
              {ex.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full bg-[#111111] text-[#FFD84D] px-2.5 py-0.5 text-[10px] font-extrabold cursor-pointer"
          >
            <HelpCircle className="w-3 h-3" />
            {showGuide ? 'Hide Guide' : 'All Commands'}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b-2 border-[#111111] bg-[#FFFDF5]"
          >
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
              {[
                { tag: 'Expense', ex: 'went out and spent 3k' },
                { tag: 'Income', ex: 'received 8k pocket money in sbi' },
                { tag: 'Bank → Cash', ex: 'converted 3k into cash' },
                { tag: 'Cash → Bank', ex: 'converted cash 3k into account' },
                { tag: 'Split Bill', ex: 'swiggy 450 split 225 with rohan' },
                { tag: 'I Owe', ex: 'i owe ananya 400' },
                { tag: 'Lent w/ Interest', ex: 'lent 50k to rahul at 12%' },
                { tag: 'Goal / Habit / Bill', ex: 'add goal shoes 5k' },
              ].map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => {
                    setQuery(item.ex);
                    setShowGuide(false);
                  }}
                  className="text-left rounded-xl bg-white hover:bg-[#FFD84D] border border-[#111111] px-2.5 py-1.5 transition cursor-pointer"
                >
                  <div className="text-[9px] font-extrabold uppercase text-[#4F6BFF]">{item.tag}</div>
                  <div className="font-bold text-[#111111] truncate">“{item.ex}”</div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Command Input + Live Preview */}
      <div className="p-4 sm:p-5 space-y-3">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Zap className="w-4 h-4 text-[#4F6BFF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setBucketOverride(null);
                setSwapTransfer(false);
              }}
              placeholder={
                listening
                  ? 'Listening... say "spent 450 on Swiggy split 225 with Rohan"'
                  : 'Type or speak (typos OK!): "swigyy 450 splt 225 wth rohan", "recived 8k pockt mony"'
              }
              className="w-full rounded-2xl border-2 border-[#111111] bg-[#FFFDF5] focus:bg-white pl-10 pr-12 py-2.5 text-xs sm:text-sm font-semibold text-[#111111] placeholder:text-[#777777] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF] transition"
            />
            {speechSupported && (
              <button
                type="button"
                onClick={toggleVoice}
                title={listening ? 'Stop listening' : 'Voice Expense Logging'}
                aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl border-2 border-[#111111] flex items-center justify-center transition cursor-pointer ${
                  listening
                    ? 'bg-[#FF4D6D] text-white animate-pulse'
                    : 'bg-[#FFD84D] hover:bg-[#00D67D] text-[#111111]'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
          </div>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            type="submit"
            disabled={!parsed}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#00D67D] hover:bg-[#FFD84D] text-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-5 py-2.5 text-xs font-extrabold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Log Smart
          </motion.button>
        </form>

        {voiceError && (
          <div className="text-[11px] font-bold text-[#FF4D6D] px-1">{voiceError}</div>
        )}

        <AnimatePresence mode="wait">
          {parsed ? (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="rounded-2xl bg-[#D1FAE5] border-2 border-[#111111] px-3.5 py-2 flex flex-wrap items-center gap-2 text-xs font-bold text-[#111111]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#00875A] shrink-0" />
              {parsed.kind === 'habit' && (
                <span>
                  Ready to add Daily Habit: <strong>{parsed.title}</strong>
                </span>
              )}
              {parsed.kind === 'goal' && (
                <span>
                  Ready to create Savings Goal: <strong>{parsed.title}</strong> (Target {currencySymbol}
                  {parsed.amount.toLocaleString()})
                </span>
              )}
              {parsed.kind === 'split_only' && (
                <span>
                  Ready to record Split:{' '}
                  {parsed.direction === 'i_owe' ? (
                    <>
                      You owe <strong>{parsed.person}</strong>{' '}
                      <strong>{currencySymbol}{parsed.amount.toLocaleString()}</strong>
                    </>
                  ) : (
                    <>
                      <strong>{parsed.person}</strong> owes you{' '}
                      <strong>{currencySymbol}{parsed.amount.toLocaleString()}</strong>
                    </>
                  )}
                </span>
              )}
              {parsed.kind === 'bill' && (
                <span>
                  Ready to add {parsed.isSubscription ? 'Subscription' : 'Bill'}:{' '}
                  <strong>{parsed.title}</strong> ({currencySymbol}{parsed.amount.toLocaleString()}/mo)
                </span>
              )}
              {parsed.kind === 'lent_loan' && (
                <span>
                  Ready to track Money Lent: <strong>{parsed.borrower}</strong> ·{' '}
                  <strong>{currencySymbol}{parsed.principal.toLocaleString()}</strong> @{' '}
                  <strong>{parsed.interestRate}% {parsed.rateUnit === 'monthly' ? '/mo' : 'p.a.'}</strong>
                </span>
              )}
              {parsed.kind === 'transfer' && (
                <>
                  <span>
                    Ready to transfer <strong>{currencySymbol}{parsed.amount.toLocaleString()}</strong>:{' '}
                    <strong>{parsed.fromLabel}</strong> → <strong>{parsed.toLabel}</strong>
                  </span>
                  {parsed.toId !== '__NEW_LIQUID_CASH__' && (
                    <button
                      type="button"
                      onClick={() => setSwapTransfer((v) => !v)}
                      className="ml-auto rounded-lg bg-[#FFD84D] hover:bg-[#111111] hover:text-[#FFD84D] border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold transition cursor-pointer"
                    >
                      ⇄ Swap Direction
                    </button>
                  )}
                </>
              )}
              {parsed.kind === 'transaction' && (
                <>
                  <span>
                    Ready to log: <strong>{parsed.title}</strong> ({currencySymbol}
                    {parsed.amount.toLocaleString()} · <span className="uppercase">{parsed.bucket}</span>
                    {parsed.accountLabel ? ` · ${parsed.accountLabel}` : ''})
                  </span>
                  <div className="ml-auto flex items-center gap-1">
                    {['need', 'want', 'savings', 'income'].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBucketOverride(b)}
                        className={`rounded-lg border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold uppercase transition cursor-pointer ${
                          parsed.bucket === b
                            ? 'bg-[#111111] text-[#FFD84D]'
                            : 'bg-white text-[#111111] hover:bg-[#FFD84D]'
                        }`}
                      >
                        {b === 'savings' ? 'Save' : b}
                      </button>
                    ))}
                  </div>
                  {parsed.split && (
                    <span className="rounded-full bg-[#FFD84D] border border-[#111111] text-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold">
                      + Split: {parsed.split.person} owes you {currencySymbol}
                      {parsed.split.amount}
                    </span>
                  )}
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="tip"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-2xl bg-[#FFF9E6] border border-[#111111]/25 px-3.5 py-2 flex items-center gap-2 text-xs font-semibold text-[#333333]"
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD84D] border border-[#111111] px-2 py-0.5 text-[10px] font-extrabold text-[#111111] shrink-0">
                <Sparkles className="w-3 h-3" />
                Coach
              </span>
              <span className="truncate">{coachTip}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
