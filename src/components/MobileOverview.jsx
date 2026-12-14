import { motion } from 'framer-motion';
import {
  Plus,
  Minus,
  Camera,
  ArrowLeftRight,
  ArrowUpRight,
  Sparkles,
  BarChart3,
  TrendingUp,
  Users,
  Repeat,
  Flame,
  CalendarDays,
  Receipt,
  Landmark,
  Share2,
} from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import SmartCoachBar from './SmartCoachBar';
import AchievementsStrip from './AchievementsStrip';
import { generateSmartInsights } from '../utils/smartInsights';
import { shareOrDownloadScoreCard } from '../utils/shareScoreCard';
import { triggerHaptic } from '../lib/nativeBridge';

const TONE_BG = {
  mint: 'bg-[#D1FAE5]',
  butter: 'bg-[#FFF3B0]',
  coral: 'bg-[#FFE5D9]',
  sky: 'bg-[#DBEAFE]',
  lilac: 'bg-[#E9D5FF]',
};

export default function MobileOverview({
  state,
  scoreData,
  netWorthData,
  user,
  isCloudMode,
  syncStatus,
  activePersona,
  onOpenQuickAdd,
  onOpenScanner,
  onOpenProfileModal,
  onSelectTab,
  onExecuteSmart,
}) {
  const { settings } = state;
  const sym = settings.currencySymbol || '₹';
  const greeting =
    new Date().getHours() < 12
      ? 'Good Morning'
      : new Date().getHours() < 17
      ? 'Good Afternoon'
      : 'Good Evening';
  const displayName = (user?.displayName || settings.profileName || 'Explorer').split(' ')[0];

  const insights = generateSmartInsights(state, scoreData, netWorthData);
  const recentTxs = (state.transactions || []).slice(0, 5);
  const unpaidBills = (state.bills || []).filter((b) => !b.paid).length;
  const gradeLabel =
    typeof scoreData.grade === 'string'
      ? scoreData.grade
      : scoreData.grade?.label || 'On Track';

  // Safe-to-Spend Today = remaining monthly Wants budget / days left in month
  const now = new Date();
  const thisYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const loggedIncomeThisMo = (state.transactions || [])
    .filter((t) => (t.bucket === 'income' || t.type === 'income') && String(t.date || '').startsWith(thisYm))
    .reduce((s, t) => s + Math.max(0, Number(t.amount) || 0), 0);
  const monthlyBase = Number(settings.monthlyIncome) || loggedIncomeThisMo;
  const wantsPct = Number(scoreData?.benchmark?.targets?.want) || 25;
  const wantsSpentThisMo = (state.transactions || [])
    .filter((t) => t.bucket === 'want' && String(t.date || '').startsWith(thisYm))
    .reduce((s, t) => s + Math.max(0, Number(t.amount) || 0), 0);
  const safeToday =
    monthlyBase > 0 ? Math.max(0, Math.round(((monthlyBase * wantsPct) / 100 - wantsSpentThisMo) / daysLeft)) : 0;

  return (
    <div className="md:hidden space-y-3">
      {/* 1. Native Mobile Cobalt Balance & Habit Hero Card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        className="rounded-2xl bg-[#4F6BFF] text-white border-[1.5px] border-[#111111] shadow-[3px_3px_0px_#111111] p-3 space-y-2.5"
      >
        {/* Top Greeting + Sync + Mode Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-wider text-[#FFD84D]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#00D67D]" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#00D67D]" />
              </span>
              {isCloudMode
                ? syncStatus === 'syncing'
                  ? 'Syncing Cloud...'
                  : syncStatus === 'error'
                  ? 'Sync Issue — Tap Settings'
                  : 'App & Web Synced'
                : 'Local Mode (Sign in to Sync)'}
            </div>
            <h2 className="font-display text-sm font-extrabold text-white truncate leading-tight mt-0.5">
              {greeting}, {displayName}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenProfileModal();
            }}
            className="rounded-lg bg-[#FFD84D] text-[#111111] border-[1.5px] border-[#111111] px-2 py-0.5 text-[9.5px] font-extrabold shrink-0 cursor-pointer"
          >
            {activePersona.label.split(' ')[0]} · Edit
          </button>
        </div>

        {/* Main Liquid Cash & Habit Score Focus */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onSelectTab('networth');
            }}
            className="rounded-xl bg-[#111111] border-[1.5px] border-[#111111] px-2.5 py-2 text-left cursor-pointer"
          >
            <div className="text-[9px] font-extrabold uppercase tracking-wider text-white/65">
              Liquid Cash
            </div>
            <div className="font-display text-base font-extrabold text-[#00D67D] tabular-nums leading-tight mt-0.5 truncate">
              {sym}
              <AnimatedNumber value={Math.round(netWorthData.liquidAssets || 0)} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onSelectTab('analytics');
            }}
            className="rounded-xl bg-white text-[#111111] border-[1.5px] border-[#111111] px-2.5 py-2 text-left cursor-pointer"
          >
            <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#555555]">
              Habit Score
            </div>
            <div className="font-display text-base font-extrabold text-[#111111] tabular-nums leading-tight mt-0.5 flex items-baseline gap-0.5">
              <AnimatedNumber value={scoreData.total} />
              <span className="text-[10px] font-bold text-[#555555]">/100</span>
            </div>
          </button>
        </div>

        {/* Bottom Strip: Net Worth + Safe Today + Share Card */}
        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/20 text-[10px] font-extrabold">
          <div className="flex items-center gap-2.5 truncate">
            <span className="text-white/90 tabular-nums">
              Net: {netWorthData.netWorth < 0 ? '-' : ''}
              {sym}
              <AnimatedNumber value={Math.abs(Math.round(netWorthData.netWorth || 0))} />
            </span>
            {safeToday > 0 ? (
              <span className="text-[#FFD84D] tabular-nums truncate">
                Safe/day: {sym}{safeToday.toLocaleString('en-IN')}
              </span>
            ) : (
              <span className="text-[#FFD84D] truncate">{gradeLabel}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              shareOrDownloadScoreCard({ scoreData, profileName: displayName });
            }}
            className="inline-flex items-center gap-1 rounded-md bg-[#00D67D] text-[#111111] border border-[#111111] px-2 py-0.5 text-[9.5px] font-extrabold shrink-0 cursor-pointer"
          >
            <Share2 className="w-2.5 h-2.5" />
            Share
          </button>
        </div>
      </motion.div>

      {/* 2. 4-Button Native Mobile Action Dock */}
      <div className="grid grid-cols-4 gap-1.5">
        {[
          { label: 'Expense', icon: Minus, bg: 'bg-[#FFE5D9]', action: () => onOpenQuickAdd('expense') },
          { label: 'Income', icon: Plus, bg: 'bg-[#D1FAE5]', action: () => onOpenQuickAdd('income') },
          { label: 'Scan Bill', icon: Camera, bg: 'bg-[#FFD84D]', action: onOpenScanner },
          { label: 'Transfer', icon: ArrowLeftRight, bg: 'bg-[#E9D5FF]', action: () => onOpenQuickAdd('transfer') },
        ].map((btn) => {
          const Icon = btn.icon;
          return (
            <motion.button
              key={btn.label}
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                btn.action();
              }}
              className={`rounded-xl ${btn.bg} border-[1.5px] border-[#111111] shadow-[2px_2px_0px_#111111] py-2 px-1 flex flex-col items-center justify-center gap-1 text-[#111111] cursor-pointer`}
            >
              <div className="w-6 h-6 rounded-lg bg-white border-[1.5px] border-[#111111] flex items-center justify-center">
                <Icon className="w-3.5 h-3.5 text-[#111111]" />
              </div>
              <span className="text-[9.5px] font-extrabold leading-none">{btn.label}</span>
            </motion.button>
          );
        })}
      </div>

      {/* 3. Compact Voice + Typo-Tolerant Smart Quick Entry */}
      <SmartCoachBar
        compact
        assets={state.assets || []}
        scoreData={scoreData}
        netWorthData={netWorthData}
        currencySymbol={sym}
        onExecuteParsed={onExecuteSmart}
      />

      {/* 3.5 Interactive Money Milestones & Badges */}
      <AchievementsStrip
        compact
        state={state}
        scoreData={scoreData}
        netWorthData={netWorthData}
      />

      {/* 4. Horizontally Swipeable Smart Money Coach Insights */}
      {insights.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="inline-flex items-center gap-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[#555555]">
              <Sparkles className="w-3 h-3 text-[#4F6BFF]" />
              Smart Coach · Swipe
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
            {insights.map((item) => (
              <div
                key={item.id}
                className={`snap-start shrink-0 w-[74vw] max-w-[255px] rounded-xl ${TONE_BG[item.tone] || 'bg-[#FFF9E6]'} border-[1.5px] border-[#111111] shadow-[2px_2px_0px_#111111] p-2.5 flex flex-col justify-between gap-2`}
              >
                <div className="space-y-1">
                  <span className="inline-block rounded-full bg-white border border-[#111111] px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase text-[#111111]">
                    {item.badge}
                  </span>
                  <div className="font-display text-xs font-extrabold text-[#111111] leading-snug">
                    {item.title}
                  </div>
                  <p className="text-[10.5px] font-medium text-[#222222] leading-snug line-clamp-2">
                    {item.body}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    if (item.actionType === 'quick') onOpenQuickAdd(item.actionTarget);
                    else onSelectTab(item.actionTarget);
                  }}
                  className="self-start inline-flex items-center gap-1 rounded-lg bg-[#111111] text-white px-2.5 py-1 text-[9.5px] font-extrabold cursor-pointer"
                >
                  {item.ctaLabel}
                  <ArrowUpRight className="w-2.5 h-2.5 text-[#FFD84D]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Recent Activity Feed (Clean Mobile Statement) */}
      <div className="rounded-2xl bg-white border-[1.5px] border-[#111111] shadow-[2.5px_2.5px_0px_#111111] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-extrabold text-[#111111]">Recent Activity</h3>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onSelectTab('budget');
            }}
            className="text-[10px] font-extrabold text-[#4F6BFF] cursor-pointer"
          >
            See All →
          </button>
        </div>

        {recentTxs.length === 0 ? (
          <div className="rounded-xl bg-[#FFF9E6] border border-dashed border-[#111111]/35 px-3 py-2.5 text-center">
            <div className="text-[11px] font-extrabold text-[#111111]">No entries yet</div>
          </div>
        ) : (
          <div className="divide-y divide-[#111111]/10">
            {recentTxs.map((tx) => {
              const isInc = tx.bucket === 'income' || tx.type === 'income';
              return (
                <div key={tx.id} className="py-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-extrabold text-[#111111] truncate">{tx.title}</div>
                    <div className="text-[9.5px] font-bold text-[#555555] truncate">
                      {tx.category || tx.bucket} · {tx.date}
                    </div>
                  </div>
                  <span
                    className={`font-display text-xs font-extrabold tabular-nums shrink-0 ${
                      isInc ? 'text-[#00A862]' : 'text-[#111111]'
                    }`}
                  >
                    {isInc ? '+' : '-'}
                    {sym}
                    {Math.round(Number(tx.amount) || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. Quick Explore Tools Grid (2x4 App Launcher) */}
      <div className="space-y-1.5">
        <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#555555] px-0.5">
          All Money Tools
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'networth', label: 'Banks & Net Worth', sub: `${(state.assets || []).length} accounts`, icon: Landmark, bg: 'bg-[#FFF3B0]' },
            { id: 'analytics', label: 'Analytics & PDF', sub: 'Charts & Report', icon: BarChart3, bg: 'bg-[#D1FAE5]' },
            { id: 'investments', label: 'FDs, Gold & SIPs', sub: `${(state.sips || []).length} tracked`, icon: TrendingUp, bg: 'bg-[#DBEAFE]' },
            { id: 'spaces', label: 'Shared Spaces', sub: 'Roommates & Family', icon: Users, bg: 'bg-[#E9D5FF]' },
            { id: 'subscriptions', label: 'Subscriptions', sub: 'Annual Burn', icon: Repeat, bg: 'bg-[#FFE5D9]' },
            { id: 'wealthlab', label: 'FIRE & Live FX', sub: '₹1Cr & Currency', icon: Flame, bg: 'bg-[#FFF9E6]' },
            { id: 'bills', label: 'Bills & Cards', sub: `${unpaidBills} due`, icon: Receipt, bg: 'bg-[#FCE7F3]' },
            { id: 'calendar', label: 'Calendar', sub: 'Paydays & EMIs', icon: CalendarDays, bg: 'bg-[#D1FAE5]' },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <motion.button
                key={tool.id}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onSelectTab(tool.id);
                }}
                className={`rounded-xl ${tool.bg} border-[1.5px] border-[#111111] shadow-[2px_2px_0px_#111111] p-2 text-left flex items-center gap-2 cursor-pointer`}
              >
                <div className="w-7 h-7 rounded-lg bg-white border-[1.5px] border-[#111111] flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5 text-[#111111]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-[#111111] truncate leading-tight">{tool.label}</div>
                  <div className="text-[9px] font-bold text-[#444444] truncate mt-0.5">{tool.sub}</div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
