import { useState } from 'react';
import { motion } from 'framer-motion';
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
  Cloud,
} from 'lucide-react';
import { isNativeApp } from '../lib/nativeBridge';
import { triggerHaptic } from '../lib/nativeBridge';

const QUICK_MODES = [
  { id: 'student', label: 'Student', score: 92, split: '55% Needs · 25% Wants · 20% Save', bg: 'bg-[#D1FAE5]' },
  { id: 'salaried', label: 'Salaried', score: 94, split: '50% Needs · 25% Wants · 25% Save', bg: 'bg-[#DBEAFE]' },
  { id: 'freelancer', label: 'Freelancer', score: 91, split: '45% Needs · 20% Wants · 35% Buffer', bg: 'bg-[#FFF3B0]' },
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
  const [selectedId, setSelectedId] = useState('student');
  const activeMode = QUICK_MODES.find((m) => m.id === selectedId) || QUICK_MODES[0];
  const runningNative = isNativeApp();

  return (
    <div className="md:hidden min-h-[100dvh] w-full max-w-[100vw] overflow-x-clip bg-[#FFFDF5] text-[#111111] flex flex-col justify-between safe-area-pad">
      {/* Compact Top Bar */}
      <header className="px-4 pt-4 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="./icon.svg"
            alt="SpendWise logo"
            className="w-9 h-9 rounded-xl shadow-[3px_3px_0px_#111111]"
          />
          <div>
            <div className="font-display text-base font-extrabold tracking-tight text-[#111111] leading-none">
              SpendWise
            </div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F6BFF] mt-0.5">
              Fintech Pop · ₹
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
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-xl border-2 border-[#111111] bg-[#FFD84D] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] cursor-pointer"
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
              className="rounded-xl border-2 border-[#111111] bg-white px-3 py-1.5 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Center App-First Welcome Stage */}
      <main className="flex-1 px-4 py-4 flex flex-col justify-center gap-5 max-w-md mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          className="space-y-3"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
            <Sparkles className="w-3 h-3" />
            Starts at ₹0 · Scored on Habits
          </span>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#111111] leading-[1.08]">
            Money clarity that{' '}
            <span className="inline-block bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] rounded-xl px-2 py-0.5 mt-1">
              fits your life.
            </span>
          </h1>
          <p className="text-xs text-[#444444] font-medium leading-relaxed">
            Track budgets, bank accounts, loans, money lent, FDs/SIPs, and friend splits — synced live across phone & laptop.
          </p>
        </motion.div>

        {/* Compact Interactive Mode Preview Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06, type: 'spring', stiffness: 300, damping: 26 }}
          className="rounded-3xl bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[6px_6px_0px_#111111] p-4 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFD84D]">
                Habit Finance Score
              </div>
              <div className="font-display text-3xl font-extrabold tabular-nums leading-tight">
                {activeMode.score}
                <span className="text-sm text-[#FFD84D]">/100</span>
              </div>
            </div>
            <span className={`rounded-xl ${activeMode.bg} text-[#111111] border-2 border-[#111111] px-2.5 py-1 text-[11px] font-extrabold`}>
              {activeMode.label} Mode
            </span>
          </div>

          <div className="rounded-xl bg-[#111111] text-[#FFD84D] px-3 py-2 text-[11px] font-extrabold text-center">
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
                className={`rounded-xl border-2 border-[#111111] py-1.5 text-[10px] font-extrabold transition cursor-pointer ${
                  selectedId === m.id
                    ? 'bg-[#FFD84D] text-[#111111] shadow-[2px_2px_0px_#111111]'
                    : 'bg-white text-[#111111]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* 4 Compact Highlight Chips */}
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: Mic, label: 'Voice & Smart Entry', bg: 'bg-[#D1FAE5]' },
            { icon: Camera, label: 'Receipt Photo OCR', bg: 'bg-[#FFF3B0]' },
            { icon: Users, label: 'Splits & Shared Spaces', bg: 'bg-[#DBEAFE]' },
            { icon: Cloud, label: 'Live Cloud Sync', bg: 'bg-[#FFE5D9]' },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className={`flex items-center gap-2 rounded-2xl ${c.bg} border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-2 text-[11px] font-extrabold text-[#111111]`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{c.label}</span>
              </div>
            );
          })}
        </div>

        {/* Thumb-Friendly Primary CTAs */}
        <div className="space-y-2.5 pt-1">
          {user ? (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenDashboard();
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] py-3.5 text-sm font-extrabold text-[#111111] cursor-pointer"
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
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] py-3.5 text-sm font-extrabold text-[#111111] cursor-pointer"
            >
              Create Free Account (Starts at ₹0)
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onStartDemo();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-3 text-xs font-extrabold cursor-pointer"
            >
              <PlayCircle className="w-4 h-4 text-[#FFD84D]" />
              Try Demo
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenDashboard();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white text-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-3 text-xs font-extrabold cursor-pointer"
            >
              Dashboard
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          {!runningNative && (
            <a
              href="https://github.com/Tatakushal/SpendWise/releases/latest/download/SpendWise.apk"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2.5 text-xs font-extrabold text-[#111111]"
            >
              <Smartphone className="w-4 h-4" />
              Download Android App (.apk)
            </a>
          )}
        </div>
      </main>

      {/* Minimal Trust Footer */}
      <footer className="px-4 py-3 text-center text-[10px] font-bold text-[#555555] flex items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-[#00D67D]" />
        Zero bank passwords · 100% Free · Biometric Lock ready
      </footer>
    </div>
  );
}
