import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  PlayCircle,
  Sun,
  Moon,
  Sparkles,
  Smartphone,
  ShieldCheck,
  Mic,
  Camera,
  Users,
  Lock,
  Landmark,
  ChevronRight,
} from 'lucide-react';
import { isNativeApp, triggerHaptic } from '../lib/nativeBridge';

const QUICK_MODES = [
  { id: 'student', label: 'Student', score: 92, split: '55% Needs · 25% Wants · 20% Save', bg: 'bg-[#D1FAE5]' },
  { id: 'salaried', label: 'Salaried', score: 94, split: '50% Needs · 25% Wants · 25% Save', bg: 'bg-[#DBEAFE]' },
  { id: 'freelancer', label: 'Freelance', score: 91, split: '45% Needs · 20% Wants · 35% Buffer', bg: 'bg-[#FFF3B0]' },
  { id: 'family', label: 'Family', score: 93, split: '60% Needs · 15% Wants · 25% Save', bg: 'bg-[#FFE5D9]' },
];

export default function MobileLandingPage({
  onStartDemo,
  onOpenDashboard,
  onOpenAuth,
  user,
  darkInk,
  onToggleTheme,
}) {
  const [slide, setSlide] = useState(0);
  const [selectedId, setSelectedId] = useState('student');
  const activeMode = QUICK_MODES.find((m) => m.id === selectedId) || QUICK_MODES[0];
  const runningNative = isNativeApp();

  const totalSlides = 3;
  const goSlide = (idx) => {
    triggerHaptic('light');
    setSlide((idx + totalSlides) % totalSlides);
  };

  return (
    <div className="md:hidden min-h-[100dvh] w-full max-w-[100vw] overflow-x-clip bg-[#FFFDF5] text-[#111111] flex flex-col justify-between">
      {/* 1. Native Mobile Top Bar */}
      <header className="px-4 pt-3 pb-2 flex items-center justify-between safe-top-bar">
        <div className="flex items-center gap-2.5">
          <img
            src="./icon.svg"
            alt="SpendWise logo"
            className="w-10 h-10 rounded-2xl shadow-[3px_3px_0px_#111111]"
          />
          <div>
            <div className="font-display text-base font-extrabold tracking-tight text-[#111111] leading-none">
              SpendWise
            </div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F6BFF] mt-0.5">
              Habit Finance · INR ₹
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onToggleTheme && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onToggleTheme();
              }}
              aria-label="Toggle Light or Dark mode"
              className="w-10 h-10 rounded-xl border-2 border-[#111111] bg-[#FFD84D] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] cursor-pointer"
            >
              {darkInk ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          {!user && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenAuth('login');
              }}
              className="h-10 rounded-xl border-2 border-[#111111] bg-white px-3.5 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* 2. Center Swipeable 3-Card Stage */}
      <main className="flex-1 px-4 py-3 flex flex-col justify-center gap-4 max-w-md mx-auto w-full">
        {/* Punchy Short Headline */}
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] border-2 border-[#111111] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
            <Sparkles className="w-3 h-3" />
            Starts at ₹0 · Zero Bank Logins
          </span>
          <h1 className="font-display text-[28px] font-extrabold tracking-tight text-[#111111] leading-[1.08]">
            Money clarity built for{' '}
            <span className="inline-block bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] rounded-xl px-2 py-0.5 mt-0.5">
              your phone.
            </span>
          </h1>
        </div>

        {/* Thumb-Swipeable Onboarding Card Deck */}
        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.22}
              onDragEnd={(_, info) => {
                if (info.offset.x < -45) goSlide(slide + 1);
                else if (info.offset.x > 45) goSlide(slide - 1);
              }}
              initial={{ opacity: 0, x: 24, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -24, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 340, damping: 28 }}
              className="touch-pan-y cursor-grab active:cursor-grabbing"
            >
              {slide === 0 && (
                <div className="rounded-3xl bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[6px_6px_0px_#111111] p-5 space-y-4 min-h-[238px] flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD84D]">
                        01 · Income-Agnostic Score
                      </div>
                      <div className="font-display text-4xl font-extrabold tabular-nums leading-tight mt-0.5">
                        {activeMode.score}
                        <span className="text-base text-[#FFD84D]">/100</span>
                      </div>
                    </div>
                    <span className={`rounded-xl ${activeMode.bg} text-[#111111] border-2 border-[#111111] px-2.5 py-1 text-[11px] font-extrabold`}>
                      {activeMode.label}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#111111] text-[#FFD84D] px-3 py-2 text-xs font-extrabold text-center">
                    {activeMode.split}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {QUICK_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setSelectedId(m.id);
                        }}
                        className={`rounded-xl border-2 border-[#111111] py-2 text-[10px] font-extrabold transition cursor-pointer ${
                          selectedId === m.id
                            ? 'bg-[#FFD84D] text-[#111111] shadow-[2px_2px_0px_#111111]'
                            : 'bg-white text-[#111111]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {slide === 1 && (
                <div className="rounded-3xl bg-[#D1FAE5] text-[#111111] border-2 border-[#111111] shadow-[6px_6px_0px_#111111] p-5 space-y-3.5 min-h-[238px] flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F6BFF]">
                      02 · Log in 2 Seconds
                    </div>
                    <h2 className="font-display text-xl font-extrabold text-[#111111] mt-1">
                      Speak, snap a bill, or paste UPI SMS
                    </h2>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5 rounded-2xl bg-white border-2 border-[#111111] p-3">
                      <div className="w-9 h-9 rounded-xl bg-[#FFD84D] border-2 border-[#111111] flex items-center justify-center shrink-0">
                        <Mic className="w-4 h-4 text-[#111111]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#111111]">“Swiggy 450 split Rohan”</div>
                        <div className="text-[10px] font-bold text-[#555555]">Voice & typo-tolerant auto-split</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-2xl bg-white border-2 border-[#111111] p-3">
                      <div className="w-9 h-9 rounded-xl bg-[#DBEAFE] border-2 border-[#111111] flex items-center justify-center shrink-0">
                        <Camera className="w-4 h-4 text-[#111111]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#111111]">On-Device Receipt OCR</div>
                        <div className="text-[10px] font-bold text-[#555555]">Snap any receipt — private & instant</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {slide === 2 && (
                <div className="rounded-3xl bg-[#FFF3B0] text-[#111111] border-2 border-[#111111] shadow-[6px_6px_0px_#111111] p-5 space-y-3.5 min-h-[238px] flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F6BFF]">
                      03 · Complete Mobile Vault
                    </div>
                    <h2 className="font-display text-xl font-extrabold text-[#111111] mt-1">
                      Synced live across Phone & Laptop
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { icon: Landmark, label: 'Banks, FDs & SIPs' },
                      { icon: Users, label: 'Roommate Spaces' },
                      { icon: Lock, label: 'PIN & Biometric Lock' },
                      { icon: ShieldCheck, label: '1-Tap ₹••••• Privacy' },
                    ].map((f) => {
                      const Icon = f.icon;
                      return (
                        <div
                          key={f.label}
                          className="flex items-center gap-2 rounded-xl bg-white border-2 border-[#111111] px-2.5 py-2.5 text-[11px] font-extrabold text-[#111111]"
                        >
                          <Icon className="w-3.5 h-3.5 text-[#4F6BFF] shrink-0" />
                          <span className="truncate">{f.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Swipe Dots + Next Pill */}
          <div className="mt-3 flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goSlide(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2.5 rounded-full border border-[#111111] transition-all cursor-pointer ${
                    slide === idx ? 'w-7 bg-[#00D67D]' : 'w-2.5 bg-white'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => goSlide(slide + 1)}
              className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#4F6BFF] cursor-pointer"
            >
              Swipe or tap next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>

      {/* 3. Sticky Thumb-Zone Bottom Action Sheet */}
      <footer className="px-4 pt-3 pb-4 border-t-2 border-[#111111] bg-white safe-bottom-bar">
        <div className="max-w-md mx-auto space-y-2.5">
          {user ? (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenDashboard();
              }}
              className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] text-sm font-extrabold text-[#111111] cursor-pointer"
            >
              Open My Dashboard
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          ) : (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenAuth('register');
              }}
              className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] text-sm font-extrabold text-[#111111] cursor-pointer"
            >
              Get Started Free (₹0)
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          )}

          <div className={`grid ${runningNative ? 'grid-cols-2' : 'grid-cols-3'} gap-2`}>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onStartDemo();
              }}
              className="h-11 inline-flex items-center justify-center gap-1 rounded-xl bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] text-xs font-extrabold cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5 text-[#FFD84D]" />
              Demo
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenDashboard();
              }}
              className="h-11 inline-flex items-center justify-center gap-1 rounded-xl bg-[#FFF9E6] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] text-xs font-extrabold cursor-pointer"
            >
              Dashboard
            </motion.button>
            {!runningNative && (
              <a
                href="https://github.com/Tatakushal/SpendWise/releases/latest/download/SpendWise.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 inline-flex items-center justify-center gap-1 rounded-xl bg-[#FFD84D] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] text-xs font-extrabold"
              >
                <Smartphone className="w-3.5 h-3.5" />
                APK
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
