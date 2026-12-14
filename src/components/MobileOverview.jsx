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
  const displayName = (user?.displayName || settings.profileName || 'Guest').split(' ')[0];
  const recentTxs = (state.transactions || []).slice(0, 6);

  return (
    <div className="md:hidden space-y-3.5">
      {/* 1. Minimal Balance Summary */}
      <div className="rounded-2xl bg-[#111111] text-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-white/60">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isCloudMode && syncStatus !== 'error' ? 'bg-[#00D67D]' : 'bg-[#FFD84D]'
              }`}
            />
            <span>
              {displayName} ·{' '}
              {isCloudMode
                ? syncStatus === 'syncing'
                  ? 'Syncing...'
                  : syncStatus === 'error'
                  ? 'Sync issue'
                  : 'Synced'
                : 'Local'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenProfileModal();
            }}
            className="text-[10px] font-semibold text-white/70 hover:text-white cursor-pointer"
          >
            {activePersona.label.split(' ')[0]}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onSelectTab('networth');
          }}
          className="block text-left w-full cursor-pointer"
        >
          <div className="text-[10px] font-medium text-white/55">Liquid Balance</div>
          <div className="font-display text-2xl font-bold tracking-tight text-white tabular-nums mt-0.5">
            {sym}
            <AnimatedNumber value={Math.round(netWorthData.liquidAssets || 0)} />
          </div>
        </button>

        <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/10 text-[11px]">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onSelectTab('networth');
            }}
            className="text-left cursor-pointer"
          >
            <div className="text-[9.5px] text-white/50">Net Worth</div>
            <div className="font-semibold text-white tabular-nums mt-0.5">
              {netWorthData.netWorth < 0 ? '-' : ''}
              {sym}
              <AnimatedNumber value={Math.abs(Math.round(netWorthData.netWorth || 0))} />
            </div>
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onSelectTab('analytics');
            }}
            className="text-left cursor-pointer"
          >
            <div className="text-[9.5px] text-white/50">Habit Score</div>
            <div className="font-semibold text-[#00D67D] tabular-nums mt-0.5">
              <AnimatedNumber value={scoreData.total} />
              <span className="text-white/45 font-normal">/100</span>
            </div>
          </button>
        </div>
      </div>

      {/* 2. Minimal 4-Action Row */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Expense', icon: Minus, action: () => onOpenQuickAdd('expense') },
          { label: 'Income', icon: Plus, action: () => onOpenQuickAdd('income') },
          { label: 'Scan', icon: Camera, action: onOpenScanner },
          { label: 'Transfer', icon: ArrowLeftRight, action: () => onOpenQuickAdd('transfer') },
        ].map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                btn.action();
              }}
              className="rounded-xl bg-white border border-[#E5E5E0] py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[#111111] active:scale-95 transition cursor-pointer"
            >
              <Icon className="w-4 h-4 text-[#111111]" />
              <span className="text-[10px] font-semibold text-[#333333]">{btn.label}</span>
            </button>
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

      {/* 4. Minimal Recent Activity */}
      <div className="rounded-2xl bg-white border border-[#E5E5E0] p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#111111]">Recent</h3>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onSelectTab('budget');
            }}
            className="text-[11px] font-medium text-[#4F6BFF] cursor-pointer"
          >
            All →
          </button>
        </div>

        {recentTxs.length === 0 ? (
          <p className="text-[11px] text-[#666666] py-3 text-center">
            No entries yet. Tap Expense, Income, or type above.
          </p>
        ) : (
          <div className="divide-y divide-[#F0F0EC]">
            {recentTxs.map((tx) => {
              const isInc = tx.bucket === 'income' || tx.type === 'income';
              return (
                <div key={tx.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#111111] truncate">{tx.title}</div>
                    <div className="text-[10px] text-[#777777] truncate">
                      {tx.category || tx.bucket} · {tx.date}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold tabular-nums shrink-0 ${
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
