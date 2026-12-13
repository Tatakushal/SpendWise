import { motion } from 'framer-motion';
import { Sparkles, ArrowUpRight } from 'lucide-react';
import { triggerHaptic } from '../lib/nativeBridge';

const TONE_STYLES = {
  mint: 'bg-[#D1FAE5]',
  butter: 'bg-[#FFF3B0]',
  coral: 'bg-[#FFE5D9]',
  sky: 'bg-[#DBEAFE]',
  lilac: 'bg-[#E9D5FF]',
};

export default function InsightsStrip({ insights = [], onNavigateTab, onOpenQuickAdd }) {
  if (!insights.length) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#555555]">
          <Sparkles className="w-3.5 h-3.5 text-[#4F6BFF]" />
          Smart Money Coach · Live Insights
        </div>
      </div>
      <div className={`grid grid-cols-1 ${insights.length >= 3 ? 'md:grid-cols-3' : insights.length === 2 ? 'md:grid-cols-2' : ''} gap-3`}>
        {insights.map((item, idx) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05, type: 'spring', stiffness: 300, damping: 24 }}
            className={`rounded-2xl ${TONE_STYLES[item.tone] || 'bg-[#FFF9E6]'} border-2 border-[#111111] shadow-[4px_4px_0px_#111111] p-4 flex flex-col justify-between gap-3`}
          >
            <div className="space-y-1.5">
              <span className="inline-block rounded-full bg-white border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
                {item.badge}
              </span>
              <h3 className="font-display text-sm sm:text-base font-extrabold text-[#111111] leading-snug">
                {item.title}
              </h3>
              <p className="text-xs text-[#222222] font-medium leading-relaxed">
                {item.body}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  if (item.actionType === 'quick') onOpenQuickAdd?.(item.actionTarget);
                  else onNavigateTab?.(item.actionTarget);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white px-3 py-1.5 text-[11px] font-extrabold transition cursor-pointer"
              >
                {item.ctaLabel}
                <ArrowUpRight className="w-3 h-3 text-[#FFD84D]" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
