import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Cloud,
  CloudOff,
  LogOut,
  CheckCircle2,
  GitCompareArrows,
  LayoutDashboard,
  Wallet,
  Landmark,
  Target,
  Receipt,
  Home,
  Banknote,
  Settings,
  Plus,
  X,
  ArrowUpRight,
  BarChart3,
  Users,
  Upload,
  TrendingUp,
  CalendarDays,
  ArrowLeftRight,
  Search,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Menu,
  Lock,
  Camera,
  Repeat,
  Flame,
} from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import { useDashboardData } from './hooks/useDashboardData';
import { usePrivacy } from './context/PrivacyContext';
import { initAnalytics, trackPageView, trackEvent } from './lib/analytics';
import {
  isNativeApp,
  syncStatusBar,
  hideSplashScreen,
  registerNativeLifecycle,
  triggerHaptic,
} from './lib/nativeBridge';
import AppLockScreen, { readAppLockConfig, saveAppLockConfig } from './components/AppLockScreen';
import { calculateFinanceScore } from './utils/financeScore';
import { calculateNetWorthScore } from './utils/netWorthScore';
import { generateSmartInsights } from './utils/smartInsights';
import InsightsStrip from './components/InsightsStrip';
import AchievementsStrip from './components/AchievementsStrip';
import { launchConfetti } from './utils/celebration';
import MobileOverview from './components/MobileOverview';
import { CURRENCIES } from './data/demoData';
import { PERSONAS } from './data/personas';
import AmbientBackground from './components/AmbientBackground';
import { ScrollProgressBar } from './components/ScrollReveal';
import AnimatedNumber from './components/AnimatedNumber';
import CelebrationToast from './components/CelebrationToast';
import FlipCardDeck from './components/FlipCardDeck';
import FinanceScoreCard from './components/FinanceScoreCard';
import NetWorthPanel from './components/NetWorthPanel';
import BudgetPanel from './components/BudgetPanel';
import GoalsPanel from './components/GoalsPanel';
import BillsDebtsPanel from './components/BillsDebtsPanel';
import HabitsPanel from './components/HabitsPanel';
import NotFoundPage from './components/NotFoundPage';
import SmartCoachBar from './components/SmartCoachBar';

// Code-split LandingPage & modals so signed-in dashboard users never download them
const LandingPage = lazy(() => import('./components/LandingPage'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const OnboardingWizard = lazy(() => import('./components/OnboardingWizard'));
const QuickAddModal = lazy(() => import('./components/QuickAddModal'));
const CommandPalette = lazy(() => import('./components/CommandPalette'));
const LoansPage = lazy(() => import('./components/LoansPage'));
const SettingsPage = lazy(() => import('./components/SettingsPage'));
const LifeProfileModal = lazy(() => import('./components/LifeProfileModal'));
const TransitionModal = lazy(() => import('./components/TransitionModal'));
const AnalyticsPanel = lazy(() => import('./components/AnalyticsPanel'));
const SplitsPanel = lazy(() => import('./components/SplitsPanel'));
const MoneyLentPanel = lazy(() => import('./components/MoneyLentPanel'));
const RecurringPanel = lazy(() => import('./components/RecurringPanel'));
const ImportModal = lazy(() => import('./components/ImportModal'));
const EnvelopesPanel = lazy(() => import('./components/EnvelopesPanel'));
const InvestmentsPanel = lazy(() => import('./components/InvestmentsPanel'));
const CalendarPanel = lazy(() => import('./components/CalendarPanel'));
const CreditCardsPanel = lazy(() => import('./components/CreditCardsPanel'));
const TaxPlannerPanel = lazy(() => import('./components/TaxPlannerPanel'));
const ReceiptScannerModal = lazy(() => import('./components/ReceiptScannerModal'));
const SharedSpacesPanel = lazy(() => import('./components/SharedSpacesPanel'));
const SubscriptionsPanel = lazy(() => import('./components/SubscriptionsPanel'));
const WealthLabPanel = lazy(() => import('./components/WealthLabPanel'));

function TabLoadingFallback() {
  return (
    <div className="rounded-3xl glass-panel p-10 text-center space-y-2">
      <div className="inline-block w-8 h-8 rounded-xl bg-[#FFD84D] border-2 border-[#111111] animate-bounce" />
      <div className="font-display text-sm font-extrabold text-[#111111]">Loading workspace module...</div>
    </div>
  );
}

const ONBOARDING_STORAGE_KEY = 'spendwise_onboarded_v1';

const NAV_SECTIONS = [
  {
    title: 'Core',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'budget', label: 'Budget', icon: Wallet },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'Wealth',
    items: [
      { id: 'networth', label: 'Net Worth', icon: Landmark },
      { id: 'loans', label: 'Loans', icon: Banknote },
      { id: 'bills', label: 'Bills & Subs', icon: Receipt },
      { id: 'goals', label: 'Goals', icon: Target },
      { id: 'splits', label: 'Splits', icon: Users },
    ],
  },
  {
    title: 'Workspace',
    items: [{ id: 'settings', label: 'Settings', icon: Settings }],
  },
];

const ALL_ROUTE_TABS = [
  'overview', 'budget', 'analytics', 'calendar',
  'networth', 'investments', 'wealthlab',
  'loans', 'bills', 'subscriptions',
  'goals', 'splits', 'spaces', 'settings',
];

const TAB_PARENT = {
  calendar: 'analytics',
  investments: 'networth',
  wealthlab: 'networth',
  subscriptions: 'bills',
  spaces: 'splits',
};

const NAV_TABS = NAV_SECTIONS.flatMap((s) => s.items);

export default function App() {
  const {
    user,
    loading: authLoading,
    authError,
    authErrorCode,
    clearError,
    isFirebaseConfigured,
    webAuthnSupported,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    registerWithHardware,
    loginWithHardware,
    resetPassword,
    resendVerificationEmail,
    deleteAccount,
    logout,
  } = useAuth();

  const {
    state,
    syncStatus,
    syncError,
    forceSyncNow,
    isCloudMode,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addTransactionsBatch,
    transferBetweenAccounts,
    setEnvelope,
    deleteEnvelope,
    addSip,
    logSipContribution,
    deleteSip,
    addCreditCard,
    addCreditCardSpend,
    payCreditCardBill,
    deleteCreditCard,
    addSplit,
    toggleSplitSettled,
    deleteSplit,
    addLentLoan,
    recordLentPayment,
    deleteLentPayment,
    deleteLentLoan,
    addRecurring,
    toggleRecurring,
    deleteRecurring,
    runRecurringDue,
    addGoal,
    contributeGoal,
    deleteGoal,
    addBill,
    toggleBillPaid,
    deleteBill,
    addDebt,
    toggleDebtPaid,
    deleteDebt,
    recordLoanPayment,
    deleteLoanPayment,
    addAsset,
    deleteAsset,
    addHabit,
    toggleHabit,
    deleteHabit,
    updateSettings,
    switchPersona,
    resetDemoData,
    startFreshWorkspace,
    syncPrimaryRecurringIncome,
    restoreWorkspaceState,
  } = useDashboardData(user);

  const { privacyMode, togglePrivacy } = usePrivacy();
  const [activeTab, setActiveTab] = useState('overview');
  const [loansSubTab, setLoansSubTab] = useState('borrowed');
  const [quickDockOpen, setQuickDockOpen] = useState(false);
  const [quickAddTab, setQuickAddTab] = useState(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [appLockConfig, setAppLockConfig] = useState(() => readAppLockConfig());
  const [isAppLocked, setIsAppLocked] = useState(() => Boolean(readAppLockConfig()?.enabled));
  const [darkInk, setDarkInk] = useState(() => {
    try {
      return localStorage.getItem('spendwise_theme_v1') === 'dark';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState(null);

  const handleUpdateAppLock = (nextCfg) => {
    saveAppLockConfig(nextCfg);
    setAppLockConfig(nextCfg);
    if (!nextCfg?.enabled) setIsAppLocked(false);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark-ink', darkInk);
    syncStatusBar(darkInk);
    try {
      localStorage.setItem('spendwise_theme_v1', darkInk ? 'dark' : 'light');
    } catch {}
  }, [darkInk]);

  useEffect(() => {
    document.documentElement.classList.toggle('native-app', isNativeApp());
    hideSplashScreen();
    let cleanup = () => {};
    registerNativeLifecycle({
      onBack: () => {
        if (mobileNavOpen) {
          setMobileNavOpen(false);
          return true;
        }
        if (quickAddTab) {
          setQuickAddTab(null);
          return true;
        }
        if (cmdOpen) {
          setCmdOpen(false);
          return true;
        }
        if (activeTab !== 'overview') {
          setActiveTab('overview');
          return true;
        }
        return false;
      },
      onResume: () => {
        if (readAppLockConfig()?.enabled) {
          setIsAppLocked(true);
        }
      },
    }).then((fn) => {
      if (typeof fn === 'function') cleanup = fn;
    });
    return () => cleanup();
  }, [mobileNavOpen, quickAddTab, cmdOpen, activeTab]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const fireToast = (title, subtitle = '', icon = 'check', extra = null) => {
    const id = Date.now();
    const duration = extra?.duration || (extra?.actionLabel ? 5000 : 2600);
    setToast({
      id,
      title,
      subtitle,
      icon,
      actionLabel: extra?.actionLabel || null,
      onAction: extra?.onAction
        ? () => {
            extra.onAction();
            setToast(null);
          }
        : null,
    });
    if (icon === 'spark') {
      launchConfetti({ count: 30, sound: true });
    } else {
      triggerHaptic('light');
    }
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, duration);
  };

  // Celebratory action wrappers
  const handleAddTx = (tx) => {
    addTransaction(tx);
    trackEvent('log_transaction', { bucket: tx.bucket, category: tx.category });
    fireToast(
      tx.bucket === 'income' ? 'Income Logged!' : 'Entry Added!',
      `${tx.title} (${settings.currencySymbol}${Number(tx.amount).toLocaleString()})`,
      tx.bucket === 'income' || tx.bucket === 'savings' ? 'spark' : 'check'
    );
  };

  const handleUpdateTx = (id, updates) => {
    updateTransaction(id, updates);
    fireToast('Entry Updated!', `${updates.title} (${settings.currencySymbol}${Number(updates.amount).toLocaleString()})`, 'check');
  };

  const handleDeleteTx = (id) => {
    const deleted = (state.transactions || []).find((t) => t.id === id);
    deleteTransaction(id);
    if (deleted) {
      fireToast(
        'Entry Deleted',
        `${deleted.title} (${settings.currencySymbol}${Number(deleted.amount).toLocaleString()})`,
        'check',
        {
          actionLabel: 'Undo',
          duration: 5000,
          onAction: () => addTransaction(deleted),
        }
      );
    }
  };

  const handleContributeGoal = (id, delta) => {
    contributeGoal(id, delta);
    fireToast('Savings Jar Topped Up!', `+${settings.currencySymbol}${delta} added to your goal`, 'spark');
  };

  const handleToggleHabit = (id) => {
    const target = state.habits.find((h) => h.id === id);
    toggleHabit(id);
    if (target && !target.completedToday) {
      fireToast('Habit Streak +1!', target.name, 'spark');
    }
  };

  const handleToggleBill = (id) => {
    const target = state.bills.find((b) => b.id === id);
    toggleBillPaid(id);
    if (target && !target.paid) {
      fireToast('Bill Marked Paid!', `${target.name} paid on time`, 'check');
    }
  };

  const handleRecordLoanPayment = (debtId, payment) => {
    recordLoanPayment(debtId, payment);
    fireToast(
      'Loan Payment Recorded!',
      `-${settings.currencySymbol}${Number(payment.amount).toLocaleString()} off your balance`,
      'spark'
    );
  };

  const handleAddAsset = (asset) => {
    addAsset(asset);
    fireToast('Asset Added!', `${asset.name} (+${settings.currencySymbol}${Number(asset.value).toLocaleString()})`, 'spark');
  };

  const handleSmartExecute = (parsed) => {
    if (parsed.kind === 'habit') {
      addHabit(parsed.title);
      fireToast('Habit Added!', parsed.title, 'spark');
      return;
    }
    if (parsed.kind === 'goal') {
      addGoal({ name: parsed.title, target: parsed.amount, saved: 0, color: 'emerald' });
      fireToast('Savings Goal Created!', `${parsed.title} (${settings.currencySymbol}${parsed.amount.toLocaleString()})`, 'spark');
      return;
    }
    if (parsed.kind === 'transfer') {
      transferBetweenAccounts({
        fromId: parsed.fromId,
        toId: parsed.toId,
        amount: parsed.amount,
        note: parsed.note,
      });
      fireToast(
        'Transfer Complete!',
        `${settings.currencySymbol}${parsed.amount.toLocaleString()} moved: ${parsed.fromLabel} → ${parsed.toLabel}`,
        'spark'
      );
      return;
    }
    if (parsed.kind === 'bill') {
      addBill({
        name: parsed.title,
        amount: parsed.amount,
        dueDate: '5th of month',
        isSubscription: parsed.isSubscription,
      });
      fireToast('Bill Added!', `${parsed.title} (${settings.currencySymbol}${parsed.amount.toLocaleString()}/mo)`, 'check');
      return;
    }
    if (parsed.kind === 'lent_loan') {
      const r = parsed.rateUnit === 'monthly' ? parsed.interestRate / 100 : parsed.interestRate / 12 / 100;
      const n = 12;
      const factor = Math.pow(1 + r, n);
      const emi = r > 0 ? Math.round((parsed.principal * r * factor) / (factor - 1)) : Math.round(parsed.principal / n);
      addLentLoan({
        borrower: parsed.borrower,
        principal: parsed.principal,
        interestRate: parsed.interestRate,
        rateUnit: parsed.rateUnit,
        repaymentType: 'emi',
        tenureMonths: n,
        monthlyPayment: emi,
        dueDay: 5,
      });
      fireToast(
        'Lent Loan Tracked!',
        `${parsed.borrower} · ${settings.currencySymbol}${parsed.principal.toLocaleString()} @ ${parsed.interestRate}%`,
        'spark'
      );
      return;
    }
    if (parsed.kind === 'split_only') {
      addSplit({
        person: parsed.person,
        description: parsed.title,
        amount: parsed.amount,
        direction: parsed.direction,
      });
      fireToast('Split Recorded!', `${parsed.person} owes you ${settings.currencySymbol}${parsed.amount.toLocaleString()}`, 'check');
      return;
    }
    handleAddTx({
      title: parsed.title,
      amount: parsed.amount,
      bucket: parsed.bucket,
      category: parsed.category,
      accountId: parsed.accountId,
    });
    if (parsed.split) {
      addSplit({
        person: parsed.split.person,
        description: parsed.title,
        amount: parsed.split.amount,
        direction: parsed.split.direction,
      });
    }
  };
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState('register');
  const openAuthModal = (mode = 'register') => {
    setAuthInitialMode(mode === 'login' ? 'login' : 'register');
    setAuthModalOpen(true);
  };
  const [transitionModalOpen, setTransitionModalOpen] = useState(false);
  const [activeTransitionBanner, setActiveTransitionBanner] = useState(null);
  const parseRoute = () => {
    const pathname = window.location.pathname || '/';
    const hash = window.location.hash || '';
    const validTabIds = ALL_ROUTE_TABS;
    const validLandingAnchors = ['', '#', '#/', '#proof', '#bento', '#workspace', '#why-fair', '#personas', '#devices', '#stories', '#faq', '#contact'];
    const isGithubPagesRoot =
      window.location.hostname.endsWith('github.io') && /^\/[^/]+\/?$/.test(pathname);
    const isRootPath = pathname === '/' || pathname === '/index.html' || isGithubPagesRoot;

    if (!isRootPath) {
      return { view: 'notfound', tab: 'overview' };
    }
    if (hash === '#/dashboard' || hash === '#/dashboard/') {
      return { view: 'dashboard', tab: 'overview' };
    }
    if (hash.startsWith('#/dashboard/')) {
      const maybeTab = hash.replace('#/dashboard/', '').split('/')[0];
      if (validTabIds.includes(maybeTab)) {
        return { view: 'dashboard', tab: maybeTab };
      }
      return { view: 'notfound', tab: 'overview' };
    }
    if (validLandingAnchors.includes(hash)) {
      return { view: 'landing', tab: 'overview' };
    }
    return { view: 'notfound', tab: 'overview' };
  };

  const hasPersistedSession = () => {
    try {
      return (
        localStorage.getItem('spendwise_has_session_v1') === '1' ||
        Boolean(localStorage.getItem('spendwise_local_session_v1'))
      );
    } catch {
      return false;
    }
  };

  const isPhoneOrNativeDevice = () =>
    isNativeApp() || (typeof window !== 'undefined' && window.innerWidth < 768);

  const [view, setView] = useState(() => {
    const initial = parseRoute();
    if (initial.view === 'landing' && isPhoneOrNativeDevice() && hasPersistedSession()) {
      return 'dashboard';
    }
    return initial.view;
  });

  const navigateTo = (nextView, nextTab = null) => {
    setView(nextView);
    if (nextTab) setActiveTab(nextTab);
    const targetHash =
      nextView === 'dashboard'
        ? nextTab && nextTab !== 'overview'
          ? `#/dashboard/${nextTab}`
          : '#/dashboard'
        : '';
    const basePath = window.location.pathname || '/';
    const targetUrl = targetHash ? `${basePath}${targetHash}` : basePath;
    if (window.location.pathname + window.location.hash !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
  };

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    const basePath = window.location.pathname || '/';
    const targetUrl = tabId === 'overview' ? `${basePath}#/dashboard` : `${basePath}#/dashboard/${tabId}`;
    if (window.location.pathname + window.location.hash !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
  };

  useEffect(() => {
    initAnalytics();
    const initial = parseRoute();
    if (initial.view === 'landing' && isPhoneOrNativeDevice() && hasPersistedSession()) {
      setView('dashboard');
      setActiveTab('overview');
    } else {
      setView(initial.view);
      if (initial.view === 'dashboard') setActiveTab(initial.tab);
    }

    const onHashOrPop = () => {
      const next = parseRoute();
      setView(next.view);
      if (next.view === 'dashboard') setActiveTab(next.tab);
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  // Dynamic SEO page titles, meta description, and Google Analytics 4 pageview sync
  useEffect(() => {
    const TAB_META = {
      overview: { title: 'Dashboard Overview — SpendWise', desc: 'Your Habit Finance Score, 3D Wallet Flip Cards, Net Worth, and typo-tolerant Smart Quick Entry.' },
      analytics: { title: 'Analytics & Reports — SpendWise', desc: 'Interactive cashflow charts, category donut breakdown, biggest Want leak, and CSV/PDF export.' },
      calendar: { title: 'Financial Calendar — SpendWise', desc: 'Visual monthly calendar of salary days, loan EMIs, lent repayments, bills, and SIPs.' },
      budget: { title: 'Spending & Budget — SpendWise', desc: 'Track income, expenses, Needs/Wants/Savings ratios, and category budget envelopes.' },
      networth: { title: 'Net Worth & Emergency Fund — SpendWise', desc: 'Track bank accounts, liquid cash, investments, property, and risk-adjusted emergency runway.' },
      investments: { title: 'Investments, FDs & SIPs — SpendWise', desc: 'Track FDs, RDs, PPF, Gold, Stocks, and Mutual Fund SIPs with 1–25 year compounding projections.' },
      wealthlab: { title: 'FIRE & Live FX Lab — SpendWise', desc: 'Inflation-adjusted FIRE & ₹1 Crore timeline simulator plus live multi-currency exchange converter.' },
      loans: { title: 'Loans, EMIs & Money Lent — SpendWise', desc: 'Good vs. Bad Loan remarks, Snowball vs. Avalanche payoff simulator, and money lent with monthly interest.' },
      splits: { title: 'Splits & Money Lent — SpendWise', desc: 'Track friend splits, hostel shared expenses, and personal loans lent out with monthly interest.' },
      spaces: { title: 'Shared Roommate & Family Spaces — SpendWise', desc: 'Real-time shared expense spaces with invite codes and automatic who-owes-whom settlement.' },
      goals: { title: 'Goals & Habits — SpendWise', desc: 'Build savings jars and daily financial streaks that boost your Habit Finance Score.' },
      bills: { title: 'Bills, Credit Cards & Recurring — SpendWise', desc: '30% CIBIL credit card guard, recurring auto-transactions, and bill reminders.' },
      subscriptions: { title: 'Subscriptions Burn Tracker — SpendWise', desc: 'Track recurring subscriptions, total annual burn, and simulate yearly savings by pausing renewals.' },
      settings: { title: 'Settings & Life Profile — SpendWise', desc: 'Customize your life stage, currency, payday, dark mode, and cloud sync.' },
    };

    let pageTitle = 'SpendWise — Habit-First Finance, Net Worth & Goal Dashboard';
    let pageDesc =
      'Income-agnostic Habit Finance Score (0–100) that morphs around your life stage. Track budgets, Net Worth, Emergency Fund, Loans, FDs & SIPs.';
    let pagePath = '/';

    if (view === 'notfound') {
      pageTitle = '404 Page Not Found — SpendWise';
      pageDesc = 'The requested SpendWise page could not be found. Return to the Home page or Dashboard.';
      pagePath = '/404';
    } else if (view === 'dashboard') {
      const m = TAB_META[activeTab] || TAB_META.overview;
      pageTitle = m.title;
      pageDesc = m.desc;
      pagePath = activeTab === 'overview' ? '/dashboard' : `/dashboard/${activeTab}`;
    }

    document.title = pageTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', pageDesc);
    trackPageView(pagePath, pageTitle);
  }, [view, activeTab]);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingFreshMode, setOnboardingFreshMode] = useState(false);
  const [onboardingSeedProfile, setOnboardingSeedProfile] = useState(null);
  const [onboardingCurrency, setOnboardingCurrency] = useState(null);

  // On phones & native Android/iOS app, signed-in users skip the landing page straight to Dashboard
  useEffect(() => {
    if (!user || onboardingOpen || view !== 'landing') return;
    const isPhoneOrNative = isNativeApp() || (typeof window !== 'undefined' && window.innerWidth < 768);
    if (isPhoneOrNative) {
      navigateTo('dashboard');
    }
  }, [user, onboardingOpen, view]);

  const scoreData = useMemo(() => calculateFinanceScore(state), [state]);
  const netWorthData = useMemo(() => calculateNetWorthScore(state), [state]);
  const { settings } = state;
  const activeProfession = settings.lifeProfile?.profession || 'salaried';
  const activePersona = PERSONAS[activeProfession] || PERSONAS.salaried;

  const handleCurrencyChange = (code) => {
    const found = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
    updateSettings({
      currency: found.code,
      currencySymbol: found.symbol,
    });
  };

  const handleStartDemo = (presetProfession) => {
    setOnboardingFreshMode(false);
    setOnboardingCurrency(null);
    if (presetProfession && PERSONAS[presetProfession]) {
      setOnboardingSeedProfile({ ...PERSONAS[presetProfession].defaultProfile });
    } else {
      setOnboardingSeedProfile(settings.lifeProfile);
    }
    setOnboardingOpen(true);
  };

  const handleAuthSuccess = (isNewUser, chosenCurrencyCode, enteredName) => {
    if (isNewUser) {
      if (chosenCurrencyCode) {
        handleCurrencyChange(chosenCurrencyCode);
        setOnboardingCurrency(chosenCurrencyCode);
      }
      if (enteredName) {
        updateSettings({ profileName: enteredName });
      }
      // Immediately launch interactive onboarding questions in Fresh Workspace mode!
      setOnboardingFreshMode(true);
      setOnboardingSeedProfile({ ...PERSONAS.student.defaultProfile });
      setOnboardingOpen(true);
    } else {
      navigateTo('dashboard');
    }
  };

  const handleCompleteOnboarding = ({ lifeProfile, currency, currencySymbol, monthlyIncome, incomeDay, targets }) => {
    const visibleModules = {
      ...(PERSONAS[lifeProfile.profession]?.recommendedModules || {}),
      debts: Boolean(lifeProfile.hasLoans),
    };
    const safeDay = Math.min(28, Math.max(1, Number(incomeDay) || 1));

    if (onboardingFreshMode) {
      startFreshWorkspace({
        profileName: user?.displayName || settings.profileName || 'Member',
        lifeProfile,
        currency,
        currencySymbol,
        monthlyIncome: Number(monthlyIncome) || 0,
        incomeDay: safeDay,
        targets,
        visibleModules,
      });
    } else {
      switchPersona(lifeProfile.profession, true);
      updateSettings({
        lifeProfile,
        currency,
        currencySymbol,
        monthlyIncome: Number(monthlyIncome) || 0,
        incomeDay: safeDay,
        targets,
        visibleModules,
      });
      if (Number(monthlyIncome) > 0) {
        syncPrimaryRecurringIncome(Number(monthlyIncome), safeDay, lifeProfile.profession);
      }
    }
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setOnboardingOpen(false);
    setOnboardingFreshMode(false);
    navigateTo('dashboard');
  };

  const handleSkipOnboarding = () => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setOnboardingOpen(false);
    setOnboardingFreshMode(false);
    navigateTo('dashboard');
  };

  const handleCloseOnboarding = () => {
    setOnboardingOpen(false);
    setOnboardingFreshMode(false);
  };

  const handleApplyTransition = ({ transition, afterProfile, afterTargets, addPrepItems }) => {
    updateSettings({
      lifeProfile: afterProfile,
      targets: afterTargets,
      visibleModules: {
        ...(PERSONAS[afterProfile.profession]?.recommendedModules || {}),
        debts: Boolean(afterProfile.hasLoans),
      },
    });
    if (addPrepItems) {
      if (transition.starterGoal) addGoal(transition.starterGoal);
      if (transition.starterHabit) addHabit(transition.starterHabit);
    }
    setActiveTransitionBanner(transition);
  };

  const handleSaveLifeProfile = ({ lifeProfile, targets, visibleModules, loadSample }) => {
    if (loadSample) {
      switchPersona(lifeProfile.profession, true);
      updateSettings({ lifeProfile, targets, visibleModules });
    } else {
      updateSettings({ lifeProfile, targets, visibleModules });
    }
  };

  if (isAppLocked && appLockConfig?.enabled) {
    return (
      <AppLockScreen
        config={appLockConfig}
        onUnlock={() => setIsAppLocked(false)}
      />
    );
  }

  if (view === 'notfound') {
    return (
      <NotFoundPage
        onGoHome={() => navigateTo('landing')}
        onGoDashboard={() => navigateTo('dashboard', 'overview')}
        onStartDemo={() => {
          navigateTo('landing');
          handleStartDemo();
        }}
      />
    );
  }

  if (view === 'landing') {
    if (authLoading && isPhoneOrNativeDevice()) {
      return (
        <div className="min-h-[100dvh] bg-[#FFFDF5] flex flex-col items-center justify-center gap-3">
          <img
            src="./icon.svg"
            alt="SpendWise"
            className="w-12 h-12 rounded-2xl shadow-[3px_3px_0px_#111111]"
          />
          <div className="w-5 h-5 rounded-full border-2 border-[#111111] border-t-transparent animate-spin" />
        </div>
      );
    }
    return (
      <Suspense
        fallback={
          <div className="min-h-[100dvh] bg-[#FFFDF5] flex items-center justify-center">
            <div className="w-6 h-6 rounded-full border-2 border-[#111111] border-t-transparent animate-spin" />
          </div>
        }
      >
        <LandingPage
          onStartDemo={handleStartDemo}
          onOpenDashboard={() => navigateTo('dashboard')}
          onOpenAuth={(mode) => openAuthModal(mode)}
          isFirebaseConfigured={isFirebaseConfigured}
          user={user}
          darkInk={darkInk}
          onToggleTheme={() => setDarkInk((v) => !v)}
        />

        <AuthModal
          key={authInitialMode}
          isOpen={authModalOpen}
          initialMode={authInitialMode}
          onClose={() => setAuthModalOpen(false)}
          isFirebaseConfigured={isFirebaseConfigured}
          webAuthnSupported={webAuthnSupported}
          authError={authError}
          authErrorCode={authErrorCode}
          clearError={clearError}
          onLoginEmail={loginWithEmail}
          onRegisterEmail={registerWithEmail}
          onLoginGoogle={loginWithGoogle}
          onRegisterHardware={registerWithHardware}
          onLoginHardware={loginWithHardware}
          onResetPassword={resetPassword}
          onAuthSuccess={handleAuthSuccess}
        />

        <OnboardingWizard
          key={`${onboardingSeedProfile?.profession || 'default'}-${onboardingFreshMode}-${onboardingCurrency || settings.currency}`}
          isOpen={onboardingOpen}
          freshMode={onboardingFreshMode}
          initialProfile={onboardingSeedProfile || settings.lifeProfile}
          initialCurrency={onboardingCurrency || settings.currency}
          onComplete={handleCompleteOnboarding}
          onSkip={handleSkipOnboarding}
          onClose={handleCloseOnboarding}
        />
      </Suspense>
    );
  }

  return (
    <div className="relative min-h-screen w-full max-w-[100vw] overflow-x-clip text-[#111111] flex">
      <ScrollProgressBar />
      <AmbientBackground />

      {/* Fixed Desktop Sidebar — Neo-Brutalist Cream & Ink (hidden on phones/tablets) */}
      <aside className="hidden lg:flex relative z-30 w-64 shrink-0 border-r-2 border-[#111111] bg-[#FFFDF5] flex-col justify-between sticky top-0 h-screen">
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center justify-between">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => navigateTo('landing')}
              title="Back to Landing Page"
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <img
                src="./icon.svg"
                alt="SpendWise logo"
                className="w-10 h-10 rounded-xl shadow-[3px_3px_0px_#111111] shrink-0"
              />
              <div>
                <div className="font-display text-base font-extrabold tracking-tight text-[#111111]">
                  SpendWise
                </div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F6BFF]">
                  Fintech Pop
                </div>
              </div>
            </motion.button>

            <button
              type="button"
              onClick={() => navigateTo('landing')}
              title="Landing Page"
              className="p-1.5 rounded-lg border-2 border-[#111111] bg-white text-[#111111] hover:bg-[#FFD84D] shadow-[2px_2px_0px_#111111] transition cursor-pointer"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>

          {/* Grouped Workspace Navigation with Live Count Badges */}
          <nav className="space-y-4">
            {NAV_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-1">
                <div className="px-2.5 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#666666]">
                  {section.title}
                </div>
                {section.items.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id || TAB_PARENT[activeTab] === tab.id;
                  const badgeCount =
                    tab.id === 'loans'
                      ? state.debts.length + (state.lentLoans || []).length
                      : tab.id === 'splits'
                      ? (state.splits || []).filter((s) => !s.settled).length
                      : tab.id === 'bills'
                      ? state.bills.filter((b) => !b.paid).length
                      : 0;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleSelectTab(tab.id)}
                      className={`relative w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
                        active ? 'text-[#111111]' : 'text-[#333333] hover:text-[#111111] hover:bg-[#FFF3B0]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebarActiveNav"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111]"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 text-[#111111] shrink-0" />
                        <span className="truncate">{tab.label}</span>
                      </span>
                      {badgeCount > 0 && (
                        <span
                          className={`relative z-10 rounded-full border border-[#111111] px-1.5 py-0.2 text-[10px] font-extrabold shrink-0 ${
                            active ? 'bg-[#111111] text-[#FFD84D]' : 'bg-[#FFD84D] text-[#111111]'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Account Details Card */}
        <div className="p-4 border-t-2 border-[#111111] bg-[#FFF9E6]">
          {user ? (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-white border-2 border-[#111111] p-2.5 shadow-[3px_3px_0px_#111111]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#00D67D] border-2 border-[#111111] flex items-center justify-center font-display text-xs font-extrabold text-[#111111] shrink-0">
                    {(user.displayName || user.email || 'U').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#111111] truncate">
                      {user.displayName || settings.profileName || 'Member'}
                    </div>
                    <div className="text-[10px] font-medium text-[#555555] truncate">
                      {user.email}
                    </div>
                  </div>
                </div>
                {(user.city || user.phone || user.authMethod) && (
                  <div className="mt-2 pt-2 border-t border-[#111111]/15 flex flex-wrap gap-1">
                    {user.city && (
                      <span className="rounded-md bg-[#FFF3B0] border border-[#111111] px-1.5 py-0.5 text-[9px] font-bold text-[#111111]">
                        {user.city}
                      </span>
                    )}
                    <span className="rounded-md bg-[#D1FAE5] border border-[#111111] px-1.5 py-0.5 text-[9px] font-bold text-[#111111]">
                      {settings.currency} ({settings.currencySymbol})
                    </span>
                  </div>
                )}
              </div>
              <button
                onClick={logout}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FFD84D] py-1.5 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#4F6BFF] hover:bg-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2 text-xs font-extrabold text-white transition cursor-pointer"
            >
              {isFirebaseConfigured ? <Cloud className="w-3.5 h-3.5 text-[#FFD84D]" /> : <CloudOff className="w-3.5 h-3.5 text-[#FFD84D]" />}
              Sign In / Start Fresh
            </button>
          )}
        </div>
      </aside>

      {/* Widescreen Main Workspace */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Top Command Header — Clean Page Title + Live KPIs */}
        <header className="sticky top-0 z-20 border-b-[1.5px] sm:border-b-2 border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-md safe-top-bar">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-11 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
            {/* Active Page Title + Mobile Drawer Button + Life Stage Pill */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setMobileNavOpen(true);
                }}
                aria-label="Open navigation menu"
                className="lg:hidden w-8 h-8 rounded-lg border-[1.5px] border-[#111111] bg-[#FFD84D] hover:bg-[#00D67D] shadow-[1.5px_1.5px_0px_#111111] flex items-center justify-center text-[#111111] shrink-0 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h1 className="font-display text-sm sm:text-lg font-extrabold text-[#111111] truncate">
                {NAV_TABS.find((t) => t.id === (TAB_PARENT[activeTab] || activeTab))?.label || 'Overview'}
              </h1>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] border border-[#111111] hover:bg-[#DCECE5] px-3 py-1 text-[11px] font-bold text-[#111111] transition cursor-pointer shrink-0"
              >
                <span>{activePersona.label}</span>
                <span className="text-[#444444] font-normal">· Edit</span>
              </button>
            </div>

            {/* Always-Visible Neo-Brutalist Live KPI Pills + Ctrl+K Search + Theme + Quick Add */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                title="Global Search & Commands (Ctrl+K)"
                className="hidden sm:inline-flex items-center gap-2 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FFF3B0] shadow-[2px_2px_0px_#111111] px-3 py-1.5 text-xs font-extrabold text-[#111111] transition cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[#4F6BFF]" />
                <span className="hidden xl:inline text-[#555555]">Search...</span>
                <kbd className="rounded bg-[#FFF9E6] border border-[#111111] px-1.5 py-0.2 text-[10px] font-extrabold">
                  Ctrl K
                </kbd>
              </button>
              <button
                type="button"
                onClick={togglePrivacy}
                title={privacyMode ? 'Show ₹ Balances' : 'Privacy Mode — Hide ₹ Balances'}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl border-[1.5px] sm:border-2 border-[#111111] shadow-[1.5px_1.5px_0px_#111111] sm:shadow-[2px_2px_0px_#111111] flex items-center justify-center transition cursor-pointer ${
                  privacyMode
                    ? 'bg-[#FF6B35] text-white'
                    : 'bg-white hover:bg-[#D1FAE5] text-[#111111]'
                }`}
              >
                {privacyMode ? <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setDarkInk((v) => !v)}
                title={darkInk ? 'Switch to Fintech Pop Light' : 'Switch to Midnight Ink Dark'}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl border-[1.5px] sm:border-2 border-[#111111] bg-[#FFD84D] hover:bg-[#00D67D] shadow-[1.5px_1.5px_0px_#111111] sm:shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] transition cursor-pointer"
              >
                {darkInk ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
              <div className="hidden lg:flex items-center gap-2 rounded-xl bg-[#D1FAE5] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-1.5 text-xs">
                <span className="font-bold text-[#111111]/75">Habit</span>
                <span className="font-display font-extrabold text-[#111111]">
                  <AnimatedNumber value={scoreData.total} />/100
                </span>
              </div>
              <div className="hidden xl:flex items-center gap-2 rounded-xl bg-[#FFF3B0] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-1.5 text-xs">
                <span className="font-bold text-[#111111]/75">Net Worth</span>
                <span className="font-display font-extrabold text-[#111111]">
                  {netWorthData.netWorth < 0 ? '-' : ''}
                  {settings.currencySymbol}
                  <AnimatedNumber value={Math.abs(netWorthData.netWorth)} />
                </span>
              </div>
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                aria-label="Quick Add"
                onClick={() => setQuickAddTab('expense')}
                className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl border-[1.5px] sm:border-2 border-[#111111] bg-[#4F6BFF] hover:bg-[#111111] text-white shadow-[1.5px_1.5px_0px_#111111] sm:shadow-[2px_2px_0px_#111111] px-2 sm:px-3 h-8 sm:h-auto sm:py-1.5 text-xs font-extrabold transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#FFD84D]" />
                <span className="hidden sm:inline">Quick Add</span>
              </motion.button>
              <button
                type="button"
                onClick={() => setTransitionModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FFD84D] shadow-[2px_2px_0px_#111111] px-3 py-1.5 text-xs font-extrabold text-[#111111] transition cursor-pointer"
              >
                <GitCompareArrows className="w-3.5 h-3.5 text-[#111111]" />
                <span className="hidden lg:inline">Transition</span>
              </button>
            </div>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 pt-3 pb-20 md:py-6 space-y-4 md:space-y-6">
          <AnimatePresence>
            {activeTransitionBanner && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="rounded-2xl border border-[#111111] bg-[#D1FAE5] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 text-xs text-[#111111]">
                  <GitCompareArrows className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Transition Applied: {activeTransitionBanner.title}</strong> — Your Finance Score, Emergency Fund target, and categories have morphed while preserving all your data.
                  </span>
                </div>
                <button
                  onClick={() => setActiveTransitionBanner(null)}
                  className="text-xs font-bold text-[#111111] hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <Suspense fallback={<TabLoadingFallback />}>
            <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 18, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            >
              {activeTab === 'overview' && (
                <>
                  {/* Dedicated Native Mobile Fintech Dashboard (< md) */}
                  <MobileOverview
                    state={state}
                    scoreData={scoreData}
                    netWorthData={netWorthData}
                    user={user}
                    isCloudMode={isCloudMode}
                    syncStatus={syncStatus}
                    activePersona={activePersona}
                    onOpenQuickAdd={(q) => setQuickAddTab(q)}
                    onOpenScanner={() => setScannerOpen(true)}
                    onOpenProfileModal={() => setProfileModalOpen(true)}
                    onSelectTab={handleSelectTab}
                    onExecuteSmart={handleSmartExecute}
                  />

                  {/* Full Desktop & Tablet Command Studio (>= md) */}
                  <div className="hidden md:block space-y-6">
                  {/* Signature Neo-Brutalist Command Hero Banner */}
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                    className="rounded-3xl bg-white border-2 border-[#111111] p-5 sm:p-6 shadow-[6px_6px_0px_#111111] space-y-5"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
                            <Sparkles className="w-3 h-3" />
                            {activePersona.label} Mode
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold text-[#111111]">
                            <span className="relative flex h-2 w-2">
                              <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#00D67D]" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#111111]" />
                            </span>
                            {isCloudMode
                              ? syncStatus === 'syncing'
                                ? 'Syncing Cloud...'
                                : syncStatus === 'error'
                                ? 'Sync Issue'
                                : 'App & Web Synced'
                              : 'Local Mode'}
                          </span>
                          <span className="text-[11px] font-bold text-[#555555]">
                            {new Date().toLocaleDateString('en-IN', {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          {(() => {
                            const nowD = new Date();
                            const ym = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}`;
                            const dLeft = Math.max(1, new Date(nowD.getFullYear(), nowD.getMonth() + 1, 0).getDate() - nowD.getDate() + 1);
                            const incThisMo = (state.transactions || [])
                              .filter((t) => (t.bucket === 'income' || t.type === 'income') && String(t.date || '').startsWith(ym))
                              .reduce((s, t) => s + Math.max(0, Number(t.amount) || 0), 0);
                            const base = Number(settings.monthlyIncome) || incThisMo;
                            if (base <= 0) return null;
                            const wantPct = Number(scoreData?.benchmark?.targets?.want) || 25;
                            const spent = (state.transactions || [])
                              .filter((t) => t.bucket === 'want' && String(t.date || '').startsWith(ym))
                              .reduce((s, t) => s + Math.max(0, Number(t.amount) || 0), 0);
                            const safeDay = Math.max(0, Math.round(((base * wantPct) / 100 - spent) / dLeft));
                            return (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#DBEAFE] border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold text-[#111111] tabular-nums">
                                Safe Today: {settings.currencySymbol}{safeDay.toLocaleString('en-IN')}/day
                              </span>
                            );
                          })()}
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111111] mt-1.5 tracking-tight">
                          {new Date().getHours() < 12
                            ? 'Good Morning'
                            : new Date().getHours() < 17
                            ? 'Good Afternoon'
                            : 'Good Evening'}
                          , {user?.displayName || settings.profileName || 'Explorer'}
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setScannerOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD84D] hover:bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] transition cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5 text-[#111111]" />
                          Scan Receipt
                        </button>
                        <button
                          type="button"
                          onClick={() => setImportModalOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF9E6] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] transition cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#4F6BFF]" />
                          Import UPI / CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('calendar')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#00D67D] px-3.5 py-2 text-xs font-extrabold transition cursor-pointer"
                        >
                          <CalendarDays className="w-3.5 h-3.5 text-[#FFD84D]" />
                          Calendar
                        </button>
                      </div>
                    </div>

                    {/* 6 Vivid Color-Coded 1-Click Action Pills */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      {[
                        { label: '+ Income', quick: 'income', icon: Wallet, style: 'bg-[#D1FAE5] hover:bg-[#00D67D]' },
                        { label: '+ Expense', quick: 'expense', icon: Wallet, style: 'bg-[#FFE5D9] hover:bg-[#FF6B35] hover:text-white' },
                        { label: 'Transfer', quick: 'transfer', icon: ArrowLeftRight, style: 'bg-[#E9D5FF] hover:bg-[#C4B5FD]' },
                        { label: '+ Bank / Asset', quick: 'asset', icon: Landmark, style: 'bg-[#FFF3B0] hover:bg-[#FFD84D]' },
                        { label: '+ Loan / EMI', quick: 'loan', icon: Banknote, style: 'bg-[#DBEAFE] hover:bg-[#4F6BFF] hover:text-white' },
                        { label: '+ Goal / Habit', quick: 'goal', icon: Target, style: 'bg-[#FFF9E6] hover:bg-[#111111] hover:text-white' },
                      ].map((q, idx) => {
                        const Icon = q.icon;
                        return (
                          <motion.button
                            key={q.label}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.04 * idx, type: 'spring', stiffness: 320, damping: 24 }}
                            whileHover={{ y: -3, scale: 1.02 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setQuickAddTab(q.quick)}
                            className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#111111] ${q.style} px-3.5 py-2.5 text-xs font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] transition cursor-pointer`}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{q.label}</span>
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* 4-Tile Interactive Quick-Pulse Ribbon */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1 border-t-2 border-[#111111]/10">
                      {[
                        {
                          label: 'Habit Score',
                          tab: 'analytics',
                          bg: 'bg-[#D1FAE5]',
                          value: (
                            <>
                              <AnimatedNumber value={scoreData.total} />
                              <span className="text-xs font-bold opacity-70">/100</span>
                            </>
                          ),
                          sub:
                            typeof scoreData.grade === 'string'
                              ? scoreData.grade
                              : scoreData.grade?.label || 'Adaptive Rating',
                        },
                        {
                          label: 'Liquid Cash & Bank',
                          tab: 'networth',
                          bg: 'bg-[#FFF3B0]',
                          value: (
                            <>
                              {settings.currencySymbol}
                              <AnimatedNumber value={Math.round(netWorthData.liquidAssets || 0)} />
                            </>
                          ),
                          sub: `${(state.assets || []).filter((a) => a.type === 'bank' || a.type === 'cash').length} liquid account(s)`,
                        },
                        {
                          label: 'Net Worth',
                          tab: 'networth',
                          bg: 'bg-[#DBEAFE]',
                          value: (
                            <>
                              {netWorthData.netWorth < 0 ? '-' : ''}
                              {settings.currencySymbol}
                              <AnimatedNumber value={Math.abs(Math.round(netWorthData.netWorth || 0))} />
                            </>
                          ),
                          sub: `${(state.sips || []).length} investments tracked`,
                        },
                        {
                          label: 'Bills & Goals',
                          tab: 'bills',
                          bg: 'bg-[#FFE5D9]',
                          value: `${state.bills.filter((b) => !b.paid).length} due`,
                          sub: `${state.goals.length} active savings jar(s)`,
                        },
                      ].map((tile) => (
                        <button
                          key={tile.label}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            handleSelectTab(tile.tab);
                          }}
                          className={`group rounded-2xl ${tile.bg} border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:-translate-y-0.5 p-3 text-left transition cursor-pointer`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/75">
                            <span className="truncate">{tile.label}</span>
                            <ArrowUpRight className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </div>
                          <div className="font-display text-lg sm:text-xl font-extrabold text-[#111111] tabular-nums mt-0.5 truncate">
                            {tile.value}
                          </div>
                          <div className="text-[10px] font-bold text-[#111111]/70 truncate">
                            {tile.sub}
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>

                  {/* Smart Money Coach Live Insights */}
                  <InsightsStrip
                    insights={generateSmartInsights(state, scoreData, netWorthData)}
                    onNavigateTab={(tabId) => handleSelectTab(tabId)}
                    onOpenQuickAdd={(q) => setQuickAddTab(q)}
                  />

                  {/* Gamified Money Milestones & Badges */}
                  <AchievementsStrip
                    state={state}
                    scoreData={scoreData}
                    netWorthData={netWorthData}
                  />

                  <SmartCoachBar
                    assets={state.assets || []}
                    scoreData={scoreData}
                    netWorthData={netWorthData}
                    currencySymbol={settings.currencySymbol}
                    onExecuteParsed={handleSmartExecute}
                  />

                  <FlipCardDeck
                    state={state}
                    scoreData={scoreData}
                    netWorthData={netWorthData}
                    currencySymbol={settings.currencySymbol}
                  />
                  <FinanceScoreCard
                    scoreData={scoreData}
                    currencySymbol={settings.currencySymbol}
                    onOpenProfileModal={() => setProfileModalOpen(true)}
                  />
                  <NetWorthPanel
                    assets={state.assets || []}
                    netWorthData={netWorthData}
                    currencySymbol={settings.currencySymbol}
                    onAddAsset={handleAddAsset}
                    onDeleteAsset={deleteAsset}
                  />
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <div className="xl:col-span-7 space-y-6">
                      <BudgetPanel
                        transactions={state.transactions}
                        ratios={scoreData.ratios}
                        benchmark={scoreData.benchmark}
                        currencySymbol={settings.currencySymbol}
                        onAddTransaction={handleAddTx}
                        onDeleteTransaction={deleteTransaction}
                      />
                      <BillsDebtsPanel
                        bills={state.bills}
                        debts={state.debts}
                        benchmark={scoreData.benchmark}
                        currencySymbol={settings.currencySymbol}
                        onAddBill={addBill}
                        onToggleBill={handleToggleBill}
                        onDeleteBill={deleteBill}
                        onAddDebt={addDebt}
                        onToggleDebtPaid={toggleDebtPaid}
                        onDeleteDebt={deleteDebt}
                      />
                    </div>
                    <div className="xl:col-span-5 space-y-6">
                      <GoalsPanel
                        goals={state.goals}
                        benchmark={scoreData.benchmark}
                        currencySymbol={settings.currencySymbol}
                        onAddGoal={addGoal}
                        onContributeGoal={handleContributeGoal}
                        onDeleteGoal={deleteGoal}
                      />
                      <HabitsPanel
                        habits={state.habits}
                        onAddHabit={addHabit}
                        onToggleHabit={handleToggleHabit}
                        onDeleteHabit={deleteHabit}
                      />
                    </div>
                  </div>
                </div>
                </>
              )}

              {activeTab === 'budget' && (
                <div className="space-y-6">
                  <BudgetPanel
                    transactions={state.transactions}
                    ratios={scoreData.ratios}
                    benchmark={scoreData.benchmark}
                    currencySymbol={settings.currencySymbol}
                    onAddTransaction={handleAddTx}
                    onUpdateTransaction={handleUpdateTx}
                    onDeleteTransaction={handleDeleteTx}
                  />
                  <EnvelopesPanel
                    envelopes={state.envelopes || []}
                    transactions={state.transactions}
                    benchmark={scoreData.benchmark}
                    currencySymbol={settings.currencySymbol}
                    onSetEnvelope={(env) => {
                      setEnvelope(env);
                      fireToast('Budget Cap Set!', `${env.category}: ${settings.currencySymbol}${env.limit}/mo`, 'check');
                    }}
                    onDeleteEnvelope={deleteEnvelope}
                  />
                </div>
              )}

              {(activeTab === 'networth' || activeTab === 'investments' || activeTab === 'wealthlab') && (
                <div className="space-y-6">
                  <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#FFF9E6] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-1.5">
                    {[
                      { id: 'networth', label: 'Accounts & Runway' },
                      { id: 'investments', label: 'Investments & SIPs' },
                      { id: 'wealthlab', label: 'FIRE & Live FX' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectTab(sub.id)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                          activeTab === sub.id
                            ? 'bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]'
                            : 'text-[#444444] hover:text-[#111111]'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>

                  {activeTab === 'networth' && (
                    <>
                      <FlipCardDeck
                        state={state}
                        scoreData={scoreData}
                        netWorthData={netWorthData}
                        currencySymbol={settings.currencySymbol}
                      />
                      <NetWorthPanel
                        assets={state.assets || []}
                        netWorthData={netWorthData}
                        currencySymbol={settings.currencySymbol}
                        onAddAsset={handleAddAsset}
                        onDeleteAsset={deleteAsset}
                      />
                    </>
                  )}

                  {activeTab === 'investments' && (
                    <>
                      <InvestmentsPanel
                        sips={state.sips || []}
                        currencySymbol={settings.currencySymbol}
                        onAddSip={(s) => {
                          addSip(s);
                          fireToast('Investment Added!', s.name, 'spark');
                        }}
                        onLogSipContribution={(id) => {
                          logSipContribution(id);
                          fireToast('Deposit Logged!', 'Added to portfolio & synced with Main Account', 'spark');
                        }}
                        onDeleteSip={deleteSip}
                      />
                      {['salaried', 'freelancer', 'family', 'custom'].includes(activeProfession) && (
                        <TaxPlannerPanel state={state} currencySymbol={settings.currencySymbol} />
                      )}
                    </>
                  )}

                  {activeTab === 'wealthlab' && (
                    <WealthLabPanel
                      state={state}
                      netWorthData={netWorthData}
                      currencySymbol={settings.currencySymbol}
                      onAddTransaction={handleAddTx}
                    />
                  )}
                </div>
              )}

              {activeTab === 'goals' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <div className="xl:col-span-7">
                    <GoalsPanel
                      goals={state.goals}
                      benchmark={scoreData.benchmark}
                      currencySymbol={settings.currencySymbol}
                      onAddGoal={addGoal}
                      onContributeGoal={handleContributeGoal}
                      onDeleteGoal={deleteGoal}
                    />
                  </div>
                  <div className="xl:col-span-5">
                    <HabitsPanel
                      habits={state.habits}
                      onAddHabit={addHabit}
                      onToggleHabit={handleToggleHabit}
                      onDeleteHabit={deleteHabit}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'loans' && (
                <div className="space-y-5">
                  <div className="inline-grid grid-cols-2 gap-1.5 rounded-2xl bg-[#FFF9E6] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-1.5">
                    <button
                      type="button"
                      onClick={() => setLoansSubTab('borrowed')}
                      className={`rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                        loansSubTab === 'borrowed'
                          ? 'bg-[#111111] text-white'
                          : 'text-[#333333] hover:bg-[#FFD84D]'
                      }`}
                    >
                      Loans I Took ({state.debts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoansSubTab('lent')}
                      className={`rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                        loansSubTab === 'lent'
                          ? 'bg-[#00D67D] text-[#111111] border border-[#111111]'
                          : 'text-[#333333] hover:bg-[#FFD84D]'
                      }`}
                    >
                      Money I Lent Out ({(state.lentLoans || []).length})
                    </button>
                  </div>

                  {loansSubTab === 'borrowed' ? (
                    <LoansPage
                      debts={state.debts}
                      currencySymbol={settings.currencySymbol}
                      onAddDebt={addDebt}
                      onDeleteDebt={deleteDebt}
                      onRecordPayment={handleRecordLoanPayment}
                      onDeletePayment={deleteLoanPayment}
                    />
                  ) : (
                    <MoneyLentPanel
                      lentLoans={state.lentLoans || []}
                      currencySymbol={settings.currencySymbol}
                      onAddLentLoan={(l) => {
                        addLentLoan(l);
                        fireToast(
                          'Lent Loan Tracked!',
                          `${l.borrower} · ${settings.currencySymbol}${Number(l.principal).toLocaleString()} @ ${l.interestRate}%`,
                          'check'
                        );
                      }}
                      onRecordLentPayment={(loanId, payment) => {
                        recordLentPayment(loanId, payment);
                        fireToast(
                          'Repayment Received!',
                          `+${settings.currencySymbol}${Number(payment.amount).toLocaleString()} added to Main Account`,
                          'spark'
                        );
                      }}
                      onDeleteLentPayment={deleteLentPayment}
                      onDeleteLentLoan={deleteLentLoan}
                    />
                  )}
                </div>
              )}

              {(activeTab === 'analytics' || activeTab === 'calendar') && (
                <div className="space-y-6">
                  <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#FFF9E6] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-1.5">
                    {[
                      { id: 'analytics', label: 'Charts & PDF' },
                      { id: 'calendar', label: 'Financial Calendar' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectTab(sub.id)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                          activeTab === sub.id
                            ? 'bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]'
                            : 'text-[#444444] hover:text-[#111111]'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                  {activeTab === 'analytics' ? (
                    <AnalyticsPanel
                      state={state}
                      scoreData={scoreData}
                      netWorthData={netWorthData}
                      currencySymbol={settings.currencySymbol}
                      onOpenImport={() => setImportModalOpen(true)}
                    />
                  ) : (
                    <CalendarPanel state={state} currencySymbol={settings.currencySymbol} />
                  )}
                </div>
              )}

              {(activeTab === 'splits' || activeTab === 'spaces') && (
                <div className="space-y-6">
                  <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#FFF9E6] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-1.5">
                    {[
                      { id: 'splits', label: '1-to-1 Splits' },
                      { id: 'spaces', label: 'Shared Spaces' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectTab(sub.id)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                          activeTab === sub.id
                            ? 'bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]'
                            : 'text-[#444444] hover:text-[#111111]'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                  {activeTab === 'splits' ? (
                    <SplitsPanel
                      splits={state.splits || []}
                      currencySymbol={settings.currencySymbol}
                      onAddSplit={(s) => {
                        addSplit(s);
                        fireToast('Split Added!', `${s.person} · ${settings.currencySymbol}${s.amount}`, 'check');
                      }}
                      onToggleSplitSettled={(id, syncCash) => {
                        toggleSplitSettled(id, syncCash);
                        fireToast('Split Settled!', 'Synced straight into your Main Account', 'spark');
                      }}
                      onDeleteSplit={deleteSplit}
                    />
                  ) : (
                    <SharedSpacesPanel
                      user={user}
                      currencySymbol={settings.currencySymbol}
                      onToast={fireToast}
                    />
                  )}
                </div>
              )}

              {(activeTab === 'bills' || activeTab === 'subscriptions') && (
                <div className="space-y-6">
                  <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#FFF9E6] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] p-1.5">
                    {[
                      { id: 'bills', label: 'Bills, Cards & Recurring' },
                      { id: 'subscriptions', label: 'Subscriptions Burn' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectTab(sub.id)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                          activeTab === sub.id
                            ? 'bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]'
                            : 'text-[#444444] hover:text-[#111111]'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                  {activeTab === 'bills' ? (
                    <>
                      <CreditCardsPanel
                        creditCards={state.creditCards || []}
                        currencySymbol={settings.currencySymbol}
                        onAddCard={(c) => {
                          addCreditCard(c);
                          fireToast('Credit Card Added!', c.name, 'check');
                        }}
                        onAddSpend={(id, amt) => {
                          addCreditCardSpend(id, amt);
                          fireToast('Card Spend Logged!', `+${settings.currencySymbol}${amt.toLocaleString()}`, 'check');
                        }}
                        onPayBill={(id) => {
                          payCreditCardBill(id);
                          fireToast('Credit Card Bill Paid!', 'Deducted from Bank & utilization reset to 0%', 'spark');
                        }}
                        onDeleteCard={deleteCreditCard}
                      />
                      <RecurringPanel
                        recurring={state.recurring || []}
                        currencySymbol={settings.currencySymbol}
                        onAddRecurring={(r) => {
                          addRecurring(r);
                          fireToast('Recurring Rule Added!', `${r.title} (Day ${r.dayOfMonth})`, 'check');
                        }}
                        onToggleRecurring={toggleRecurring}
                        onDeleteRecurring={deleteRecurring}
                        onRunDueNow={() => {
                          const count = runRecurringDue();
                          if (count > 0) {
                            fireToast('Auto-Logged Due Entries!', `${count} recurring item${count > 1 ? 's' : ''} synced`, 'spark');
                          }
                        }}
                      />
                      <BillsDebtsPanel
                        bills={state.bills}
                        debts={state.debts}
                        benchmark={scoreData.benchmark}
                        currencySymbol={settings.currencySymbol}
                        onAddBill={addBill}
                        onToggleBill={handleToggleBill}
                        onDeleteBill={deleteBill}
                        onAddDebt={addDebt}
                        onToggleDebtPaid={toggleDebtPaid}
                        onDeleteDebt={deleteDebt}
                      />
                    </>
                  ) : (
                    <SubscriptionsPanel
                      user={user}
                      currencySymbol={settings.currencySymbol}
                      onLogSubscription={(sub) => {
                        handleAddTx({
                          title: `${sub.name} Subscription`,
                          amount: sub.amount,
                          type: 'expense',
                          bucket: 'want',
                          category: 'Subscriptions',
                          date: new Date().toISOString().slice(0, 10),
                        });
                      }}
                    />
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <SettingsPage
                  state={state}
                  scoreData={scoreData}
                  user={user}
                  syncStatus={syncStatus}
                  syncError={syncError}
                  onForceSync={async () => {
                    const ok = await forceSyncNow();
                    fireToast(
                      ok ? 'Cloud Synced!' : 'Sync Failed',
                      ok ? 'Your App & Website data are now 100% in sync.' : 'Check Firebase Rules or internet connection.',
                      ok ? 'spark' : 'check'
                    );
                  }}
                  isFirebaseConfigured={isFirebaseConfigured}
                  appLockConfig={appLockConfig}
                  onUpdateAppLock={handleUpdateAppLock}
                  onLockNow={() => setIsAppLocked(true)}
                  onCurrencyChange={handleCurrencyChange}
                  onMonthlyIncomeChange={(val) =>
                    syncPrimaryRecurringIncome(val, settings.incomeDay || 1, activeProfession)
                  }
                  onIncomeDayChange={(day) =>
                    syncPrimaryRecurringIncome(settings.monthlyIncome || 0, day, activeProfession)
                  }
                  onOpenProfileModal={() => setProfileModalOpen(true)}
                  onOpenTransitionModal={() => setTransitionModalOpen(true)}
                  onReplayDemo={() => handleStartDemo()}
                  onStartFresh={startFreshWorkspace}
                  onResetDemoData={resetDemoData}
                  onRestoreBackup={(parsed) => {
                    restoreWorkspaceState(parsed);
                    fireToast('Backup Restored!', 'Your entire SpendWise workspace is back.', 'spark');
                  }}
                  onResendVerification={resendVerificationEmail}
                  onDeleteAccount={async (options) => {
                    await deleteAccount(options);
                    handleUpdateAppLock(null);
                    navigateTo('landing');
                    fireToast('Account Deleted', 'Your account and cloud data have been permanently removed.', 'check');
                  }}
                  onOpenAuth={() => setAuthModalOpen(true)}
                  onLogout={logout}
                />
              )}
            </motion.div>
          </AnimatePresence>
          </Suspense>
        </main>
      </div>

      {/* Mobile & Tablet Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-[#111111]/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 w-72 max-w-[85vw] h-full bg-[#FFFDF5] border-r-2 border-[#111111] flex flex-col justify-between overflow-hidden safe-area-pad"
            >
              <div className="p-4 space-y-5 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      navigateTo('landing');
                    }}
                    className="flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111]">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-display text-sm font-extrabold text-[#111111]">SpendWise</div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F6BFF]">
                        Mobile & Tablet
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close navigation"
                    className="w-8 h-8 rounded-xl border-2 border-[#111111] bg-white flex items-center justify-center text-[#111111] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <nav className="space-y-4">
                  {NAV_SECTIONS.map((section) => (
                    <div key={section.title} className="space-y-1">
                      <div className="px-2.5 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#666666]">
                        {section.title}
                      </div>
                      {section.items.map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              handleSelectTab(tab.id);
                              setMobileNavOpen(false);
                            }}
                            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition cursor-pointer ${
                              active
                                ? 'bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] text-[#111111]'
                                : 'text-[#333333] hover:bg-[#FFF3B0]'
                            }`}
                          >
                            <Icon className="w-4 h-4 text-[#111111] shrink-0" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </nav>
              </div>

              <div className="p-4 border-t-2 border-[#111111] bg-[#FFF9E6] space-y-2">
                {appLockConfig?.enabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      setIsAppLocked(true);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#FFD84D] border-2 border-[#111111] py-2 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Lock App
                  </button>
                )}
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#111111] bg-white py-2 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign out ({user.displayName || user.email?.split('@')[0]})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#4F6BFF] border-2 border-[#111111] py-2 text-xs font-extrabold text-white shadow-[2px_2px_0px_#111111] cursor-pointer"
                  >
                    Sign In / Start Fresh
                  </button>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Phone Bottom Tab Bar (< md) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t-[1.5px] border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-md px-2 pt-1 safe-bottom-bar"
      >
        <div className="grid grid-cols-5 gap-1 items-center max-w-md mx-auto">
          {[
            { id: 'overview', label: 'Home', icon: LayoutDashboard },
            { id: 'budget', label: 'Budget', icon: Wallet },
            { id: '__add__', label: 'Add', icon: Plus },
            { id: 'loans', label: 'Loans', icon: Banknote },
            { id: '__more__', label: 'More', icon: Menu },
          ].map((item) => {
            const Icon = item.icon;
            if (item.id === '__add__') {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    setQuickAddTab('expense');
                  }}
                  aria-label="Quick Add"
                  className="mx-auto -mt-3.5 w-10 h-10 rounded-xl bg-[#00D67D] border-[1.5px] border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                </button>
              );
            }
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  if (item.id === '__more__') setMobileNavOpen(true);
                  else handleSelectTab(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[9.5px] font-extrabold transition cursor-pointer ${
                  active ? 'bg-[#FFD84D] border-[1.5px] border-[#111111] text-[#111111]' : 'text-[#555555]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating + Quick Action Spring Dock (hidden on phones since Bottom Bar has +) */}
      <div className="hidden md:flex fixed bottom-6 right-6 z-40 flex-col items-end gap-2">
        <AnimatePresence>
          {quickDockOpen && (
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              className="rounded-2xl bg-white border border-[#111111] shadow-2xl p-2 space-y-1 min-w-[200px]"
            >
              {[
                { label: '+ Add Income', quick: 'income', icon: Wallet },
                { label: '+ Log Expense (Need/Want)', quick: 'expense', icon: Wallet },
                { label: 'Transfer Between Accounts', quick: 'transfer', icon: ArrowLeftRight },
                { label: 'Add Bank / Asset', quick: 'asset', icon: Landmark },
                { label: 'Add Loan / EMI', quick: 'loan', icon: Banknote },
                { label: 'Add Goal / Habit', quick: 'goal', icon: Target },
                { label: 'Scan Receipt Photo (OCR)', action: () => setScannerOpen(true), icon: Camera },
                { label: 'Import UPI SMS / CSV', action: () => setImportModalOpen(true), icon: Upload },
                { label: 'Life Transition', action: () => setTransitionModalOpen(true), icon: GitCompareArrows },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setQuickDockOpen(false);
                      if (item.action) item.action();
                      else setQuickAddTab(item.quick);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-[#111111] hover:bg-[#D1FAE5] hover:text-[#111111] transition cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#111111]" />
                    {item.label}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          type="button"
          onClick={() => setQuickDockOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-[#111111] hover:bg-[#4F6BFF] text-white px-4 py-3 text-xs font-extrabold shadow-xl shadow-[#111111]/30 cursor-pointer"
        >
          <motion.span animate={{ rotate: quickDockOpen ? 45 : 0 }} transition={{ duration: 0.2 }}>
            {quickDockOpen ? <X className="w-4 h-4 text-[#FFD84D]" /> : <Plus className="w-4 h-4 text-[#FFD84D]" />}
          </motion.span>
          Quick Log
        </motion.button>
      </div>

      {/* Micro-Celebration Toast & Lazy Modals */}
      <Suspense fallback={null}>
        <CommandPalette
          isOpen={cmdOpen}
          onClose={() => setCmdOpen(false)}
          state={state}
          navTabs={NAV_TABS}
          currencySymbol={settings.currencySymbol}
          onNavigateTab={(tabId) => setActiveTab(tabId)}
          onOpenQuickAdd={(q) => setQuickAddTab(q)}
          onOpenImport={() => setImportModalOpen(true)}
          onToggleTheme={() => setDarkInk((v) => !v)}
          onTogglePrivacy={togglePrivacy}
        />
        <ReceiptScannerModal
          isOpen={scannerOpen}
          currencySymbol={settings.currencySymbol}
          onClose={() => setScannerOpen(false)}
          onAddTransaction={handleAddTx}
          onAddSplit={(sp) => {
            addSplit(sp);
            fireToast('Receipt Split Added!', `${sp.person} · ${settings.currencySymbol}${sp.amount.toLocaleString()}`, 'spark');
          }}
        />
        <ImportModal
        isOpen={importModalOpen}
        currencySymbol={settings.currencySymbol}
        onClose={() => setImportModalOpen(false)}
        onImportBatch={(rows) => {
          addTransactionsBatch(rows);
          fireToast(
            `Imported ${rows.length} Entries!`,
            'Synced straight into Budget & Main Account',
            'spark'
          );
        }}
      />

      <CelebrationToast toast={toast} />

      <QuickAddModal
        key={quickAddTab || 'closed'}
        isOpen={Boolean(quickAddTab)}
        initialTab={quickAddTab || 'income'}
        benchmark={scoreData.benchmark}
        assets={state.assets || []}
        currencySymbol={settings.currencySymbol}
        onClose={() => setQuickAddTab(null)}
        onAddTransaction={handleAddTx}
        onTransferAccounts={(t) => {
          transferBetweenAccounts(t);
          fireToast('Transfer Complete!', `${settings.currencySymbol}${Number(t.amount).toLocaleString()} moved between accounts`, 'spark');
        }}
        onAddAsset={handleAddAsset}
        onAddDebt={(d) => {
          addDebt(d);
          fireToast('Loan Added!', `${d.name} (${settings.currencySymbol}${Number(d.total).toLocaleString()})`, 'check');
        }}
        onAddGoal={(g) => {
          addGoal(g);
          fireToast('Savings Jar Created!', g.name, 'spark');
        }}
        onAddHabit={(name) => {
          addHabit(name);
          fireToast('Habit Added!', name, 'spark');
        }}
      />

      {/* Modals */}
      <LifeProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        currentProfile={settings.lifeProfile}
        currentTargets={settings.targets}
        currentModules={settings.visibleModules}
        onSave={handleSaveLifeProfile}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        isFirebaseConfigured={isFirebaseConfigured}
        webAuthnSupported={webAuthnSupported}
        authError={authError}
        authErrorCode={authErrorCode}
        clearError={clearError}
        onLoginEmail={loginWithEmail}
        onRegisterEmail={registerWithEmail}
        onLoginGoogle={loginWithGoogle}
        onRegisterHardware={registerWithHardware}
        onLoginHardware={loginWithHardware}
        onResetPassword={resetPassword}
        onAuthSuccess={handleAuthSuccess}
      />

      <OnboardingWizard
        key={`${onboardingSeedProfile?.profession || 'dash'}-${onboardingFreshMode}-${onboardingCurrency || settings.currency}`}
        isOpen={onboardingOpen}
        freshMode={onboardingFreshMode}
        initialProfile={onboardingSeedProfile || settings.lifeProfile}
        initialCurrency={onboardingCurrency || settings.currency}
        onComplete={handleCompleteOnboarding}
        onSkip={handleSkipOnboarding}
      />

      <TransitionModal
        isOpen={transitionModalOpen}
        onClose={() => setTransitionModalOpen(false)}
        state={state}
        currencySymbol={settings.currencySymbol}
        onApplyTransition={handleApplyTransition}
      />
      </Suspense>
    </div>
  );
}
