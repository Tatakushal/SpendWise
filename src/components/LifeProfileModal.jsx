import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Check, Sparkles, Users, Home, Briefcase, Landmark, Activity } from 'lucide-react';
import {
  PERSONAS,
  getHousingOptions,
  INCOME_STABILITY_OPTIONS,
  computeFairBenchmark,
} from '../data/personas';

export default function LifeProfileModal({
  isOpen,
  onClose,
  currentProfile,
  currentTargets,
  currentModules,
  onSave,
}) {
  const [profile, setProfile] = useState(() => ({ ...currentProfile }));
  const [customTargets, setCustomTargets] = useState(() => ({ ...currentTargets }));
  const [visibleModules, setVisibleModules] = useState(() => ({ ...currentModules }));
  const [loadSample, setLoadSample] = useState(false);

  if (!isOpen) return null;

  const preview = computeFairBenchmark(profile, customTargets, visibleModules);

  const handleSelectProfession = (profId) => {
    const p = PERSONAS[profId];
    setProfile({ ...p.defaultProfile });
    setCustomTargets({ ...p.baseTargets });
    setVisibleModules({ ...p.recommendedModules });
  };

  const handleSave = () => {
    onSave({
      lifeProfile: profile,
      targets: preview.targets,
      visibleModules: {
        ...visibleModules,
        debts: profile.hasLoans ? true : visibleModules.debts,
      },
      loadSample,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/60 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="w-full max-w-2xl rounded-2xl sm:rounded-3xl bg-white text-[#111111] shadow-2xl border border-[#111111] overflow-hidden my-auto"
      >
        <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b border-[#111111] bg-[#FFF9E6]">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#111111] flex items-center gap-2">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#111111] shrink-0" />
              <span className="truncate">Morph SpendWise Around Your Life</span>
            </h3>
            <p className="text-[11px] sm:text-xs text-[#444444] mt-0.5">
              Your Finance Score, Emergency Fund, categories, and modules adapt automatically.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close life profile"
            className="rounded-lg p-1.5 text-[#555555] hover:bg-[#FFF3B0] hover:text-[#111111] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 max-h-[76dvh] overflow-y-auto">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#444444] flex items-center gap-1.5 mb-2.5">
              <Briefcase className="w-3.5 h-3.5 text-[#111111]" />
              1. Profession / Life Stage
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.values(PERSONAS).map((p) => {
                const selected = profile.profession === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProfession(p.id)}
                    className={`text-left rounded-2xl border p-3 transition cursor-pointer ${
                      selected
                        ? 'border-[#111111] bg-[#D1FAE5] ring-1 ring-[#4F6BFF]'
                        : 'border-[#111111] hover:border-[#CFC8B9] bg-[#FFF9E6]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#111111]">{p.label}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white border border-[#111111] text-[#333333]">
                        {p.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#444444] mt-1">{p.tagline}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#444444] flex items-center gap-1.5 mb-2">
                <Activity className="w-3.5 h-3.5 text-[#111111]" />
                2. {profile.profession === 'student' ? 'Allowance / Funding' : 'Income Stability'}
              </label>
              <div className="space-y-2">
                {INCOME_STABILITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setProfile((prev) => ({ ...prev, incomeStability: opt.id }))}
                    className={`w-full text-left rounded-2xl border p-2.5 transition cursor-pointer ${
                      profile.incomeStability === opt.id
                        ? 'border-[#111111] bg-[#D1FAE5]'
                        : 'border-[#111111] hover:border-[#CFC8B9] bg-[#FFF9E6]'
                    }`}
                  >
                    <div className="text-sm font-bold text-[#111111]">{opt.label}</div>
                    <div className="text-[11px] text-[#444444]">{opt.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#444444] flex items-center gap-1.5 mb-2">
                <Home className="w-3.5 h-3.5 text-[#111111]" />
                3. Housing Situation
              </label>
              <div className="space-y-2">
                {getHousingOptions(profile.profession).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setProfile((prev) => ({ ...prev, housing: opt.id }))}
                    className={`w-full text-left rounded-2xl border p-2.5 transition cursor-pointer ${
                      profile.housing === opt.id
                        ? 'border-[#111111] bg-[#D1FAE5]'
                        : 'border-[#111111] hover:border-[#CFC8B9] bg-[#FFF9E6]'
                    }`}
                  >
                    <div className="text-sm font-bold text-[#111111]">{opt.label}</div>
                    <div className="text-[11px] text-[#444444]">{opt.hint}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={`grid grid-cols-1 ${profile.profession === 'student' ? '' : 'sm:grid-cols-2'} gap-4`}>
            {profile.profession !== 'student' && (
              <div className="rounded-2xl border border-[#111111] bg-[#FFF9E6] p-3.5 space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-[#444444] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#111111]" />
                  4. Household & Dependents
                </label>
                <div className="flex gap-2">
                  {['single', 'married'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setProfile((prev) => ({ ...prev, maritalStatus: status }))}
                      className={`flex-1 rounded-xl py-1.5 text-xs font-bold capitalize border transition cursor-pointer ${
                        profile.maritalStatus === status
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#333333] border-[#111111] hover:bg-[#FFF3B0]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <div className="text-xs font-bold text-[#111111]">People depending on you</div>
                    <div className="text-[11px] text-[#444444]">Kids, parents, or partner</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setProfile((prev) => ({
                          ...prev,
                          dependents: Math.max(0, (prev.dependents || 0) - 1),
                        }))
                      }
                      className="w-7 h-7 rounded-lg border border-[#111111] bg-white flex items-center justify-center font-bold text-[#111111] hover:bg-[#FFF3B0] cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-sm font-bold text-[#111111]">
                      {profile.dependents || 0}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setProfile((prev) => ({
                          ...prev,
                          dependents: Math.min(8, (prev.dependents || 0) + 1),
                        }))
                      }
                      className="w-7 h-7 rounded-lg border border-[#111111] bg-white flex items-center justify-center font-bold text-[#111111] hover:bg-[#FFF3B0] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#111111] bg-[#FFF9E6] p-3.5 space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-[#444444] flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-[#111111]" />
                {profile.profession === 'student' ? '4. Education / Active Loans' : '5. Active Loans / Debts / EMIs'}
              </label>
              <button
                type="button"
                onClick={() => setProfile((prev) => ({ ...prev, hasLoans: !prev.hasLoans }))}
                className={`w-full flex items-center justify-between rounded-xl border p-3 transition cursor-pointer ${
                  profile.hasLoans
                    ? 'border-[#111111] bg-[#D1FAE5]'
                    : 'border-[#111111] bg-white hover:bg-[#FFF3B0]'
                }`}
              >
                <div className="text-left">
                  <div className="text-sm font-bold text-[#111111]">
                    {profile.hasLoans ? 'Yes — Track Loans & EMIs' : 'No Active Loans'}
                  </div>
                  <div className="text-[11px] text-[#444444]">
                    Paying EMIs on time boosts your score
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center ${
                    profile.hasLoans ? 'bg-[#111111] text-[#FFD84D]' : 'border border-[#CFC8B9] bg-white'
                  }`}
                >
                  {profile.hasLoans && <Check className="w-3.5 h-3.5" />}
                </div>
              </button>

              {profile.profession === 'custom' && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {['need', 'want', 'savings'].map((k) => (
                    <div key={k}>
                      <span className="text-[10px] font-semibold uppercase text-[#444444]">{k} %</span>
                      <input
                        type="number"
                        min="5"
                        max="80"
                        value={customTargets[k]}
                        onChange={(e) =>
                          setCustomTargets((prev) => ({ ...prev, [k]: Number(e.target.value) }))
                        }
                        className="mt-0.5 w-full rounded-lg border border-[#111111] bg-white px-2 py-1 text-xs font-bold text-[#111111]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-[#111111] text-[#FFFDF5] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FFD84D]">
                Your Fair Formula Preview
              </span>
              <span className="text-sm font-extrabold text-white">
                {preview.targets.need}% Needs · {preview.targets.want}% Wants · {preview.targets.savings}%{' '}
                {profile.hasLoans ? 'Savings & Debt' : profile.incomeStability === 'unstable' ? 'Runway & Tax' : 'Savings'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#B7D3C2]">
              <span>Balance: {preview.weights.balance} pts</span>
              <span>·</span>
              <span>Goals/Runway: {preview.weights.goals} pts</span>
              <span>·</span>
              <span>Bills/Debt: {preview.weights.billsDebt} pts</span>
              <span>·</span>
              <span>Habits: {preview.weights.habits} pts</span>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#333333] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={loadSample}
              onChange={(e) => setLoadSample(e.target.checked)}
              className="rounded border-[#CFC8B9] text-[#111111] focus:ring-[#4F6BFF]"
            />
            Also load realistic sample transactions, goals & habits for <strong className="text-[#111111]">{PERSONAS[profile.profession]?.label}</strong>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#111111] bg-[#FFF9E6]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-bold text-[#444444] hover:text-[#111111] hover:bg-[#FFF3B0] cursor-pointer"
          >
            Cancel
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-[#111111] hover:bg-[#4F6BFF] px-5 py-2 text-sm font-bold text-white shadow-sm transition cursor-pointer"
          >
            Apply & Morph Dashboard
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
