import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import SpotlightCard from './SpotlightCard';

export default function HabitsPanel({ habits, onAddHabit, onToggleHabit, onDeleteHabit }) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddHabit({ name: name.trim(), category: 'finance' });
    setName('');
    setShowAdd(false);
  };

  const completedCount = habits.filter((h) => h.completedToday).length;

  return (
    <SpotlightCard className="p-5 space-y-4" delay={0.14}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[#111111] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FF6B35]" />
            Daily Mindful Habits
          </h3>
          <p className="text-xs text-[#444444] mt-0.5">
            {completedCount} of {habits.length} completed today · Small streaks drive big scores
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl border border-[#111111] bg-[#FFF9E6] hover:bg-[#FFF3B0] px-2.5 py-1.5 text-xs font-bold text-[#111111] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#111111]" />
          Add Habit
        </motion.button>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleAdd}
            className="overflow-hidden flex gap-2"
          >
            <input
              type="text"
              required
              placeholder="e.g. No impulse delivery today"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 rounded-xl border border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#111111] hover:bg-[#4F6BFF] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Add
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="space-y-2">
        {habits.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#555555]">
            Add 2–3 everyday money habits to build consistency.
          </p>
        ) : (
          habits.map((h) => (
            <motion.div
              key={h.id}
              layout
              whileTap={{ scale: 0.99 }}
              className={`rounded-2xl border p-3 flex items-center justify-between gap-3 transition group ${
                h.completedToday
                  ? 'border-[#111111] bg-[#D1FAE5]'
                  : 'border-[#111111] bg-[#FFF9E6] hover:border-[#111111]'
              }`}
            >
              <button
                onClick={() => onToggleHabit(h.id)}
                className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
              >
                {h.completedToday ? (
                  <motion.div
                    initial={{ scale: 0.4, rotate: -25 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 18 }}
                  >
                    <CheckCircle2 className="w-5 h-5 text-[#00A86B] shrink-0" />
                  </motion.div>
                ) : (
                  <motion.div whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.85 }}>
                    <Circle className="w-5 h-5 text-[#888888] hover:text-[#4F6BFF] shrink-0" />
                  </motion.div>
                )}
                <span
                  className={`text-sm font-semibold truncate ${
                    h.completedToday ? 'text-[#111111]' : 'text-[#222222]'
                  }`}
                >
                  {h.name}
                </span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFE5D9] border border-[#111111] px-2 py-0.5 text-[11px] font-bold text-[#9A3412]">
                  <Flame className="w-3 h-3" />
                  {h.streak}d
                </span>
                <button
                  onClick={() => onDeleteHabit(h.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#555555] hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </SpotlightCard>
  );
}
