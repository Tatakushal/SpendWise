import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  RotateCw,
  Wifi,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Scale,
  Landmark,
  TrendingUp,
} from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import { classifyLoan } from '../utils/loanClassifier';
import { usePrivacy } from '../context/PrivacyContext';

function FlipCard({ front, back, flipped, onToggle }) {
  const ref = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
      active: true,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, active: false });

  return (
    <div
      ref={ref}
      className="perspective-1200 h-[258px] w-full cursor-pointer select-none group"
      onClick={onToggle}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle();
        }
      }}
    >
      <motion.div
        animate={{
          rotateX: flipped ? 0 : tilt.rx,
          rotateY: flipped ? 180 : tilt.ry,
          y: tilt.active ? -4 : 0,
        }}
        transition={{ type: 'spring', stiffness: 250, damping: 22 }}
        className="relative w-full h-full preserve-3d"
      >
        <div className="absolute inset-0 backface-hidden rounded-2xl overflow-hidden border-2 border-[#111111] shadow-[6px_6px_0px_#111111]">
          {front}
        </div>
        <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl overflow-hidden border-2 border-[#111111] shadow-[6px_6px_0px_#111111]">
          {back}
        </div>
      </motion.div>
    </div>
  );
}

export default function FlipCardDeck({
  state,
  scoreData,
  netWorthData,
  currencySymbol,
}) {
  const { privacyMode, togglePrivacy } = usePrivacy();
  const [flippedMap, setFlippedMap] = useState({
    bank: false,
    score: false,
    networth: false,
  });
  const hideBalances = privacyMode;
  const setHideBalances = () => togglePrivacy();

  const toggleCard = (id) => {
    setFlippedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const anyFlipped = flippedMap.bank || flippedMap.score || flippedMap.networth;
  const flipAll = () => {
    const next = !anyFlipped;
    setFlippedMap({ bank: next, score: next, networth: next });
  };

  const liquidAssetsList = (state.assets || []).filter((a) => a.type === 'liquid' || a.type === 'bank');
  const debts = state.debts || [];
  const goodLoans = debts.filter((d) => classifyLoan(d).verdict === 'good').length;
  const badLoans = debts.filter((d) => classifyLoan(d).verdict === 'bad').length;
  const ef = netWorthData.emergencyFund;

  const mask = (val) => (hideBalances ? '••••••' : `${currencySymbol}${Math.abs(val).toLocaleString()}`);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD84D] border-2 border-[#111111] px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider text-[#111111]">
            <Sparkles className="w-3.5 h-3.5" />
            Interactive 3D Wallet Cards
          </span>
          <span className="text-xs font-semibold text-[#444444]">
            Hover to tilt · Click any card to flip 180°
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={flipAll}
            className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#111111] cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            {anyFlipped ? 'Show Fronts' : 'Flip All'}
          </button>

          <button
            type="button"
            onClick={() => setHideBalances((v) => !v)}
            className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#111111] cursor-pointer"
          >
            {hideBalances ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                Show Balances
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                Hide Balances
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3 Vivid Neo-Brutalist Cards: Mint Pop, Butter Yellow, Electric Cobalt */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CARD 1: MINT POP LIQUID BANK CARD */}
        <FlipCard
          flipped={flippedMap.bank}
          onToggle={() => toggleCard('bank')}
          front={
            <div className="relative h-full w-full p-5 flex flex-col justify-between bg-[#00D67D] text-[#111111]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-7 rounded-md bg-[#FFD84D] border-2 border-[#111111]" />
                  <Wifi className="w-4 h-4 rotate-90 text-[#111111]" />
                </div>
                <span className="rounded-lg bg-[#111111] text-[#FFD84D] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                  {scoreData.benchmark.persona.label}
                </span>
              </div>

              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#111111]/75">
                  Liquid Bank & Cash Balance
                </div>
                <div className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]">
                  {hideBalances ? (
                    '••••••'
                  ) : (
                    <>
                      {currencySymbol}
                      <AnimatedNumber value={netWorthData.liquidAssets} />
                    </>
                  )}
                </div>
                <div className="mt-1 text-xs font-bold text-[#111111]/85">
                  Covers <span className="underline decoration-2">{ef?.coveredMonths ?? 0} months</span> of survival costs
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-[#111111] pt-2.5 border-t-2 border-[#111111]">
                <span className="font-mono tracking-widest">•••• •••• •••• 4829</span>
                <span className="inline-flex items-center gap-1">
                  <RotateCw className="w-3 h-3" />
                  Flip
                </span>
              </div>
            </div>
          }
          back={
            <div className="h-full w-full flex flex-col justify-between bg-[#111111] text-white">
              <div className="mt-4 h-8 w-full bg-[#00D67D] text-[#111111] border-y-2 border-[#111111] flex items-center justify-between px-5 text-[10px] font-mono font-extrabold">
                <span>SPENDWISE LIQUID VAULT</span>
                <span>RUNWAY: {ef?.coveredMonths ?? 0} / {ef?.recommendedMonths ?? 3} MO</span>
              </div>

              <div className="px-5 py-2 space-y-2 flex-1 overflow-y-auto">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#00D67D]">
                  Bank & Cash Accounts ({liquidAssetsList.length})
                </div>
                {liquidAssetsList.length === 0 ? (
                  <p className="text-xs text-neutral-400">No liquid accounts added yet.</p>
                ) : (
                  liquidAssetsList.slice(0, 3).map((a) => (
                    <div key={a.id} className="flex items-center justify-between text-xs">
                      <span className="text-neutral-200 truncate pr-2">{a.name}</span>
                      <span className="font-extrabold text-[#FFD84D] shrink-0">{mask(a.value)}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="px-5 py-3 border-t border-white/15 flex items-center justify-between text-[11px] text-neutral-300">
                <span>Survival: <strong className="text-white">{mask(ef?.monthlySurvivalCost || 0)}/mo</strong></span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#00D67D]">
                  <RotateCw className="w-3 h-3" />
                  Front
                </span>
              </div>
            </div>
          }
        />

        {/* CARD 2: BUTTER YELLOW HABIT SCORE CARD */}
        <FlipCard
          flipped={flippedMap.score}
          onToggle={() => toggleCard('score')}
          front={
            <div className="relative h-full w-full p-5 flex flex-col justify-between bg-[#FFD84D] text-[#111111]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
                  <Scale className="w-3.5 h-3.5" />
                  Habit Score Card
                </span>
                <span className="rounded-lg bg-white border-2 border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold text-[#111111]">
                  {scoreData.grade.label}
                </span>
              </div>

              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-[#111111]/75">Income-Agnostic Rating</div>
                  <div className="mt-0.5 flex items-baseline gap-1">
                    <AnimatedNumber
                      value={scoreData.total}
                      className="font-display text-4xl sm:text-5xl font-extrabold text-[#111111]"
                    />
                    <span className="text-sm font-bold text-[#111111]/70">/100</span>
                  </div>
                </div>
                <div className="text-right text-[11px]">
                  <div className="font-bold text-[#111111]/70">Fair Split</div>
                  <div className="font-extrabold text-[#111111] bg-white border-2 border-[#111111] rounded-lg px-2 py-0.5 mt-0.5">
                    {scoreData.benchmark.targets.need}/{scoreData.benchmark.targets.want}/{scoreData.benchmark.targets.savings}%
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-[#111111] pt-2.5 border-t-2 border-[#111111]">
                <span>Tracked: <strong>{mask(scoreData.ratios.totalTracked)}</strong></span>
                <span className="inline-flex items-center gap-1">
                  <RotateCw className="w-3 h-3" />
                  Flip
                </span>
              </div>
            </div>
          }
          back={
            <div className="h-full w-full p-5 flex flex-col justify-between bg-[#111111] text-white">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD84D]">
                  4 Score Pillars
                </span>
                <span className="text-xs font-extrabold text-[#FFD84D]">{scoreData.total}/100</span>
              </div>

              <div className="space-y-1.5 my-1">
                {scoreData.pillars.map((p) => (
                  <div key={p.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-200 truncate pr-2">{p.label}</span>
                      <span className="font-extrabold text-white tabular-nums shrink-0">
                        {p.score}/{p.max}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FFD84D]"
                        style={{ width: `${p.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[11px] text-neutral-300">
                <span className="truncate pr-2 flex items-center gap-1 text-[#00D67D] font-bold">
                  <TrendingUp className="w-3 h-3 shrink-0" />
                  {scoreData.tips[0] ? `+${scoreData.tips[0].potentialGain} pts available` : 'All pillars strong'}
                </span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#FFD84D] shrink-0">
                  <RotateCw className="w-3 h-3" />
                  Front
                </span>
              </div>
            </div>
          }
        />

        {/* CARD 3: ELECTRIC COBALT NET WORTH SHIELD */}
        <FlipCard
          flipped={flippedMap.networth}
          onToggle={() => toggleCard('networth')}
          front={
            <div className="relative h-full w-full p-5 flex flex-col justify-between bg-[#4F6BFF] text-white">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                  <Landmark className="w-3.5 h-3.5" />
                  Net Worth Shield
                </span>
                <span className="rounded-lg bg-[#111111] text-[#00D67D] px-2.5 py-0.5 text-[10px] font-extrabold">
                  Score {netWorthData.score}/100
                </span>
              </div>

              <div>
                <div className="text-[11px] font-bold text-white/80">Total Net Worth (Assets − Loans)</div>
                <div className="mt-0.5 font-display text-3xl sm:text-4xl font-extrabold text-white">
                  {hideBalances ? (
                    '••••••'
                  ) : (
                    <>
                      {netWorthData.netWorth < 0 ? '-' : ''}
                      {currencySymbol}
                      <AnimatedNumber value={Math.abs(netWorthData.netWorth)} />
                    </>
                  )}
                </div>
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#FFD84D]" />
                      Emergency Fund
                    </span>
                    <span>{ef?.fundedPercent ?? 0}% funded</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#111111]/40 border border-[#111111] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#00D67D]"
                      style={{ width: `${ef?.fundedPercent ?? 0}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-white pt-2.5 border-t-2 border-[#111111]">
                <span>Target: <strong>{mask(ef?.targetAmount || 0)}</strong></span>
                <span className="inline-flex items-center gap-1 text-[#FFD84D]">
                  <RotateCw className="w-3 h-3" />
                  Flip
                </span>
              </div>
            </div>
          }
          back={
            <div className="h-full w-full p-5 flex flex-col justify-between bg-[#111111] text-white">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#C4B5FD]">
                  Assets vs. Liabilities
                </span>
                <span className="text-xs font-extrabold text-[#00D67D]">{netWorthData.tier.label}</span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-300">Liquid Cash</span>
                  <span className="font-extrabold text-[#00D67D]">{mask(netWorthData.liquidAssets)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-300">Investments</span>
                  <span className="font-extrabold text-[#FFD84D]">{mask(netWorthData.investmentAssets)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-300">Property / Valuables</span>
                  <span className="font-extrabold text-[#C4B5FD]">{mask(netWorthData.propertyAssets)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-white/15">
                  <span className="text-neutral-300">
                    Loans ({goodLoans} Good · {badLoans} Bad)
                  </span>
                  <span className="font-extrabold text-[#FF4D6D]">-{mask(netWorthData.totalLiabilities)}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[11px] text-neutral-300">
                <span>
                  EF Gap:{' '}
                  <strong className={ef?.gapAmount > 0 ? 'text-[#FFD84D]' : 'text-[#00D67D]'}>
                    {ef?.gapAmount > 0 ? mask(ef.gapAmount) : 'Fully Funded ✓'}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#C4B5FD]">
                  <RotateCw className="w-3 h-3" />
                  Front
                </span>
              </div>
            </div>
          }
        />
      </div>
    </section>
  );
}
