import { ArrowRight, Sun, Moon, Smartphone, Sparkles } from 'lucide-react';
import { isNativeApp, triggerHaptic } from '../lib/nativeBridge';

export default function MobileLandingPage({
  onStartDemo,
  onOpenDashboard,
  onOpenAuth,
  user,
  darkInk,
  onToggleTheme,
}) {
  const runningNative = isNativeApp();

  return (
    <div className="md:hidden min-h-[100dvh] w-full max-w-[100vw] overflow-x-clip bg-[#FFFDF5] text-[#111111] flex flex-col justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] onboarding-safe-top">
      {/* Neat Brand Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src="./icon.svg"
            alt="SpendWise logo"
            className="w-9 h-9 rounded-xl shadow-[2px_2px_0px_#111111]"
          />
          <div>
            <div className="font-display text-sm font-extrabold tracking-tight text-[#111111] leading-none">
              SpendWise
            </div>
            <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#4F6BFF] mt-0.5">
              Habit Finance · INR ₹
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onToggleTheme && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onToggleTheme();
              }}
              aria-label="Toggle theme"
              className="w-8 h-8 rounded-lg border-[1.5px] border-[#111111] bg-[#FFD84D] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] cursor-pointer"
            >
              {darkInk ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          )}
          {!user && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenAuth('login');
              }}
              className="h-8 rounded-lg border-[1.5px] border-[#111111] bg-white shadow-[2px_2px_0px_#111111] px-3 text-xs font-extrabold text-[#111111] cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Focused Center Hero */}
      <main className="my-auto py-8 space-y-4 max-w-sm mx-auto w-full">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] border-[1.5px] border-[#111111] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
          <Sparkles className="w-3 h-3" />
          Starts at ₹0 · Zero Bank Logins
        </span>

        <h1 className="font-display text-[28px] font-extrabold tracking-tight text-[#111111] leading-[1.1]">
          Money clarity built for{' '}
          <span className="inline-block bg-[#FFD84D] border-[1.5px] border-[#111111] shadow-[2.5px_2.5px_0px_#111111] rounded-xl px-2 py-0.5 mt-0.5">
            your phone.
          </span>
        </h1>

        <p className="text-xs font-medium text-[#444444] leading-relaxed">
          Track daily spending, bank accounts, loans, and goals in seconds — synced live across your phone and web.
        </p>

        <div className="pt-2 space-y-2.5">
          {user ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenDashboard();
              }}
              className="w-full h-11 rounded-xl bg-[#4F6BFF] text-white border-[1.5px] border-[#111111] shadow-[3px_3px_0px_#111111] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              Open Dashboard
              <ArrowRight className="w-4 h-4 text-[#FFD84D]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenAuth('register');
              }}
              className="w-full h-11 rounded-xl bg-[#00D67D] text-[#111111] border-[1.5px] border-[#111111] shadow-[3px_3px_0px_#111111] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              Get Started Free (₹0)
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onStartDemo();
              }}
              className="h-10 rounded-xl border-[1.5px] border-[#111111] bg-[#FFF9E6] shadow-[2px_2px_0px_#111111] text-xs font-extrabold text-[#111111] cursor-pointer"
            >
              Try Demo
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenDashboard();
              }}
              className="h-10 rounded-xl border-[1.5px] border-[#111111] bg-white shadow-[2px_2px_0px_#111111] text-xs font-extrabold text-[#111111] cursor-pointer"
            >
              Dashboard
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Branded Footer */}
      <footer className="flex items-center justify-between text-[10.5px] font-bold text-[#555555]">
        <span>Private · INR ₹ · Cloud Synced</span>
        {!runningNative && (
          <a
            href="https://github.com/Tatakushal/SpendWise/releases/latest/download/SpendWise.apk"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[#FFD84D] border border-[#111111] px-2 py-0.5 font-extrabold text-[#111111]"
          >
            <Smartphone className="w-3 h-3" />
            APK
          </a>
        )}
      </footer>
    </div>
  );
}
