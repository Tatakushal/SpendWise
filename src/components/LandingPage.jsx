import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured as firebaseReady } from '../lib/firebase';
import {
  Sparkles,
  ArrowRight,
  Scale,
  Landmark,
  ShieldCheck,
  CheckCircle2,
  Cloud,
  PlayCircle,
  GraduationCap,
  Briefcase,
  Laptop,
  Users,
  GitCompareArrows,
  PauseCircle,
  HeartHandshake,
  Star,
  ChevronDown,
  Quote,
  HelpCircle,
  Mail,
  Copy,
  Check,
  Send,
  MessageSquare,
  RotateCw,
  Wifi,
  TrendingUp,
  Layers,
  Sun,
  Moon,
  Smartphone,
} from 'lucide-react';
import { PERSONAS, computeFairBenchmark } from '../data/personas';
import { createDemoState } from '../data/demoData';
import { calculateFinanceScore } from '../utils/financeScore';
import { sanitizeText, checkRateLimit } from '../utils/security';
import {
  ScrollProgressBar,
  ScrollReveal,
  ScrollDepthSection,
  VelocityMarquee,
  ScrollChapterDock,
} from './ScrollReveal';
import { calculateNetWorthScore } from '../utils/netWorthScore';
import { classifyLoan } from '../utils/loanClassifier';
import AmbientBackground from './AmbientBackground';
import SpotlightCard from './SpotlightCard';
import AnimatedNumber from './AnimatedNumber';
import MobileLandingPage from './MobileLandingPage';

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'your.email@example.com';
const REVIEWS_STORAGE_KEY = 'spendwise_real_reviews_v1';

const MARQUEE_ITEMS = [
  'Student Hosteller & Day Scholar',
  'Unstable Freelance Income',
  'Rent & Mortgage Aware',
  'Married & Dependents Math',
  'Personal & Education Loans',
  'Good Loan vs. Bad Loan Remarks',
  'Exact Emergency Fund Blueprint',
  '3D Interactive Wallet Cards',
  'Life Stage Transitions',
  'Zero Bank Logins Required',
];

const HERO_PERSONAS = [
  {
    id: 'student',
    label: 'Student',
    icon: GraduationCap,
    highlight: 'Hosteller / Day Scholar · Food-first',
    cardBg: 'bg-[#00D67D] text-[#111111]',
    backPeek: 'bg-[#00D67D]',
    darkText: true,
  },
  {
    id: 'freelancer',
    label: 'Freelancer',
    icon: Laptop,
    highlight: 'Unstable income · Rent · Runway',
    cardBg: 'bg-[#4F6BFF] text-white',
    backPeek: 'bg-[#4F6BFF]',
    darkText: false,
  },
  {
    id: 'salaried',
    label: 'Salaried',
    icon: Briefcase,
    highlight: 'Steady paycheck · 50/30/20',
    cardBg: 'bg-[#FFD84D] text-[#111111]',
    backPeek: 'bg-[#FFD84D]',
    darkText: true,
  },
  {
    id: 'family',
    label: 'Family',
    icon: Users,
    highlight: 'Dependents · School & Home EMI',
    cardBg: 'bg-[#FF6B35] text-white',
    backPeek: 'bg-[#FF6B35]',
    darkText: false,
  },
  {
    id: 'jobless',
    label: 'Between Jobs',
    icon: PauseCircle,
    highlight: 'Guilt-free Survival Budget',
    cardBg: 'bg-[#C4B5FD] text-[#111111]',
    backPeek: 'bg-[#C4B5FD]',
    darkText: true,
  },
  {
    id: 'retired',
    label: 'Retired',
    icon: HeartHandshake,
    highlight: 'Healthcare & calm preservation',
    cardBg: 'bg-[#111111] text-white',
    backPeek: 'bg-[#111111]',
    darkText: false,
  },
];

const SAMPLE_LOAN_TESTS = [
  { id: 'edu', name: 'Education Loan', purpose: 'education', interestRate: 8.5 },
  { id: 'work', name: 'Work Laptop EMI', purpose: 'business', interestRate: 9.5 },
  { id: 'car', name: 'Car Commute Loan', purpose: 'vehicle', interestRate: 11.0 },
  { id: 'cc', name: 'Credit Card Balance', purpose: 'credit_card', interestRate: 24.0 },
];

const WORKSPACE_TOUR = [
  {
    id: 'cards',
    label: '3D Wallet Cards',
    title: 'Flip metallic cards to inspect balances, pillars & net worth',
    desc: 'Every key metric lives on an interactive 3D card with a one-click privacy mask—flip it 180° for itemized bank accounts, survival runway, and loan splits.',
    metrics: [
      { k: 'Liquid Bank Card', v: 'Matte Pine · Accounts & Runway' },
      { k: 'Habit Score Card', v: 'Warm Espresso · 4 Live Pillars' },
      { k: 'Net Worth Shield', v: 'Terracotta · Assets vs. Loans' },
    ],
  },
  {
    id: 'loans',
    label: 'Loans & EMIs',
    title: 'Add Personal, Education, or Home loans and log every payment',
    desc: 'Pick amount, APR %, and tenure to auto-calculate exact EMIs, get instant Good vs. Bad Loan remarks, and track every EMI or extra prepayment you make.',
    metrics: [
      { k: 'EMI Calculator', v: 'Exact reducing-balance formula' },
      { k: 'Loan Remarks', v: 'Good / Watch / Bad verdicts' },
      { k: 'Payment Log', v: 'Full history + instant balance drop' },
    ],
  },
  {
    id: 'transitions',
    label: 'Life Transitions',
    title: 'Graduate, go freelance, take a break, or retire without losing data',
    desc: 'Preview a Before → After shift of your fair Needs/Wants/Savings split and Emergency Fund target, then morph your entire dashboard in one click.',
    metrics: [
      { k: 'Student → Working', v: 'Avoids lifestyle inflation' },
      { k: 'Working → Freelance', v: 'Adds 6-mo Runway & Tax Jar' },
      { k: 'Working → Between Jobs', v: 'Guilt-free Survival Budget' },
    ],
  },
];

const FAQS = [
  {
    q: 'How can a Finance Score be fair without looking at how much I earn?',
    a: 'Your Habit Finance Score (0–100) is calculated strictly from proportions and consistency—how closely your Needs/Wants/Savings match your personal fair target, whether you fund goals regularly, pay bills/EMIs on time, and keep daily habits. Earning 5× more never buys a higher score.',
  },
  {
    q: 'I am a student and most of my budget goes to food. Will my score suffer?',
    a: 'Not at all. Student mode morphs your dashboard to Hosteller or Day Scholar, skips irrelevant questions like marital status and dependents, and gives generous room for mess/canteen food and study essentials so eating well never hurts your score.',
  },
  {
    q: 'How does SpendWise handle unstable freelance income, rent, and dependents?',
    a: 'When you enable Unstable Income, Rent/Mortgage, or Dependents, SpendWise automatically widens your fair Needs allowance, increases your Emergency Fund runway target, and prioritizes buffer consistency over rigid monthly savings.',
  },
  {
    q: 'How are Good Loans and Bad Loans determined?',
    a: 'We look at both purpose and interest rate (APR). Productive loans that build earning power or equity (Education, Home, Work/Business Equipment at reasonable rates) are marked as Good Loans and weighted gently in your Net Worth Score. High-APR credit card or consumptive personal loans are flagged as Bad Loans with priority payoff remarks.',
  },
  {
    q: 'How is my exact Emergency Fund target calculated?',
    a: 'We calculate your true Monthly Survival Cost (Essential Needs + Mandatory Loan EMIs) and multiply it by your risk-adjusted months target—combining your profession base, income stability, housing obligation, dependents (+0.75 mo each), and active EMIs (+0.5 mo).',
  },
  {
    q: 'What happens to my data when I switch life stages (e.g., Student → Working)?',
    a: 'Use the Life Transition Planner to morph from Student → Working, Working → Freelancer, Working → Between Jobs, or Working → Retired. All your existing transactions, assets, goals, and loans stay intact while your formula, categories, and emergency fund targets smoothly adapt.',
  },
  {
    q: 'Do I have to link my bank account or sign up to try it?',
    a: 'No bank linking is ever required. You can use the entire app immediately in Guest Mode, or create a free account to start with a 100% fresh empty workspace synced via Firebase.',
  },
];

export default function LandingPage({
  onStartDemo,
  onOpenDashboard,
  onOpenAuth,
  user,
  darkInk = false,
  onToggleTheme,
}) {
  // Interactive Hero state
  const [previewId, setPreviewId] = useState('student');
  const [heroCardFlipped, setHeroCardFlipped] = useState(false);
  const [heroIncome, setHeroIncome] = useState(35000);

  // Workspace Tour & Interactive Lab state
  const [tourTab, setTourTab] = useState('cards');
  const [selectedLoanId, setSelectedLoanId] = useState('edu');
  const [efToggles, setEfToggles] = useState({
    unstable: true,
    rent: true,
    dependents: 1,
    loans: false,
  });

  // FAQ, Contact & Real Reviews state
  const [openFaq, setOpenFaq] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactTopic, setContactTopic] = useState('Feedback & Feature Idea');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const [reviews, setReviews] = useState(() => {
    try {
      const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewStage, setReviewStage] = useState('Student');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [demoSmartInput, setDemoSmartInput] = useState('went out and sepent 3k');

  const demoSmartParsed = useMemo(() => {
    const raw = (demoSmartInput || '').trim();
    if (!raw) return null;
    const lower = raw.toLowerCase();
    const amtMatch = lower.match(/(\d+(?:\.\d+)?)\s*(k|l|lakh)?/);
    let amount = amtMatch ? parseFloat(amtMatch[1]) : 0;
    if (amtMatch?.[2] === 'k') amount *= 1000;
    if (amtMatch?.[2] === 'l' || amtMatch?.[2] === 'lakh') amount *= 100000;
    amount = Math.round(amount);

    if (/cash|atm|withdr|convert|deposit/.test(lower)) {
      const toBank = /into\s+(bank|acc|account|sbi|hdfc)|to\s+(bank|acc|account)/.test(lower);
      return {
        tag: 'TRANSFER',
        color: 'bg-[#E9D5FF]',
        summary: toBank
          ? `Cash Wallet → Bank Account · ₹${amount.toLocaleString('en-IN')}`
          : `Bank Account → Liquid Cash · ₹${amount.toLocaleString('en-IN')}`,
      };
    }
    if (/lent|lend|loaned|gave\s+loan/.test(lower)) {
      const rateMatch = lower.match(/(\d+(?:\.\d+)?)\s*%/);
      return {
        tag: 'MONEY LENT',
        color: 'bg-[#FFF3B0]',
        summary: `Receivable Loan · ₹${amount.toLocaleString('en-IN')}${rateMatch ? ` @ ${rateMatch[1]}% interest` : ''}`,
      };
    }
    if (/splt|split|owes|owe/.test(lower)) {
      return {
        tag: 'EXPENSE + SPLIT',
        color: 'bg-[#DBEAFE]',
        summary: `Logged ₹${amount.toLocaleString('en-IN')} + Friend Split created`,
      };
    }
    if (/sal|pocket|got|received|freelance|bonus|income/.test(lower)) {
      return {
        tag: 'INCOME',
        color: 'bg-[#00D67D]',
        summary: `+₹${amount.toLocaleString('en-IN')} credited to Main Bank`,
      };
    }
    const isNeed = /rent|bill|grocery|grocer|med|book|hostel|bus|metro|electricity|wifi|milk/.test(lower);
    return {
      tag: isNeed ? 'NEED' : 'WANT',
      color: isNeed ? 'bg-[#D1FAE5]' : 'bg-[#FFE5D9]',
      summary: `${isNeed ? 'Essential Need' : 'Lifestyle Want'} · ₹${amount.toLocaleString('en-IN')} deducted from Bank`,
    };
  }, [demoSmartInput]);

  useEffect(() => {
    if (!firebaseReady || !db) return;
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(12));
    const unsub = onSnapshot(
      q,
      (snap) => setReviews(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {}
    );
    return () => unsub();
  }, []);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    const cleanName = sanitizeText(reviewName, 60);
    const cleanQuote = sanitizeText(reviewText, 400);
    if (!cleanName || !cleanQuote) return;
    const rl = checkRateLimit('submit_review', 3, 300000);
    if (!rl.allowed) return;
    setSubmittingReview(true);

    const newReview = {
      name: cleanName,
      stage: sanitizeText(reviewStage, 40),
      rating: Math.max(1, Math.min(5, Number(reviewRating) || 5)),
      quote: cleanQuote,
      date: new Date().toISOString().slice(0, 10),
    };

    try {
      if (firebaseReady && db && user?.uid) {
        await addDoc(collection(db, 'reviews'), {
          ...newReview,
          uid: user.uid,
          createdAt: serverTimestamp(),
        });
      } else {
        const localItem = { id: `rev-${Date.now()}`, ...newReview };
        setReviews((prev) => {
          const updated = [localItem, ...prev];
          try {
            localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }
      setReviewName('');
      setReviewText('');
      setReviewRating(5);
      setShowReviewForm(false);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {}
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const rl = checkRateLimit('contact_submit', 3, 300000);
    if (!rl.allowed) return;
    const cleanName = sanitizeText(contactName, 60) || 'Visitor';
    const cleanTopic = sanitizeText(contactTopic, 80);
    const cleanMsg = sanitizeText(contactMessage, 1000);
    const subject = encodeURIComponent(`[SpendWise] ${cleanTopic} — from ${cleanName}`);
    const body = encodeURIComponent(
      `Hi SpendWise team,\n\n${cleanMsg}\n\n— ${cleanName}`
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    setContactSent(true);
    setTimeout(() => setContactSent(false), 4000);
  };

  const previewData = useMemo(() => {
    const demo = createDemoState(previewId);
    const benchmark = computeFairBenchmark(demo.settings.lifeProfile);
    const score = calculateFinanceScore(demo);
    const nw = calculateNetWorthScore(demo);
    return { demo, benchmark, score, nw };
  }, [previewId]);

  const activePersona = PERSONAS[previewId];
  const selectedLoan = SAMPLE_LOAN_TESTS.find((l) => l.id === selectedLoanId) || SAMPLE_LOAN_TESTS[0];
  const loanVerdict = classifyLoan(selectedLoan);
  const activeTour = WORKSPACE_TOUR.find((t) => t.id === tourTab) || WORKSPACE_TOUR[0];

  const efMiniMonths = useMemo(() => {
    let m = 3.0;
    if (efToggles.unstable) m += 2.5;
    if (efToggles.rent) m += 1.0;
    if (efToggles.dependents > 0) m += Math.min(3.0, efToggles.dependents * 0.75);
    if (efToggles.loans) m += 0.5;
    return Math.round(m * 2) / 2;
  }, [efToggles]);

  return (
    <>
      <MobileLandingPage
        onStartDemo={onStartDemo}
        onOpenDashboard={onOpenDashboard}
        onOpenAuth={onOpenAuth}
        user={user}
        darkInk={darkInk}
        onToggleTheme={onToggleTheme}
      />

      <div className="hidden md:flex relative min-h-screen w-full max-w-[100vw] overflow-x-clip text-[#111111] flex-col">
      <ScrollProgressBar />
      <AmbientBackground variant="landing" />

      {/* Top Neo-Brutalist Navbar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-md safe-top-bar">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#/"
              className="flex items-center gap-2"
              aria-label="SpendWise Home"
            >
              <img
                src="./icon.svg"
                alt="SpendWise rupee logo"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111]"
              />
              <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#111111]">
                SpendWise
              </span>
            </a>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-bold text-[#333333]">
            <a href="#proof" className="hover:text-[#4F6BFF] transition">Why It’s Fair</a>
            <a href="#workspace" className="hover:text-[#4F6BFF] transition">Workspace</a>
            <a href="#why-fair" className="hover:text-[#4F6BFF] transition">Interactive Lab</a>
            <a href="#personas" className="hover:text-[#4F6BFF] transition">Life Stages</a>
            <a href="#stories" className="hover:text-[#4F6BFF] transition">Reviews</a>
            <a href="#faq" className="hover:text-[#4F6BFF] transition">FAQ</a>
            <a href="#contact" className="hover:text-[#4F6BFF] transition">Contact</a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                title={darkInk ? 'Switch to Fintech Pop Light' : 'Switch to Midnight Ink Dark'}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border-2 border-[#111111] bg-[#FFD84D] hover:bg-[#00D67D] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] flex items-center justify-center text-[#111111] transition cursor-pointer shrink-0"
              >
                {darkInk ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            {user ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onOpenDashboard}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] whitespace-nowrap transition cursor-pointer"
              >
                Dashboard
                <ArrowRight className="w-3.5 h-3.5 text-[#111111]" />
              </motion.button>
            ) : (
              <>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FFD84D] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] whitespace-nowrap transition cursor-pointer"
                >
                  Sign In
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-1 sm:gap-1.5 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] whitespace-nowrap transition cursor-pointer"
                >
                  Sign Up
                  <ArrowRight className="w-3.5 h-3.5 text-[#111111]" />
                </motion.button>
              </>
            )}
          </div>
        </div>
        {/* Mobile Quick-Jump Strip */}
        <div className="md:hidden border-t border-[#111111]/15 bg-[#FFF9E6]/90 px-3 py-1.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 w-max">
            {[
              { href: '#proof', label: 'Why Fair' },
              { href: '#workspace', label: 'Workspace' },
              { href: '#why-fair', label: 'Interactive Lab' },
              { href: '#personas', label: '7 Life Modes' },
              { href: '#devices', label: 'Mobile App' },
              { href: '#stories', label: 'Reviews' },
              { href: '#faq', label: 'FAQ' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full border border-[#111111] bg-white hover:bg-[#FFD84D] px-2.5 py-1 text-[11px] font-extrabold text-[#111111] whitespace-nowrap transition"
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </header>

      {/* HERO SECTION: Editorial Left + Layered 3D Fanned Card Stage Right */}
      <section className="relative z-10 border-b-2 border-[#111111] overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-5 sm:space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-1.5 text-[11px] sm:text-xs font-extrabold text-[#111111]">
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>Scored on how you spend — never how much you make</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[60px] font-extrabold tracking-[-0.03em] text-[#111111] leading-[1.08] sm:leading-[1.03]">
              Money clarity that{' '}
              <span className="inline-block bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl px-2.5 sm:px-3 py-0.5 mt-1">
                morphs around your life.
              </span>
            </h1>

            <p className="text-sm sm:text-lg text-[#333333] leading-relaxed max-w-xl font-medium">
              A hosteller on a pocket-money budget shouldn’t be graded like a salaried homeowner. SpendWise adapts your{' '}
              <strong className="text-[#111111]">Habit Score</strong>,{' '}
              <strong className="text-[#111111]">Net Worth & Emergency Fund</strong>,{' '}
              <strong className="text-[#111111]">Loans & Money Lent</strong>, and{' '}
              <strong className="text-[#111111]">FDs / SIPs</strong> to your exact stage of life.
            </p>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 pt-1">
              <motion.button
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onStartDemo()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#111111] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] px-5 sm:px-6 py-3 sm:py-3.5 text-sm font-extrabold text-white transition cursor-pointer"
              >
                <PlayCircle className="w-4 h-4 text-[#FFD84D]" />
                Start Interactive Demo
              </motion.button>
              <motion.button
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOpenDashboard}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#111111] bg-white hover:bg-[#00D67D] shadow-[4px_4px_0px_#111111] px-5 py-3 sm:py-3.5 text-sm font-extrabold text-[#111111] transition cursor-pointer"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.a
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                href="https://github.com/Tatakushal/SpendWise/releases/latest/download/SpendWise.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#111111] bg-[#FFD84D] hover:bg-[#00D67D] shadow-[4px_4px_0px_#111111] px-5 py-3 sm:py-3.5 text-sm font-extrabold text-[#111111] transition cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-[#111111]" />
                Get Android APK
              </motion.a>
            </div>

            {/* 4-Pill Capability Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {[
                { label: '₹0 Fresh Start', bg: 'bg-[#D1FAE5]' },
                { label: '7 Life Modes', bg: 'bg-[#FFF3B0]' },
                { label: 'Smart Entry + UPI', bg: 'bg-[#DBEAFE]' },
                { label: 'Zero Bank Logins', bg: 'bg-[#FFE5D9]' },
              ].map((pill) => (
                <div
                  key={pill.label}
                  className={`rounded-xl ${pill.bg} border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-2.5 py-1.5 text-center text-[11px] font-extrabold text-[#111111]`}
                >
                  {pill.label}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Stage: Fanned 3D Card Stack + Unified Control Tray */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="lg:col-span-6 space-y-5"
          >
            {/* Tactile Card-Draw Stack: Selecting a persona draws its metallic card up from underneath */}
            {(() => {
              const currIdx = HERO_PERSONAS.findIndex((p) => p.id === previewId);
              const activeMeta = HERO_PERSONAS[currIdx] || HERO_PERSONAS[0];
              const nextMeta1 = HERO_PERSONAS[(currIdx + 1) % HERO_PERSONAS.length];
              const nextMeta2 = HERO_PERSONAS[(currIdx + 2) % HERO_PERSONAS.length];

              return (
                <div className="relative h-[304px] sm:h-[296px] w-full pt-5 px-2 overflow-hidden sm:overflow-visible">
                  {/* Back-most peeking card in the deck (click to draw!) */}
                  <motion.div
                    key={`peek2-${nextMeta2.id}`}
                    initial={{ y: 20, scale: 0.88, opacity: 0.4 }}
                    animate={{ y: -12, scale: 0.91, rotate: -2.5, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                    onClick={() => {
                      setHeroCardFlipped(false);
                      setPreviewId(nextMeta2.id);
                    }}
                    title={`Draw ${nextMeta2.label} card`}
                    className={`absolute inset-x-5 top-4 h-[242px] rounded-2xl border-2 border-[#111111] shadow-[4px_4px_0px_#111111] cursor-pointer ${nextMeta2.backPeek}`}
                  />

                  {/* Middle peeking card in the deck (click to draw!) */}
                  <motion.div
                    key={`peek1-${nextMeta1.id}`}
                    initial={{ y: 26, scale: 0.91, opacity: 0.5 }}
                    animate={{ y: 2, scale: 0.955, rotate: 2.2, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                    onClick={() => {
                      setHeroCardFlipped(false);
                      setPreviewId(nextMeta1.id);
                    }}
                    title={`Draw ${nextMeta1.label} card`}
                    className={`absolute inset-x-3.5 top-4 h-[242px] rounded-2xl border-2 border-[#111111] shadow-[5px_5px_0px_#111111] cursor-pointer ${nextMeta1.backPeek}`}
                  />

                  {/* Active Persona Card — Drawn smoothly up from underneath the deck on every persona switch */}
                  <AnimatePresence mode="popLayout">
                    <motion.div
                      key={previewId}
                      initial={{ y: 54, scale: 0.9, rotate: -3, opacity: 0 }}
                      animate={{ y: 16, scale: 1, rotate: 0, opacity: 1 }}
                      exit={{ y: -38, scale: 0.93, rotate: 4, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                      style={{ zIndex: 30 }}
                      onClick={() => setHeroCardFlipped((v) => !v)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setHeroCardFlipped((v) => !v);
                        }
                      }}
                      className="absolute inset-x-2 top-3 h-[250px] perspective-1200 cursor-pointer select-none"
                    >
                      <motion.div
                        animate={{ rotateY: heroCardFlipped ? 180 : 0 }}
                        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                        whileHover={{ y: -4 }}
                        className="relative w-full h-full preserve-3d"
                      >
                        {/* Front Face */}
                        <div
                          className={`absolute inset-0 backface-hidden rounded-2xl p-6 flex flex-col justify-between border-2 border-[#111111] shadow-[7px_7px_0px_#111111] ${activeMeta.cardBg}`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-10 h-7 rounded-md bg-[#FFD84D] border-2 border-[#111111]" />
                              <Wifi className="w-4 h-4 rotate-90 opacity-85" />
                            </div>
                            <span className="rounded-lg bg-[#111111] text-[#FFD84D] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider">
                              {activePersona.label} Mode
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-4 items-end">
                            <div>
                              <div className="text-[11px] font-extrabold uppercase tracking-wider opacity-75">
                                Habit Finance Score
                              </div>
                              <div className="mt-0.5 flex items-baseline gap-1">
                                <AnimatedNumber
                                  value={previewData.score.total}
                                  className="font-display text-4xl sm:text-5xl font-extrabold leading-none"
                                />
                                <span className="text-sm font-bold opacity-70">/100</span>
                              </div>
                              <div className="mt-1 text-xs font-extrabold">
                                {previewData.score.grade.label}
                              </div>
                            </div>

                            <div className="text-right space-y-1">
                              <div className="text-[11px] font-bold opacity-75">Net Worth Score</div>
                              <div className="font-display text-2xl font-extrabold">
                                <AnimatedNumber value={previewData.nw.score} />
                                <span className="text-xs font-bold opacity-70">/100</span>
                              </div>
                              <div className="text-[11px] font-bold opacity-90">
                                Emergency need:{' '}
                                <strong>{previewData.nw.emergencyFund?.recommendedMonths} mo</strong>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px] font-bold pt-2.5 border-t-2 border-current/25">
                            <span>
                              Fair Split:{' '}
                              <strong>
                                {previewData.benchmark.targets.need}/{previewData.benchmark.targets.want}/{previewData.benchmark.targets.savings}%
                              </strong>
                            </span>
                            <span className="inline-flex items-center gap-1 font-extrabold">
                              <RotateCw className="w-3.5 h-3.5" />
                              Click card to flip 180°
                            </span>
                          </div>
                        </div>

                        {/* Back Face */}
                        <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl p-6 flex flex-col justify-between bg-[#111111] border-2 border-[#111111] text-white shadow-[7px_7px_0px_#111111]">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD84D]">
                              Behind Your {activePersona.label} Formula
                            </span>
                            <span className="text-xs font-extrabold text-[#00D67D]">
                              {previewData.score.total}/100
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {previewData.benchmark.contextTags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-lg bg-white/12 border border-white/20 px-2.5 py-1 text-[11px] font-bold text-white"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            {previewData.score.pillars.map((p) => (
                              <div
                                key={p.id}
                                className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-1.5"
                              >
                                <span className="text-neutral-200 truncate pr-2">{p.label}</span>
                                <span className="font-extrabold text-[#FFD84D]">
                                  {p.score}/{p.max}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-neutral-300 pt-2 border-t border-white/15">
                            <span>Zero salary bias · 100% transparent</span>
                            <span className="inline-flex items-center gap-1 font-extrabold text-[#00D67D]">
                              <RotateCw className="w-3.5 h-3.5" />
                              Flip to front
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              );
            })()}

            {/* Neo-Brutalist Interactive Control Deck: Persona Switcher + Income Proof Lab */}
            <div className="rounded-3xl bg-white border-2 border-[#111111] shadow-[6px_6px_0px_#111111] p-4 sm:p-5 space-y-4">
              {/* 6-Persona Tactile Grid */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#FFF9E6] p-1.5 border-2 border-[#111111]">
                {HERO_PERSONAS.map((hp) => {
                  const active = previewId === hp.id;
                  return (
                    <button
                      key={hp.id}
                      onClick={() => {
                        setPreviewId(hp.id);
                        setHeroCardFlipped(false);
                      }}
                      className={`relative rounded-xl py-2 px-2 text-xs font-extrabold transition cursor-pointer ${
                        active ? 'text-[#111111]' : 'text-[#444444] hover:text-[#111111]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="heroTopPersona"
                          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                          className="absolute inset-0 rounded-xl bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                        />
                      )}
                      <span className="relative z-10 whitespace-nowrap block">{hp.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Income Slider + Quick Jump Presets */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">
                      Test Any Monthly Income
                    </div>
                    <div className="font-display text-xl font-extrabold text-[#4F6BFF] leading-tight">
                      ₹{heroIncome.toLocaleString('en-IN')}
                      <span className="text-xs font-bold text-[#555555]">/mo</span>
                    </div>
                  </div>
                  <motion.span
                    key={`${previewId}-${heroIncome}`}
                    initial={{ scale: 0.94 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-1 text-xs font-extrabold text-[#111111]"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    Habit Score stays {previewData.score.total}/100
                  </motion.span>
                </div>

                {/* Custom Neo-Brutalist Slider Track */}
                <div className="space-y-2">
                  <div className="relative h-4 flex items-center">
                    <div className="w-full h-3 rounded-full bg-[#FFFDF5] border-2 border-[#111111] overflow-hidden">
                      <motion.div
                        animate={{ width: `${((heroIncome - 5000) / (200000 - 5000)) * 100}%` }}
                        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                        className="h-full bg-gradient-to-r from-[#00D67D] via-[#FFD84D] to-[#4F6BFF]"
                      />
                    </div>
                    <input
                      type="range"
                      min="5000"
                      max="200000"
                      step="5000"
                      value={heroIncome}
                      onChange={(e) => setHeroIncome(Number(e.target.value))}
                      className="absolute inset-0 w-full opacity-0 cursor-pointer"
                      aria-label="Test different monthly income"
                    />
                  </div>

                  {/* Quick-Jump Income Presets */}
                  <div className="flex items-center justify-between gap-1.5">
                    {[
                      { label: '₹10k', val: 10000 },
                      { label: '₹35k', val: 35000 },
                      { label: '₹80k', val: 80000 },
                      { label: '₹1.5L', val: 150000 },
                      { label: '₹2L', val: 200000 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => setHeroIncome(preset.val)}
                        className={`flex-1 rounded-lg border border-[#111111] py-1 text-[10px] font-extrabold transition cursor-pointer ${
                          heroIncome === preset.val
                            ? 'bg-[#111111] text-[#FFD84D]'
                            : 'bg-[#FFF9E6] text-[#111111] hover:bg-[#FFD84D]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3 Color-Coded Split Breakdown Cards */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-xl bg-[#D1FAE5] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-extrabold text-[#111111]/75">
                      <span>Needs</span>
                      <span>{previewData.benchmark.targets.need}%</span>
                    </div>
                    <div className="font-display text-sm font-extrabold text-[#111111] mt-0.5 truncate">
                      ₹{Math.round((heroIncome * previewData.benchmark.targets.need) / 100).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FFF3B0] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-extrabold text-[#111111]/75">
                      <span>Wants</span>
                      <span>{previewData.benchmark.targets.want}%</span>
                    </div>
                    <div className="font-display text-sm font-extrabold text-[#111111] mt-0.5 truncate">
                      ₹{Math.round((heroIncome * previewData.benchmark.targets.want) / 100).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#DBEAFE] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-extrabold text-[#111111]/75">
                      <span>Savings</span>
                      <span>{previewData.benchmark.targets.savings}%</span>
                    </div>
                    <div className="font-display text-sm font-extrabold text-[#111111] mt-0.5 truncate">
                      ₹{Math.round((heroIncome * previewData.benchmark.targets.savings) / 100).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Scroll-Velocity-Reactive Kinetic Marquee Ticker */}
      <VelocityMarquee items={MARQUEE_ITEMS} baseVelocity={-0.75} />

      {/* SECTION 2: "Why Income Doesn't Buy a High Score" — Side-by-Side Visual Thesis */}
      <section id="proof" className="relative z-10 max-w-7xl mx-auto px-6 py-20 space-y-10">
        <ScrollReveal className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center rounded-full bg-[#4F6BFF] text-white border-2 border-[#111111] px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider shadow-[2px_2px_0px_#111111]">
            The SpendWise Philosophy
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]">
            A disciplined student can outscore a{' '}
            <span className="underline decoration-[#00D67D] decoration-4 underline-offset-4">
              six-figure spender.
            </span>
          </h2>
          <p className="text-sm text-[#444444]">
            Most apps reward how much money you have. SpendWise rewards how thoughtfully you manage what you’ve got.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Student Card */}
          <SpotlightCard className="p-7 border-[#111111] bg-white space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#D1FAE5] border border-[#111111] px-3 py-0.5 text-[11px] font-bold text-[#111111]">
                  Student · Hosteller
                </span>
                <h3 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
                  ₹6,000 / month allowance
                </h3>
              </div>
              <div className="rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-2 text-right">
                <div className="font-display text-3xl sm:text-4xl font-extrabold text-[#111111] leading-none">88</div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111] mt-0.5">Mindful Master</div>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#333333]">
              <div className="flex items-center justify-between rounded-xl bg-[#FFF9E6] px-3.5 py-2.5">
                <span>Mess food & study essentials</span>
                <strong className="text-[#111111]">60% (Fair guide: 62%)</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#FFF9E6] px-3.5 py-2.5">
                <span>Hangouts & snacks kept in check</span>
                <strong className="text-[#111111]">24% (Under 26% cap)</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#D1FAE5] px-3.5 py-2.5 text-[#111111]">
                <span>Consistent pocket savings + 1.5 mo buffer</span>
                <strong>16% · Zero Bad Debt ✓</strong>
              </div>
            </div>
          </SpotlightCard>

          {/* High Earner Card */}
          <SpotlightCard className="p-7 bg-white space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#FFE5D9] border border-[#111111] px-3 py-0.5 text-[11px] font-bold text-[#9A3412]">
                  High-Income Spender
                </span>
                <h3 className="mt-2 font-display text-xl font-extrabold text-[#111111]">
                  ₹1,50,000 / month salary
                </h3>
              </div>
              <div className="rounded-2xl bg-[#FF6B35] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-2 text-right">
                <div className="font-display text-3xl sm:text-4xl font-extrabold leading-none">54</div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/90 mt-0.5">Getting Organized</div>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#333333]">
              <div className="flex items-center justify-between rounded-xl bg-[#FFF9E6] px-3.5 py-2.5">
                <span>Essentials & rent</span>
                <strong className="text-[#111111]">38%</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#FFE5D9] px-3.5 py-2.5 text-[#9A3412]">
                <span>Impulse shopping & dining out</span>
                <strong>52% (Way over 30% guide)</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-rose-50 px-3.5 py-2.5 text-rose-800">
                <span>24% APR Credit Card balance carried</span>
                <strong>Bad Loan Flagged !</strong>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* SECTION 2.5: Neo-Brutalist Bento Superpower Grid */}
      <section id="bento" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-20 space-y-8">
        <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-[#111111]">
              Built For Real Daily Money
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-[#111111]">
              Everything you actually need—nothing you don’t
            </h2>
          </div>
          <span className="text-xs font-bold text-[#555555]">
            100% Free to start · Works offline as a PWA · Mobile companion ready
          </span>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Interactive Bento Card 1: Live Try-It Smart Entry Playground */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            className="md:col-span-7 rounded-3xl bg-[#D1FAE5] border-2 border-[#111111] shadow-[5px_5px_0px_#111111] p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex rounded-full bg-white border-2 border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
                  Typo-Tolerant Smart Entry · Try It Live
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/70">
                  Interactive Demo
                </span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#111111] leading-snug">
                Just type naturally — even with spelling mistakes
              </h3>
              <p className="text-xs sm:text-sm font-medium text-[#222222] leading-relaxed">
                Type an expense, cash withdrawal, friend split, or lent loan below and watch SpendWise understand it live:
              </p>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                value={demoSmartInput}
                onChange={(e) => setDemoSmartInput(e.target.value)}
                placeholder="Try: swigyy 450 splt 225 wth rohan"
                aria-label="Try SpendWise Smart Entry live"
                className="w-full rounded-2xl border-2 border-[#111111] bg-white px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] focus:outline-none focus:border-[#4F6BFF]"
              />
              {demoSmartParsed && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#111111] text-white px-3.5 py-2 text-xs font-extrabold">
                  <span className={`rounded-lg ${demoSmartParsed.color} text-[#111111] px-2 py-0.5 text-[10px] font-extrabold`}>
                    {demoSmartParsed.tag}
                  </span>
                  <span className="text-[#FFD84D]">{demoSmartParsed.summary}</span>
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {[
                  'went out and sepent 3k',
                  'converted 5k into cash',
                  'swigyy 450 splt 225 wth rohan',
                  'lent 10k to arjun 2% monthly',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setDemoSmartInput(sample)}
                    className={`rounded-lg border border-[#111111] px-2.5 py-1 text-[10px] font-extrabold transition cursor-pointer ${
                      demoSmartInput === sample
                        ? 'bg-[#111111] text-[#FFD84D]'
                        : 'bg-white text-[#111111] hover:bg-[#FFD84D]'
                    }`}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {[
            {
              span: 'md:col-span-5',
              badge: 'Money Lent & Friend Splits',
              title: 'Track who owes you—even with monthly interest',
              desc: 'Split hostel bills equally or track full personal loans you lent out with monthly EMI / interest calculations and repayment history.',
              bg: 'bg-[#FFF3B0]',
              chip: 'Auto-credits repayments to your Bank',
            },
            {
              span: 'md:col-span-4',
              badge: 'FDs, RDs, PPF, Gold & SIPs',
              title: '1–25 Year Compounding Curve',
              desc: 'Track Fixed Deposits, Recurring Deposits, Mutual Fund SIPs, Gold SGB, and Stocks with live compounding growth bars.',
              bg: 'bg-[#DBEAFE]',
              chip: '12 Investment Categories',
            },
            {
              span: 'md:col-span-4',
              badge: 'UPI SMS & CSV Importer',
              title: 'Paste bank alerts, import in seconds',
              desc: 'Paste UPI debit/credit SMS or upload CSV statements to auto-categorize entries without ever handing over your bank password.',
              bg: 'bg-[#FFE5D9]',
              chip: 'Zero Bank Login Required',
            },
            {
              span: 'md:col-span-4',
              badge: 'CIBIL Guard, Calendar & Privacy',
              title: '30% Card Guard, Ctrl+K & ₹••••• Privacy',
              desc: 'Monitor credit card utilization, view every bill & payday on a visual calendar, press Ctrl+K to search anything, or mask balances in 1 click.',
              bg: 'bg-[#E9D5FF]',
              chip: 'Light + Midnight Ink Dark Mode',
            },
          ].map((card, idx) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ delay: idx * 0.05, type: 'spring', stiffness: 280, damping: 24 }}
              whileHover={{ y: -4 }}
              className={`${card.span} rounded-3xl ${card.bg} border-2 border-[#111111] shadow-[5px_5px_0px_#111111] p-6 flex flex-col justify-between gap-4`}
            >
              <div className="space-y-2.5">
                <span className="inline-flex rounded-full bg-white border-2 border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
                  {card.badge}
                </span>
                <h3 className="font-display text-xl font-extrabold text-[#111111] leading-snug">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-sm font-medium text-[#222222] leading-relaxed">
                  {card.desc}
                </p>
              </div>
              <div className="pt-2">
                <span className="inline-flex items-center rounded-xl bg-[#111111] text-[#FFD84D] px-3 py-1.5 text-[11px] font-extrabold">
                  {card.chip}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* 3-Step Editorial Rhythm + Old Apps vs. SpendWise Contrast */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4">
          <div className="lg:col-span-7 rounded-3xl bg-white border-2 border-[#111111] shadow-[5px_5px_0px_#111111] p-6 space-y-5">
            <div>
              <span className="inline-flex rounded-full bg-[#FFD84D] border-2 border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
                30-Second Flow
              </span>
              <h3 className="mt-2 font-display text-xl sm:text-2xl font-extrabold text-[#111111]">
                From messy UPI alerts to total clarity in 3 steps
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  num: '01',
                  title: 'Pick Your Life Mode',
                  desc: 'Student, Freelancer, Salaried, Family, Career Break, or Retired — starts honestly at ₹0.',
                  bg: 'bg-[#FFF9E6]',
                },
                {
                  num: '02',
                  title: 'Log in 2 Seconds',
                  desc: 'Type naturally with typos, paste UPI SMS alerts, or tap a 1-click quick action.',
                  bg: 'bg-[#D1FAE5]',
                },
                {
                  num: '03',
                  title: 'Grow Score & Wealth',
                  desc: 'Watch your Habit Score, Runway, FDs/SIPs, and Net Worth sync live across every device.',
                  bg: 'bg-[#DBEAFE]',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className={`rounded-2xl ${step.bg} border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-4 space-y-1.5`}
                >
                  <div className="font-display text-2xl font-extrabold text-[#4F6BFF] leading-none">
                    {step.num}
                  </div>
                  <div className="font-display text-sm font-extrabold text-[#111111]">
                    {step.title}
                  </div>
                  <p className="text-[11px] font-medium text-[#333333] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-[#111111] text-white border-2 border-[#111111] shadow-[5px_5px_0px_#00D67D] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#FFD84D] text-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                Why Switch
              </span>
              <span className="text-[11px] font-extrabold text-[#00D67D]">SpendWise vs. Generic Apps</span>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { old: 'Punishes students for low income', sw: 'Income-agnostic Habit Score (0–100)' },
                { old: 'Demands your bank password / OTP', sw: 'Zero bank logins · UPI SMS paste' },
                { old: 'Ignores money you lent to friends', sw: 'Money Lent + monthly interest tracker' },
                { old: 'Paywalled exports & dark mode', sw: 'Free CSV/JSON backup + Dark & Privacy Mode' },
              ].map((row) => (
                <div key={row.sw} className="rounded-xl bg-white/8 border border-white/15 p-2.5 space-y-1">
                  <div className="text-[11px] text-white/55 line-through">✕ {row.old}</div>
                  <div className="text-xs font-extrabold text-[#00D67D]">✓ {row.sw}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Interactive Desktop Workspace Tour */}
      <section id="workspace" className="relative z-10 border-y-2 border-[#111111] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-20 space-y-10">
          <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-[#111111]">
                <Layers className="w-3.5 h-3.5" />
                Inside the Desktop Workspace
              </span>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#111111]">
                Every financial tool, cleanly unified
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5 rounded-2xl bg-[#FFF9E6] p-1.5 border-2 border-[#111111] shadow-[3px_3px_0px_#111111]">
              {WORKSPACE_TOUR.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTourTab(t.id)}
                  className={`relative rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                    tourTab === t.id ? 'text-[#111111]' : 'text-[#444444] hover:text-[#111111]'
                  }`}
                >
                  {tourTab === t.id && (
                    <motion.span
                      layoutId="workspaceTourTab"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              ))}
            </div>
          </ScrollReveal>

          {/* Mock Desktop Window Frame */}
          <div className="rounded-3xl border-2 border-[#111111] bg-[#FFFDF5] shadow-[8px_8px_0px_#111111] overflow-hidden">
            {/* Browser Top Chrome */}
            <div className="px-5 py-3 border-b-2 border-[#111111] bg-[#FFD84D] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-[#FF4D6D] border-2 border-[#111111]" />
                <span className="w-3.5 h-3.5 rounded-full bg-white border-2 border-[#111111]" />
                <span className="w-3.5 h-3.5 rounded-full bg-[#00D67D] border-2 border-[#111111]" />
              </div>
              <span className="text-[11px] font-mono font-bold text-[#111111] bg-white border-2 border-[#111111] rounded-lg px-3 py-0.5">
                spendwise.app/#/dashboard
              </span>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="text-xs font-bold text-[#111111] hover:underline cursor-pointer"
              >
                Try Live →
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTour.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className="lg:col-span-6 space-y-4">
                  <span className="inline-block rounded-full bg-[#D1FAE5] border border-[#111111] px-3 py-0.5 text-[11px] font-bold text-[#111111]">
                    {activeTour.label}
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111111] leading-tight">
                    {activeTour.title}
                  </h3>
                  <p className="text-sm text-[#333333] leading-relaxed">
                    {activeTour.desc}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] px-5 py-2.5 text-xs font-bold text-white cursor-pointer transition"
                  >
                    Explore {activeTour.label} Live
                    <ArrowRight className="w-3.5 h-3.5 text-[#FFD84D]" />
                  </button>
                </div>

                <div className="lg:col-span-6 space-y-3">
                  {activeTour.metrics.map((m, i) => (
                    <div
                      key={m.k}
                      className="rounded-2xl bg-white border border-[#111111] p-4 flex items-center justify-between gap-4 shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-[#111111] text-[#FFD84D] font-display text-xs font-extrabold flex items-center justify-center">
                          0{i + 1}
                        </span>
                        <span className="font-display text-sm font-bold text-[#111111]">{m.k}</span>
                      </div>
                      <span className="text-xs font-semibold text-[#333333]">{m.v}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* SECTION 4: INTERACTIVE LAB (Good/Bad Loan Tester + Emergency Fund Risk Toggler) */}
      <section id="why-fair" className="relative z-10 max-w-7xl mx-auto px-6 py-20 space-y-10">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">
            Interactive Product Lab
          </span>
          <h2 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold text-[#111111] tracking-tight">
            Test our engines right on this page
          </h2>
          <p className="mt-2 text-sm text-[#444444]">
            Click through our Good vs. Bad Loan classifier and Emergency Fund risk calculator.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <SpotlightCard className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4F6BFF]">
                <Landmark className="w-3.5 h-3.5" />
                Good Loan vs. Bad Loan Classifier
              </span>
              <h3 className="font-display text-xl font-extrabold text-[#111111]">
                Not all debt is bad — we tell you which ones build wealth
              </h3>
              <p className="text-xs text-[#444444]">
                Click any sample loan below to see how SpendWise classifies it and grades it in your Net Worth Score:
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {SAMPLE_LOAN_TESTS.map((loan) => {
                const active = loan.id === selectedLoanId;
                return (
                  <motion.button
                    key={loan.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setSelectedLoanId(loan.id)}
                    className={`rounded-xl border-2 border-[#111111] p-3 text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#00D67D] shadow-[3px_3px_0px_#111111]'
                        : 'bg-[#FFF9E6] hover:bg-[#FFD84D] shadow-[2px_2px_0px_#111111]'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#111111]">{loan.name}</div>
                    <div className="text-[11px] font-semibold text-[#222222] mt-0.5">{loan.interestRate}% APR</div>
                  </motion.button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={selectedLoan.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                className="rounded-2xl glass-subpanel p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-base font-extrabold text-[#111111]">
                    {selectedLoan.name} ({selectedLoan.interestRate}% APR)
                  </span>
                  <span className={`rounded-full border-2 px-3 py-0.5 text-xs font-extrabold ${loanVerdict.badgeClass}`}>
                    {loanVerdict.label}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#333333] leading-relaxed">
                  <strong className="text-[#111111]">Remark:</strong> {loanVerdict.remark}
                </p>
              </motion.div>
            </AnimatePresence>
          </SpotlightCard>

          <SpotlightCard className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Live Emergency Fund Math
              </span>
              <h3 className="font-display text-xl font-extrabold text-[#111111]">
                Toggle your real-life risks
              </h3>
            </div>

            <div className="space-y-2">
              {[
                { key: 'unstable', label: 'Unstable / Freelance Income (+2.5 mo)' },
                { key: 'rent', label: 'Paying Monthly Rent / Mortgage (+1.0 mo)' },
                { key: 'loans', label: 'Active Loan EMIs (+0.5 mo)' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setEfToggles((prev) => ({ ...prev, [t.key]: !prev[t.key] }))}
                  className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
                    efToggles[t.key]
                      ? 'border-[#111111] bg-[#D1FAE5] text-[#111111]'
                      : 'border-[#111111] bg-[#FFF9E6] text-[#444444]'
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center ${
                      efToggles[t.key] ? 'bg-[#111111] text-[#FFD84D]' : 'border border-[#CFC8B9] bg-white'
                    }`}
                  >
                    {efToggles[t.key] && <Check className="w-3 h-3" />}
                  </span>
                </button>
              ))}

              <div className="flex items-center justify-between rounded-xl border border-[#111111] bg-[#FFF9E6] px-3.5 py-2 text-xs">
                <span className="font-semibold text-[#333333]">Dependents (+0.75 mo each)</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEfToggles((p) => ({ ...p, dependents: Math.max(0, p.dependents - 1) }))}
                    className="w-6 h-6 rounded-md bg-white border border-[#111111] font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-4 text-center font-bold text-[#111111]">{efToggles.dependents}</span>
                  <button
                    type="button"
                    onClick={() => setEfToggles((p) => ({ ...p, dependents: Math.min(4, p.dependents + 1) }))}
                    className="w-6 h-6 rounded-md bg-white border border-[#111111] font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111111] text-[#FFFDF5] p-4 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFD84D]">
                  Recommended Safety Buffer
                </div>
                <div className="text-xs text-[#B7D3C2]">Of Essentials + Mandatory EMIs</div>
              </div>
              <div className="font-display text-2xl font-extrabold text-white">
                <AnimatedNumber value={efMiniMonths} decimals={1} suffix=" mo" />
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* SECTION 5: Life Stages & Transitions Showcase */}
      <section id="personas" className="relative z-10 border-y border-[#111111] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-20 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">
                6 Adaptive Modes + 7 Guided Transitions
              </span>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#111111]">
                Click any life stage to launch its interactive demo
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#FFFDF5] border border-[#111111] px-3.5 py-2 text-xs font-semibold text-[#333333]">
              <GitCompareArrows className="w-4 h-4 text-[#111111]" />
              Morph seamlessly: Student → Working → Freelance → Between Jobs → Retired
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {HERO_PERSONAS.map((hp, idx) => {
              const Icon = hp.icon;
              const p = PERSONAS[hp.id];
              const cardTints = [
                'bg-[#D1FAE5]',
                'bg-[#FFF3B0]',
                'bg-[#DBEAFE]',
                'bg-[#FFE5D9]',
                'bg-[#E9D5FF]',
                'bg-[#FCE7F3]',
              ];
              return (
                <motion.button
                  key={hp.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ delay: idx * 0.05, type: 'spring', stiffness: 280, damping: 24 }}
                  whileHover={{ y: -5, rotate: -0.5 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onStartDemo(hp.id)}
                  className={`text-left rounded-2xl ${cardTints[idx % cardTints.length]} border-2 border-[#111111] shadow-[5px_5px_0px_#111111] hover:shadow-[7px_7px_0px_#111111] p-5 transition group cursor-pointer flex flex-col justify-between gap-4`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-extrabold text-[#111111]/60">
                          0{idx + 1}
                        </span>
                        <div className="w-9 h-9 rounded-xl bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] group-hover:bg-[#111111] group-hover:text-[#FFD84D] transition">
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white border-2 border-[#111111] text-[#111111]">
                        {p.badge}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-extrabold text-[#111111]">{p.label}</h3>
                    <p className="text-xs text-[#222222] leading-relaxed font-medium">{p.tagline}</p>
                  </div>

                  <div className="pt-3 border-t-2 border-[#111111]/20 flex items-center justify-between text-xs font-extrabold text-[#111111]">
                    <span>{hp.highlight}</span>
                    <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1.5 transition" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6: Real Community Reviews (Zero Fake Quotes) */}
      <section id="stories" className="relative z-10 max-w-7xl mx-auto px-6 py-20 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">
              Verified Community Reviews
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#111111]">
              Real stories from real SpendWise users
            </h2>
            <p className="mt-2 text-sm text-[#444444]">
              We never publish fake testimonials. Every review below is written directly by someone using SpendWise.
            </p>
          </div>

          <motion.button
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setShowReviewForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-[#111111] bg-[#00D67D] hover:bg-[#FFD84D] shadow-[3px_3px_0px_#111111] px-4 py-2.5 text-xs font-extrabold text-[#111111] transition cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            {showReviewForm ? 'Close Form' : 'Share Your Story'}
          </motion.button>
        </div>

        <AnimatePresence>
          {showReviewForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSubmitReview}
              className="overflow-hidden"
            >
              <SpotlightCard className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#444444] mb-1">Your Name</label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      placeholder="Your real name"
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#444444] mb-1">Your Life Stage</label>
                    <select
                      value={reviewStage}
                      onChange={(e) => setReviewStage(e.target.value)}
                      className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                    >
                      <option value="Student">Student</option>
                      <option value="Freelancer">Freelancer</option>
                      <option value="Salaried Professional">Salaried Professional</option>
                      <option value="Family / Household">Family / Household</option>
                      <option value="Between Jobs">Between Jobs</option>
                      <option value="Retired">Retired</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#444444] mb-1">Rating</label>
                    <div className="flex items-center gap-1.5 py-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 transition ${
                              star <= reviewRating ? 'fill-[#FF6B35] text-[#FF6B35]' : 'text-[#111111]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#444444] mb-1">Your Experience</label>
                  <textarea
                    required
                    rows={3}
                    maxLength={400}
                    placeholder="How did SpendWise help you understand your spending, emergency fund, or loans?"
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF] resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#444444]">
                    {firebaseReady && user
                      ? 'Publishes live to Cloud Firestore.'
                      : 'Saved locally in preview mode — sign in with Firebase to publish globally.'}
                  </span>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="rounded-xl bg-[#111111] hover:bg-[#4F6BFF] px-5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                  >
                    {submittingReview ? 'Posting...' : 'Post Real Review'}
                  </button>
                </div>
              </SpotlightCard>
            </motion.form>
          )}
        </AnimatePresence>

        {reviews.length === 0 ? (
          <SpotlightCard className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#D1FAE5] border border-[#111111] flex items-center justify-center text-[#111111] mx-auto">
              <Quote className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#111111]">
              Be the first to share a real SpendWise story
            </h3>
            <p className="text-xs sm:text-sm text-[#444444] max-w-md mx-auto">
              We keep this space 100% authentic—no made-up quotes. Try the dashboard and click{' '}
              <strong className="text-[#111111]">Share Your Story</strong> to post the first real review.
            </p>
          </SpotlightCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((r, idx) => (
              <SpotlightCard key={r.id || idx} delay={idx * 0.05} className="p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[#FF6B35]">
                      {[...Array(Math.max(1, Math.min(5, Number(r.rating) || 5)))].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-[#FF6B35]" />
                      ))}
                    </div>
                    <span className="rounded-full bg-[#D1FAE5] border border-[#111111] px-2.5 py-0.5 text-[11px] font-bold text-[#111111]">
                      {r.stage || 'Member'}
                    </span>
                  </div>
                  <p className="text-sm text-[#222222] leading-relaxed">“{r.quote}”</p>
                </div>

                <div className="pt-4 border-t border-[#111111] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#111111] text-[#FFD84D] flex items-center justify-center font-display text-xs font-extrabold shrink-0">
                      {(r.name || 'U')
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')
                        .toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#111111]">{r.name}</div>
                      <div className="text-[11px] text-[#444444]">{r.stage}</div>
                    </div>
                  </div>
                  {r.date && <span className="text-[11px] text-[#555555]">{r.date}</span>}
                </div>
              </SpotlightCard>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 7: Interactive FAQ Accordion */}
      <section id="faq" className="relative z-10 border-t border-[#111111] bg-white">
        <div className="max-w-4xl mx-auto px-6 py-20 space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#111111]">
              <HelpCircle className="w-3.5 h-3.5" />
              Frequently Asked Questions
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#111111]">
              Everything you want to know
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border-2 border-[#111111] transition-all ${
                    isOpen
                      ? 'bg-[#FFF9E6] shadow-[4px_4px_0px_#111111]'
                      : 'bg-white hover:bg-[#FFF9E6] shadow-[2px_2px_0px_#111111]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-display text-sm sm:text-base font-bold text-[#111111]">
                      {item.q}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.25 }}
                      className="shrink-0 text-[#111111]"
                    >
                      <ChevronDown className="w-5 h-5" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 text-xs sm:text-sm text-[#333333] leading-relaxed border-t border-[#111111] pt-3">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 8: Contact Section */}
      <section id="contact" className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <SpotlightCard className="p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#111111]">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Get In Touch
                </span>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-[#111111]">
                  Have feedback or an idea?
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-[#444444] leading-relaxed">
                  Reach out directly for feature requests, persona suggestions, bug reports, or collaborations.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF9E6] border border-[#111111] p-4 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#444444]">
                  Direct Email
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-[#111111] px-3 py-2.5">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-xs sm:text-sm font-bold text-[#111111] hover:underline truncate flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span className="truncate">{CONTACT_EMAIL}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#FFF3B0] hover:bg-[#E5E7EB] px-2.5 py-1 text-[11px] font-bold text-[#111111] transition cursor-pointer"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#111111]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-[#555555]">
                  Typically replies within 24–48 hours.
                </p>
              </div>
            </div>

            <form onSubmit={handleContactSubmit} className="lg:col-span-7 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#444444] mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Your name"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3.5 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#444444] mb-1">Topic</label>
                  <select
                    value={contactTopic}
                    onChange={(e) => setContactTopic(e.target.value)}
                    className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3.5 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
                  >
                    <option value="Feedback & Feature Idea">Feedback & Feature Idea</option>
                    <option value="New Persona / Transition Request">New Persona / Transition Request</option>
                    <option value="Bug Report">Bug Report</option>
                    <option value="Partnership / General">Partnership / General</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#444444] mb-1">Message</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Tell us what you love, what we should improve, or a life stage we should support..."
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#111111] bg-[#FFF9E6] px-3.5 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF] resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#FFD84D]" />
                  Send via Email
                </motion.button>
                {contactSent && (
                  <span className="text-xs font-bold text-[#111111]">
                    Opening your email app addressed to {CONTACT_EMAIL} ✓
                  </span>
                )}
              </div>
            </form>
          </div>
        </SpotlightCard>
      </section>

      {/* Multi-Device Sync Showcase: Web + Android APK + iPhone/iPad PWA */}
      <section id="devices" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <ScrollDepthSection offset={24}>
        <div className="rounded-3xl bg-white border-2 border-[#111111] shadow-[7px_7px_0px_#111111] p-6 sm:p-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#D1FAE5] border-2 border-[#111111] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
                <span className="relative flex h-2 w-2">
                  <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#00D67D]" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#111111]" />
                </span>
                One Account · Real-Time Cloud Sync
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#111111] tracking-tight">
                Laptop, Android, iPhone & Tablet — always in sync.
              </h2>
              <p className="text-sm text-[#444444] font-medium">
                Log a coffee expense offline on your phone and watch your Habit Score, bank balance, and Net Worth update live on your laptop the second you reconnect.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF9E6] border-2 border-[#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#4F6BFF]" />
              Biometric & 4-Digit PIN Lock Built-In
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#DBEAFE] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white border-2 border-[#111111] flex items-center justify-center text-[#111111]">
                  <Laptop className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#111111]">Desktop Web Studio</h3>
                <p className="text-xs text-[#222222] font-medium leading-relaxed">
                  Full widescreen command center with <kbd className="rounded bg-white border border-[#111111] px-1 text-[10px] font-extrabold">Ctrl+K</kbd> search, CSV/UPI bulk import, and interactive compounding charts.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] py-2.5 text-xs font-extrabold transition cursor-pointer"
              >
                Launch Web App
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white border-2 border-[#111111] flex items-center justify-center text-[#111111]">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#111111]">Native Android App</h3>
                <p className="text-xs text-[#222222] font-medium leading-relaxed">
                  Direct 1-tap installable APK with tactile haptic feedback, bottom tab bar, native status-bar sync, and offline-first Firestore cache.
                </p>
              </div>
              <a
                href="https://github.com/Tatakushal/SpendWise/releases/latest/download/SpendWise.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] py-2.5 text-xs font-extrabold transition cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#FFD84D]" />
                Download SpendWise.apk
              </a>
            </div>

            <div className="rounded-2xl bg-[#D1FAE5] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white border-2 border-[#111111] flex items-center justify-center text-[#111111]">
                  <Cloud className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#111111]">iPhone & iPad PWA</h3>
                <p className="text-xs text-[#222222] font-medium leading-relaxed">
                  Open in Safari → tap <strong>Share → Add to Home Screen</strong> for a full-screen, auto-updating app with zero App Store friction.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] py-2.5 text-xs font-extrabold transition cursor-pointer"
              >
                Create Synced Account
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
        </ScrollDepthSection>
      </section>

      {/* Final CTA Banner */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="rounded-3xl bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[8px_8px_0px_#111111] p-7 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] text-[#111111] border-2 border-[#111111] px-3 py-0.5 text-xs font-extrabold">
              <TrendingUp className="w-3.5 h-3.5" />
              Ready in 30 seconds · Start with Fresh ₹0 or Live Demo
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-tight">
              Watch your fair Finance & Net Worth Score come alive
            </h2>
            <p className="text-sm text-white/90 font-medium">
              No bank logins required. Try the interactive demo or create your free personal SpendWise Member Pass to track your real numbers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0 w-full md:w-auto">
            <motion.button
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onStartDemo()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FFD84D] hover:bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] px-6 py-3.5 text-sm font-extrabold transition cursor-pointer"
            >
              Launch Interactive Demo
              <ArrowRight className="w-4 h-4" />
            </motion.button>
            {!user && (
              <motion.button
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onOpenAuth('register')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-[#FFD84D] text-[#111111] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] px-5 py-3.5 text-sm font-extrabold transition cursor-pointer"
              >
                Create Free Account
              </motion.button>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t-2 border-[#111111] bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#444444]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111]">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-display text-base font-extrabold text-[#111111]">SpendWise</span>
            </div>
            <p className="text-[#555555] font-medium">
              Adaptive, habit-first personal finance for every walk of life.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <a href="#proof" className="hover:text-[#111111] transition">Why It’s Fair</a>
            <a href="#workspace" className="hover:text-[#111111] transition">Workspace</a>
            <a href="#why-fair" className="hover:text-[#111111] transition">Interactive Lab</a>
            <a href="#personas" className="hover:text-[#111111] transition">Life Stages</a>
            <a href="#stories" className="hover:text-[#111111] transition">Reviews</a>
            <a href="#faq" className="hover:text-[#111111] transition">FAQ</a>
            <a href="#contact" className="hover:text-[#111111] transition">Contact</a>
            <a href="#/dashboard/analytics" className="hover:text-[#4F6BFF] transition">Analytics</a>
            <a href="#/dashboard/loans" className="hover:text-[#4F6BFF] transition">Loans & EMIs</a>
            <a href="#/dashboard/investments" className="hover:text-[#4F6BFF] transition">FDs & SIPs</a>
            <a href="#/dashboard/calendar" className="hover:text-[#4F6BFF] transition">Calendar</a>
            <a
              href="#/dashboard"
              onClick={(e) => {
                e.preventDefault();
                onOpenDashboard();
              }}
              className="text-[#111111] hover:underline font-extrabold cursor-pointer"
            >
              Open Dashboard →
            </a>
          </div>
        </div>
      </footer>
      {/* Floating Neo-Brutalist Scroll Chapter Navigator + Progress Ring */}
      <ScrollChapterDock
        chapters={[
          { id: 'proof', label: 'Why It’s Fair' },
          { id: 'bento', label: 'Smart Entry' },
          { id: 'workspace', label: 'Workspace' },
          { id: 'why-fair', label: 'Interactive Lab' },
          { id: 'personas', label: '7 Life Modes' },
          { id: 'devices', label: 'Web + Mobile' },
          { id: 'stories', label: 'Reviews' },
          { id: 'faq', label: 'FAQ' },
        ]}
      />
      </div>
    </>
  );
}
