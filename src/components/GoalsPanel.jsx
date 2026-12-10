import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PiggyBank, Plus, Trash2, ShieldCheck } from 'lucide-react';
import SpotlightCard from './SpotlightCard';

const JAR_COLORS = {
  emerald: 'bg-[#111111]',
  sky: 'bg-[#111111]',
  violet: 'bg-[#6B2B12]',
  amber: 'bg-[#FF6B35]',
};

export default function GoalsPanel({
  goals,
  benchmark,
  currencySymbol,
  onAddGoal,
  onContributeGoal,
  onDeleteGoal,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('');

  const isUnstable = benchmark.flags.incomeStability === 'unstable';

  const handleAdd = (e) => {
    e.preventDefault();
    if (!name.trim() || !target) return;
    onAddGoal({
      name: name.trim(),
      target: Number(target),
      saved: Number(saved) || 0,
      color: ['emerald', 'sky', 'violet', 'amber'][goals.length % 4],
    });
    setName('');
    setTarget('');
    setSaved('');
    setShowAdd(false);
  };

  return (
    <SpotlightCard className="p-5 space-y-4" delay={0.1}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[#111111] flex items-center gap-2">
            {isUnstable ? (
              <ShieldCheck className="w-4 h-4 text-[#111111]" />
            ) : (
              <PiggyBank className="w-4 h-4 text-[#111111]" />
            )}
            {isUnstable ? 'Runway, Tax & Goal Jars' : 'Savings Goal Jars'}
          </h3>
          <p className="text-xs text-[#444444] mt-0.5">
            {isUnstable
              ? 'Consistent buffer top-ups protect you during slow months'
              : 'Regular small additions boost your score as much as big ones'}
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl border border-[#111111] bg-[#FFF9E6] hover:bg-[#FFF3B0] px-2.5 py-1.5 text-xs font-bold text-[#111111] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#111111]" />
          New Jar
        </motion.button>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleAdd}
            className="overflow-hidden"
          >
            <div className="rounded-2xl glass-subpanel p-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                required
                placeholder={isUnstable ? 'e.g. Tax Reserve / Runway' : 'e.g. Emergency Cushion'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="sm:col-span-5 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <input
                type="number"
                required
                min="1"
                placeholder={`Target (${currencySymbol})`}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="sm:col-span-3 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <input
                type="number"
                min="0"
                placeholder="Saved"
                value={saved}
                onChange={(e) => setSaved(e.target.value)}
                className="sm:col-span-2 rounded-xl border border-[#111111] bg-white px-2.5 py-2 text-xs text-[#111111]"
              />
              <button
                type="submit"
                className="sm:col-span-2 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white text-xs font-bold py-2 cursor-pointer"
              >
                Create
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {goals.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#555555]">
            No savings jars yet. Create one to start tracking goal consistency.
          </p>
        ) : (
          goals.map((g) => {
            const pct = Math.min(100, Math.round(((Number(g.saved) || 0) / Math.max(1, Number(g.target) || 1)) * 100));
            const bar = JAR_COLORS[g.color] || JAR_COLORS.emerald;
            return (
              <motion.div
                key={g.id}
                whileHover={{ y: -2 }}
                className="rounded-2xl glass-subpanel p-4 group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#111111]">{g.name}</div>
                    <div className="text-xs text-[#444444] mt-0.5">
                      <span className="font-bold text-[#111111]">
                        {currencySymbol}
                        {Number(g.saved).toLocaleString()}
                      </span>{' '}
                      of {currencySymbol}
                      {Number(g.target).toLocaleString()} ({pct}%)
                    </div>
                  </div>
                  <button
                    onClick={() => onDeleteGoal(g.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#555555] hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                    title="Delete jar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="relative mt-2.5 h-2.5 w-full rounded-full bg-[#FFFDF5] border-2 border-[#111111] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                    className={`relative h-full rounded-full shimmer-bar ${bar}`}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#555555]">
                    Last added: {g.lastContributed || '—'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[100, 500].map((amt) => (
                      <motion.button
                        key={amt}
                        whileHover={{ y: -2, scale: 1.06 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => onContributeGoal(g.id, amt)}
                        className="rounded-lg bg-white hover:bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-2.5 py-0.5 text-[11px] font-extrabold text-[#111111] transition cursor-pointer"
                      >
                        +{currencySymbol}
                        {amt}
                      </motion.button>
                    ))}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </SpotlightCard>
  );
}
