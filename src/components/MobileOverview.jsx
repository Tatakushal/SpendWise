import { motion } from 'framer-motion';
import { Plus, Minus, Camera, ArrowLeftRight } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import SmartCoachBar from './SmartCoachBar';
import { triggerHaptic } from '../lib/nativeBridge';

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
  const displayName = (user?.displayName || settings.profileName || 'Guest').split(' ')[0];
  const recentTxs = (state.transactions || []).slice(0, 6);
  const gradeLabel =
    typeof scoreData.grade === 'string'
      ? scoreData.grade
      : scoreData.grade?.label || 'On Track';

  return (
    <div className="md:hidden space-y-3">
      {/* 1. Neat Cobalt Balance & Habit Card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        className="rounded-2xl bg-[#4F6BFF] text-white border-[1.5px] border-[#111111] shadow-[3px_3px_0px_#111111] p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#FFD84D]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#00D67D]" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#00D67D]" />
              </span>
              {isCloudMode
                ? syncStatus === 'syncing'
                  ? 'Syncing...'
                  : syncStatus === 'error'
                  ? 'Sync Issue'
                  : 'App & Web Synced'
                : 'Local Mode'}
            </div>
            <h2 className="font-display text-sm font-extrabold text-white truncate mt-0.5">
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

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/20 text-[10px] font-extrabold">
          <span className="text-white/90 tabular-nums">
            Net Worth: {netWorthData.netWorth < 0 ? '-' : ''}
            {sym}
            <AnimatedNumber value={Math.abs(Math.round(netWorthData.netWorth || 0))} />
          </span>
          <span className="text-[#FFD84D] truncate">{gradeLabel}</span>
        </div>
      </motion.div>

      {/* 2. Neat 4-Button Color-Coded Action Row */}
      <div className="grid grid-cols-4 gap-1.5">
        {[
          { label: 'Expense', icon: Minus, bg: 'bg-[#FFE5D9]', action: () => onOpenQuickAdd('expense') },
          { label: 'Income', icon: Plus, bg: 'bg-[#D1FAE5]', action: () => onOpenQuickAdd('income') },
          { label: 'Scan', icon: Camera, bg: 'bg-[#FFD84D]', action: onOpenScanner },
          { label: 'Transfer', icon: ArrowLeftRight, bg: 'bg-[#E9D5FF]', action: () => onOpenQuickAdd('transfer') },
        ].map((btn) => {
          const Icon = btn.icon;
          return (
            <motion.button
              key={btn.label}
              whileTap={{ scale: 0.94 }}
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

      {/* 3. Single-Line Smart Entry (Type or Speak) */}
      <SmartCoachBar
        compact
        assets={state.assets || []}
        scoreData={scoreData}
        netWorthData={netWorthData}
        currencySymbol={sym}
        onExecuteParsed={onExecuteSmart}
      />

      {/* 4. Neat Recent Activity Card */}
      <div className="rounded-2xl bg-white border-[1.5px] border-[#111111] shadow-[2.5px_2.5px_0px_#111111] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-extrabold text-[#111111]">Recent Activity</h3>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onSelectTab('budget');
            }}
            className="text-[10.5px] font-extrabold text-[#4F6BFF] cursor-pointer"
          >
            See All →
          </button>
        </div>

        {recentTxs.length === 0 ? (
          <div className="rounded-xl bg-[#FFF9E6] border border-dashed border-[#111111]/35 px-3 py-2.5 text-center text-[10.5px] text-[#555555]">
            Fresh ₹0 workspace — tap <strong>Expense</strong>, <strong>Income</strong>, or type above.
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
    </div>
  );
}
