import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  ArrowRight,
  GitCompareArrows,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { LIFE_TRANSITIONS } from '../data/transitions';
import { PERSONAS, computeFairBenchmark } from '../data/personas';
import { calculateEmergencyFund } from '../utils/emergencyFund';

export default function TransitionModal({
  isOpen,
  onClose,
  state,
  currencySymbol,
  onApplyTransition,
}) {
  const currentProfession = state.settings?.lifeProfile?.profession || 'salaried';

  const sortedTransitions = useMemo(() => {
    return [...LIFE_TRANSITIONS].sort((a, b) => {
      const aMatch = a.from === currentProfession ? 0 : 1;
      const bMatch = b.from === currentProfession ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [currentProfession]);

  const [selectedId, setSelectedId] = useState(sortedTransitions[0]?.id || LIFE_TRANSITIONS[0].id);
  const [addPrepItems, setAddPrepItems] = useState(true);

  const selected = useMemo(
    () => LIFE_TRANSITIONS.find((t) => t.id === selectedId) || sortedTransitions[0],
    [selectedId, sortedTransitions]
  );

  const comparison = useMemo(() => {
    const beforeProfile = state.settings?.lifeProfile || PERSONAS.salaried.defaultProfile;
    const afterProfile = { ...beforeProfile, ...selected.profilePatch };
    const beforeBench = computeFairBenchmark(beforeProfile);
    const afterBench = computeFairBenchmark(afterProfile);
    const beforeEf = calculateEmergencyFund(state);
    const afterState = {
      ...state,
      settings: {
        ...state.settings,
        lifeProfile: afterProfile,
        targets: afterBench.targets,
      },
    };
    const afterEf = calculateEmergencyFund(afterState);
    return { beforeBench, afterBench, beforeEf, afterEf, afterProfile };
  }, [state, selected]);

  if (!isOpen) return null;

  const handleApply = () => {
    onApplyTransition({
      transition: selected,
      afterProfile: comparison.afterProfile,
      afterTargets: comparison.afterBench.targets,
      addPrepItems,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/60 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="w-full max-w-4xl rounded-2xl sm:rounded-3xl bg-white text-[#111111] shadow-2xl border border-[#111111] overflow-hidden my-auto"
      >
        <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-[#111111] bg-[#FFF9E6] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-extrabold text-[#111111] flex items-center gap-2">
              <GitCompareArrows className="w-5 h-5 text-[#111111]" />
              Life Stage Transition Planner
            </h3>
            <p className="text-xs text-[#444444] mt-0.5">
              Morph your score, emergency fund target & categories smoothly as your life changes — keeping all your existing data.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#555555] hover:bg-[#FFF3B0] hover:text-[#111111] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 max-h-[75vh] overflow-y-auto">
          <div className="lg:col-span-5 p-5 border-b lg:border-b-0 lg:border-r border-[#111111] space-y-2.5 bg-[#FFF9E6]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#555555] mb-1">
              Choose a Transition
            </div>
            {sortedTransitions.map((tr) => {
              const active = tr.id === selected.id;
              const isRecommended = tr.from === currentProfession;
              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setSelectedId(tr.id)}
                  className={`w-full text-left rounded-2xl border p-3 transition cursor-pointer ${
                    active
                      ? 'border-[#111111] bg-[#D1FAE5] ring-1 ring-[#4F6BFF]'
                      : 'border-[#111111] bg-white hover:border-[#CFC8B9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#111111]">{tr.title}</span>
                    {isRecommended && (
                      <span className="shrink-0 rounded-full bg-[#111111] text-[#FFD84D] px-2 py-0.5 text-[10px] font-bold">
                        Matches You
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#444444] mt-1">{tr.subtitle}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 p-4 sm:p-6 space-y-4 sm:space-y-5 bg-white">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D1FAE5] border border-[#111111] px-2.5 py-0.5 text-[11px] font-bold text-[#111111]">
                <Sparkles className="w-3 h-3" />
                Before → After Parameter Morph
              </span>
              <h4 className="mt-1.5 font-display text-xl font-extrabold text-[#111111]">
                {selected.title}
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#111111] bg-[#FFF9E6] p-4 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#555555]">
                  Current ({comparison.beforeBench.persona.label})
                </div>
                <div className="text-sm font-bold text-[#111111]">
                  {comparison.beforeBench.targets.need}% Needs · {comparison.beforeBench.targets.want}% Wants · {comparison.beforeBench.targets.savings}% Save
                </div>
                <div className="text-xs text-[#444444] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#555555]" />
                  Emergency Fund: <strong className="text-[#111111]">{comparison.beforeEf.recommendedMonths} mo</strong> ({currencySymbol}{comparison.beforeEf.targetAmount.toLocaleString()})
                </div>
              </div>

              <div className="rounded-2xl border border-[#111111] bg-[#D1FAE5] p-4 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#111111]">
                  After Transition ({comparison.afterBench.persona.label})
                </div>
                <div className="text-sm font-bold text-[#111111]">
                  {comparison.afterBench.targets.need}% Needs · {comparison.afterBench.targets.want}% Wants · {comparison.afterBench.targets.savings}% Save
                </div>
                <div className="text-xs text-[#111111] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Emergency Fund: <strong>{comparison.afterEf.recommendedMonths} mo</strong> ({currencySymbol}{comparison.afterEf.targetAmount.toLocaleString()})
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#111111] bg-[#FFF9E6] p-4 space-y-2.5">
              <div className="text-xs font-bold text-[#111111]">Transition Action Plan</div>
              <ul className="space-y-2">
                {selected.checklist.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-[#333333] leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-[#111111] bg-[#FFF9E6] p-3 text-xs text-[#333333] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={addPrepItems}
                onChange={(e) => setAddPrepItems(e.target.checked)}
                className="mt-0.5 rounded border-[#CFC8B9] text-[#111111] focus:ring-[#4F6BFF]"
              />
              <span>
                Also add starter goal <strong className="text-[#111111]">"{selected.starterGoal.name}"</strong> & daily habit{' '}
                <strong className="text-[#111111]">"{selected.starterHabit.name}"</strong> to my dashboard (keeps all my existing data).
              </span>
            </label>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#111111] bg-[#FFF9E6] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-bold text-[#444444] hover:text-[#111111] hover:bg-[#FFF3B0] cursor-pointer"
          >
            Cancel
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer"
          >
            Apply Transition & Morph Dashboard
            <ArrowRight className="w-4 h-4 text-[#FFD84D]" />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
