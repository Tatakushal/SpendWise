import {
  GraduationCap,
  Laptop,
  Briefcase,
  Users,
  PauseCircle,
  HeartHandshake,
} from 'lucide-react';

export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'your.email@example.com';
export const REVIEWS_STORAGE_KEY = 'spendwise_real_reviews_v1';

export const MARQUEE_ITEMS = [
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

export const HERO_PERSONAS = [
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

export const SAMPLE_LOAN_TESTS = [
  { id: 'edu', name: 'Education Loan', purpose: 'education', interestRate: 8.5 },
  { id: 'work', name: 'Work Laptop EMI', purpose: 'business', interestRate: 9.5 },
  { id: 'car', name: 'Car Commute Loan', purpose: 'vehicle', interestRate: 11.0 },
  { id: 'cc', name: 'Credit Card Balance', purpose: 'credit_card', interestRate: 24.0 },
];

export const WORKSPACE_TOUR = [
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

export const FAQS = [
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
