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
import { launchConfetti } from './utils/celebration';
import MobileOverview from './components/MobileOverview';
import { CURRENCIES } from './data/demoData';
import { PERSONAS } from './data/personas';
import AmbientBackground from './components/AmbientBackground';
import { ScrollProgressBar } from './components/ScrollReveal';
import AnimatedNumber from './components/AnimatedNumber';
import CelebrationToast from './components/CelebrationToast';
import FinanceScoreCard from './components/FinanceScoreCard';
import SmartCoachBar from './components/SmartCoachBar';

// Code-split landing, modals & tabs so initial mobile bundle stays fast
const LandingPage = lazy(() => import('./components/LandingPage'));
const NotFoundPage = lazy(() => import('./components/NotFoundPage'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const OnboardingWizard = lazy(() => import('./components/OnboardingWizard'));
const QuickAddModal = lazy(() => import('./components/QuickAddModal'));
const CommandPalette = lazy(() => import('./components/CommandPalette'));
const FlipCardDeck = lazy(() => import('./components/FlipCardDeck'));
const NetWorthPanel = lazy(() => import('./components/NetWorthPanel'));
const BudgetPanel = lazy(() => import('./components/BudgetPanel'));
const GoalsPanel = lazy(() => import('./components/GoalsPanel'));
const BillsDebtsPanel = lazy(() => import('./components/BillsDebtsPanel'));
const HabitsPanel = lazy(() => import('./components/HabitsPanel'));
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
    title: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'budget', label: 'Budget', icon: Wallet },
      { id: 'networth', label: 'Net Worth', icon: Landmark },
      { id: 'loans', label: 'Loans', icon: Banknote },
      { id: 'goals', label: 'Goals', icon: Target },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ALL_ROUTE_TABS = [
  'overview', 'budget', 'networth', 'loans', 'goals', 'analytics', 'settings',
  'investments', 'wealthlab', 'splits', 'spaces', 'bills', 'subscriptions', 'calendar',
];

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
    isCloudMode,
    addTransaction,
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

  const fireToast = (title, subtitle = '', icon = 'check') => {
    const id = Date.now();
    setToast({ id, title, subtitle, icon });
    if (icon === 'spark') {
      launchConfetti({ count: 30, sound: true });
    } else {
      triggerHaptic('light');
    }
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 2600);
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
      <Suspense fallback={null}>
        <NotFoundPage
          onGoHome={() => navigateTo('landing')}
          onGoDashboard={() => navigateTo('dashboard', 'overview')}
          onStartDemo={() => {
            navigateTo('landing');
            handleStartDemo();
          }}
        />
      </Suspense>
    );
  }

  if (view === 'landing') {
    if (authLoading && isPhoneOrNativeDevice()) {
      return (
        <div className="min-h-[100dvh] bg-[#FAF9F5] flex flex-col items-center justify-center gap-3">
          <img
            src="./icon.svg"
            alt="SpendWise"
            className="w-12 h-12 rounded-2xl"
          />
          <div className="w-5 h-5 rounded-full border-2 border-[#111111] border-t-transparent animate-spin" />
        </div>
      );
    }
    return (
      <Suspense
        fallback={
          <div className="min-h-[100dvh] bg-[#FAF9F5] flex items-center justify-center">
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

      {/* Neat Fintech Pop Desktop Sidebar (7 focused tabs) */}
      <aside className="hidden lg:flex relative z-30 w-60 shrink-0 border-r-2 border-[#111111] bg-[#FFFDF5] flex-col justify-between sticky top-0 h-screen">
        <div className="p-4 space-y-5 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigateTo('landing')}
              title="Back to Landing Page"
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <img
                src="./icon.svg"
                alt="SpendWise logo"
                className="w-9 h-9 rounded-xl shadow-[2.5px_2.5px_0px_#111111] shrink-0"
              />
              <div>
                <div className="font-display text-sm font-extrabold tracking-tight text-[#111111]">
                  SpendWise
                </div>
                <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#4F6BFF]">
                  Fintech Pop
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('landing')}
              title="Landing Page"
              className="p-1.5 rounded-lg border-2 border-[#111111] bg-white text-[#111111] hover:bg-[#FFD84D] shadow-[2px_2px_0px_#111111] transition cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Focused 7-Tab Navigation */}
          <nav className="space-y-1">
            {NAV_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-1">
                {section.items.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleSelectTab(tab.id)}
                      className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
                        active
                          ? 'bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[2.5px_2.5px_0px_#111111]'
                          : 'text-[#333333] hover:text-[#111111] hover:bg-[#FFF3B0] border-2 border-transparent'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Account Details Card */}
        <div className="p-3.5 border-t-2 border-[#111111] bg-[#FFF9E6]">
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
        {/* Neat Fintech Pop Top Header */}
        <header className="sticky top-0 z-20 border-b-[1.5px] sm:border-b-2 border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-md safe-top-bar">
          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 h-12 sm:h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setMobileNavOpen(true);
                }}
                aria-label="Open navigation menu"
                className="lg:hidden w-8 h-8 rounded-lg border-[1.5px] border-[#111111] bg-[#FFD84D] shadow-[1.5px_1.5px_0px_#111111] flex items-center justify-center text-[#111111] shrink-0 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h1 className="font-display text-sm sm:text-base font-extrabold text-[#111111] truncate">
                {NAV_TABS.find((t) => t.id === activeTab)?.label || 'Overview'}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                title="Search (Ctrl+K)"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111111] bg-white hover:bg-[#FFF3B0] shadow-[2px_2px_0px_#111111] px-2.5 h-8 text-xs font-extrabold text-[#111111] transition cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[#4F6BFF]" />
                <span>Search</span>
              </button>
              <button
                type="button"
                onClick={togglePrivacy}
                title={privacyMode ? 'Show Balances' : 'Hide Balances'}
                className={`w-8 h-8 rounded-lg border-[1.5px] sm:border-2 border-[#111111] shadow-[1.5px_1.5px_0px_#111111] flex items-center justify-center transition cursor-pointer ${
                  privacyMode ? 'bg-[#FF6B35] text-white' : 'bg-white hover:bg-[#D1FAE5] text-[#111111]'
                }`}
              >
                {privacyMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setDarkInk((v) => !v)}
                title={darkInk ? 'Light mode' : 'Dark mode'}
                className="w-8 h-8 rounded-lg border-[1.5px] sm:border-2 border-[#111111] bg-[#FFD84D] hover:bg-[#00D67D] shadow-[1.5px_1.5px_0px_#111111] flex items-center justify-center text-[#111111] transition cursor-pointer"
              >
                {darkInk ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Quick Add"
                onClick={() => setQuickAddTab('expense')}
                className="inline-flex items-center gap-1 rounded-lg border-[1.5px] sm:border-2 border-[#111111] bg-[#4F6BFF] hover:bg-[#111111] text-white shadow-[1.5px_1.5px_0px_#111111] px-2.5 h-8 text-xs font-extrabold transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#FFD84D]" />
                <span className="hidden sm:inline">Add</span>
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

                  {/* Neat Fintech Pop Desktop Overview (>= md) — Essential Info Only */}
                  <div className="hidden md:block space-y-5">
                    <div className="rounded-3xl bg-white border-2 border-[#111111] shadow-[5px_5px_0px_#111111] p-5 space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-[11px] font-extrabold">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] border border-[#111111] px-2.5 py-0.5 text-[#111111]">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isCloudMode && syncStatus !== 'error' ? 'bg-[#00D67D]' : 'bg-[#FFD84D]'
                                }`}
                              />
                              {isCloudMode
                                ? syncStatus === 'syncing'
                                  ? 'Syncing...'
                                  : syncStatus === 'error'
                                  ? 'Sync Issue'
                                  : 'App & Web Synced'
                                : 'Local Mode'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setProfileModalOpen(true)}
                              className="rounded-full bg-[#FFD84D] border border-[#111111] px-2.5 py-0.5 text-[#111111] cursor-pointer"
                            >
                              {activePersona.label} · Edit
                            </button>
                          </div>
                          <h2 className="font-display text-2xl font-extrabold text-[#111111] mt-1.5">
                            {user?.displayName || settings.profileName || 'Welcome'}
                          </h2>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setQuickAddTab('expense')}
                            className="rounded-xl bg-[#FFE5D9] hover:bg-[#FF6B35] hover:text-white border-2 border-[#111111] shadow-[2.5px_2.5px_0px_#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] transition cursor-pointer"
                          >
                            + Expense
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuickAddTab('income')}
                            className="rounded-xl bg-[#D1FAE5] hover:bg-[#00D67D] border-2 border-[#111111] shadow-[2.5px_2.5px_0px_#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] transition cursor-pointer"
                          >
                            + Income
                          </button>
                          <button
                            type="button"
                            onClick={() => setScannerOpen(true)}
                            className="rounded-xl bg-[#FFD84D] hover:bg-[#00D67D] border-2 border-[#111111] shadow-[2.5px_2.5px_0px_#111111] px-3 py-2 text-xs font-extrabold text-[#111111] inline-flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            Scan
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 pt-2 border-t-2 border-[#111111]/10">
                        <button
                          type="button"
                          onClick={() => handleSelectTab('networth')}
                          className="text-left rounded-2xl bg-[#FFF3B0] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:-translate-y-0.5 p-3.5 transition cursor-pointer"
                        >
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/70">Liquid Cash</div>
                          <div className="font-display text-xl font-extrabold text-[#111111] tabular-nums mt-0.5">
                            {settings.currencySymbol}
                            <AnimatedNumber value={Math.round(netWorthData.liquidAssets || 0)} />
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectTab('networth')}
                          className="text-left rounded-2xl bg-[#DBEAFE] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:-translate-y-0.5 p-3.5 transition cursor-pointer"
                        >
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/70">Net Worth</div>
                          <div className="font-display text-xl font-extrabold text-[#111111] tabular-nums mt-0.5">
                            {netWorthData.netWorth < 0 ? '-' : ''}
                            {settings.currencySymbol}
                            <AnimatedNumber value={Math.abs(Math.round(netWorthData.netWorth || 0))} />
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectTab('analytics')}
                          className="text-left rounded-2xl bg-[#D1FAE5] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:-translate-y-0.5 p-3.5 transition cursor-pointer"
                        >
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/70">Habit Score</div>
                          <div className="font-display text-xl font-extrabold text-[#111111] tabular-nums mt-0.5">
                            <AnimatedNumber value={scoreData.total} />
                            <span className="text-xs font-bold text-[#111111]/60">/100</span>
                          </div>
                        </button>
                      </div>
                    </div>

                    <SmartCoachBar
                      compact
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
                    onDeleteTransaction={deleteTransaction}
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

              {activeTab === 'investments' && (
                <div className="space-y-6">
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
                </div>
              )}

              {activeTab === 'calendar' && (
                <CalendarPanel state={state} currencySymbol={settings.currencySymbol} />
              )}

              {activeTab === 'networth' && (
                <div className="space-y-6">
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
                  <NetWorthPanel
                    assets={state.assets || []}
                    netWorthData={netWorthData}
                    currencySymbol={settings.currencySymbol}
                    onAddAsset={handleAddAsset}
                    onDeleteAsset={deleteAsset}
                  />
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

              {activeTab === 'analytics' && (
                <AnalyticsPanel
                  state={state}
                  scoreData={scoreData}
                  netWorthData={netWorthData}
                  currencySymbol={settings.currencySymbol}
                  onOpenImport={() => setImportModalOpen(true)}
                />
              )}

              {(activeTab === 'splits' || activeTab === 'spaces') && (
                <div className="space-y-6">
                  <SharedSpacesPanel
                    user={user}
                    currencySymbol={settings.currencySymbol}
                    onToast={fireToast}
                  />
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
                </div>
              )}

              {(activeTab === 'bills' || activeTab === 'subscriptions') && (
                <div className="space-y-6">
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
                </div>
              )}

              {activeTab === 'wealthlab' && (
                <WealthLabPanel
                  state={state}
                  netWorthData={netWorthData}
                  currencySymbol={settings.currencySymbol}
                  onAddTransaction={handleAddTx}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsPage
                  state={state}
                  scoreData={scoreData}
                  user={user}
                  syncStatus={syncStatus}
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

      {/* Neat Fintech Pop Phone Bottom Tab Bar (< md) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t-[1.5px] border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-md px-2 pt-1 safe-bottom-bar"
      >
        <div className="grid grid-cols-5 gap-1 items-center max-w-md mx-auto">
          {[
            { id: 'overview', label: 'Home', icon: LayoutDashboard },
            { id: 'budget', label: 'Budget', icon: Wallet },
            { id: '__add__', label: 'Add', icon: Plus },
            { id: 'networth', label: 'Wallet', icon: Landmark },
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
                  className="mx-auto -mt-3 w-10 h-10 rounded-xl bg-[#00D67D] border-[1.5px] border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] cursor-pointer"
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
