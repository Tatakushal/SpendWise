import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Lock, Sparkles } from 'lucide-react';
import { computeAchievements } from '../utils/achievements';
import { launchConfetti } from '../utils/celebration';
import { triggerHaptic } from '../lib/nativeBridge';

const SEEN_BADGES_KEY = 'spendwise_seen_badges_v1';

export default function AchievementsStrip({ state, scoreData, netWorthData, compact = false }) {
  const { badges, unlockedCount, totalCount } = useMemo(
    () => computeAchievements(state, scoreData, netWorthData),
    [state, scoreData, netWorthData]
  );
  const [selectedId, setSelectedId] = useState(null);
  const initializedRef = useRef(false);

  // Celebrate automatically whenever the user unlocks a brand-new badge!
  useEffect(() => {
    const unlockedIds = badges.filter((b) => b.unlocked).map((b) => b.id);
    try {
      const savedRaw = localStorage.getItem(SEEN_BADGES_KEY);
      const seen = savedRaw ? new Set(JSON.parse(savedRaw)) : new Set();

      if (!initializedRef.current) {
        initializedRef.current = true;
        if (!savedRaw) {
          localStorage.setItem(SEEN_BADGES_KEY, JSON.stringify(unlockedIds));
          return;
        }
      }

      const newlyUnlocked = unlockedIds.filter((id) => !seen.has(id));
      if (newlyUnlocked.length > 0) {
        newlyUnlocked.forEach((id) => seen.add(id));
        localStorage.setItem(SEEN_BADGES_KEY, JSON.stringify([...seen]));
        launchConfetti({ count: 48, sound: true });
      }
    } catch {}
  }, [badges]);

  const selected = badges.find((b) => b.id === selectedId) || null;
  const pct = Math.round((unlockedCount / Math.max(1, totalCount)) * 100);

  return (
    <div
      className={
        compact
          ? 'space-y-1.5'
          : 'rounded-3xl bg-white border-2 border-[#111111] shadow-[5px_5px_0px_#111111] p-4 sm:p-5 space-y-3'
      }
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5">
          <Trophy className="w-3.5 h-3.5 text-[#FF6B35]" />
          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#111111]">
            Money Milestones
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-16 sm:w-24 h-2 rounded-full bg-[#FFF3B0] border border-[#111111] overflow-hidden">
            <div
              className="h-full bg-[#00D67D] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="rounded-full bg-[#FFD84D] border border-[#111111] px-2 py-0.5 text-[9.5px] font-extrabold text-[#111111] tabular-nums">
            {unlockedCount}/{totalCount}
          </span>
        </div>
      </div>

      <div className="flex gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-1 px-0.5">
        {badges.map((b) => {
          const isSelected = selectedId === b.id;
          return (
            <motion.button
              key={b.id}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setSelectedId(isSelected ? null : b.id);
                if (b.unlocked && !isSelected) {
                  launchConfetti({ count: 24, sound: false });
                }
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border-[1.5px] px-2.5 py-1.5 text-[10.5px] font-extrabold transition cursor-pointer ${
                b.unlocked
                  ? `${b.bg} border-[#111111] text-[#111111] shadow-[2px_2px_0px_#111111]`
                  : isSelected
                  ? 'bg-[#DBEAFE] border-[#4F6BFF] text-[#111111]'
                  : 'bg-[#FFFDF5] border-[#111111]/55 text-[#777777] border-dashed hover:border-[#111111]'
              } ${isSelected && b.unlocked ? 'outline-2 outline-[#4F6BFF] outline-offset-1' : ''}`}
            >
              <span className="text-xs leading-none" aria-hidden="true">
                {b.unlocked ? b.emoji : <Lock className="w-3 h-3 text-[#777777]" />}
              </span>
              <span>{b.title}</span>
            </motion.button>
          );
        })}
      </div>

      {selected && (
        <div className="rounded-xl bg-[#FFF9E6] border-[1.5px] border-[#111111] px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[#4F6BFF] shrink-0" />
            <span className="font-bold text-[#111111] truncate">
              <strong>{selected.title}:</strong> {selected.unlocked ? selected.doneText : selected.hint}
            </span>
          </div>
          <span
            className={`shrink-0 rounded-full border border-[#111111] px-2 py-0.5 text-[9px] font-extrabold uppercase ${
              selected.unlocked ? 'bg-[#00D67D] text-[#111111]' : 'bg-white text-[#555555]'
            }`}
          >
            {selected.unlocked ? 'Unlocked' : 'Locked'}
          </span>
        </div>
      )}
    </div>
  );
}
