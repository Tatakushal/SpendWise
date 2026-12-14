import { ArrowRight, Sun, Moon, Smartphone } from 'lucide-react';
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
    <div className="md:hidden min-h-[100dvh] w-full max-w-[100vw] overflow-x-clip bg-[#FAF9F5] text-[#111111] flex flex-col justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] onboarding-safe-top">
      {/* Minimal Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src="./icon.svg"
            alt="SpendWise logo"
            className="w-8 h-8 rounded-xl"
          />
          <span className="font-display text-sm font-bold tracking-tight text-[#111111]">
            SpendWise
          </span>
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
              className="w-8 h-8 rounded-lg border border-[#E5E5E0] bg-white flex items-center justify-center text-[#111111] cursor-pointer"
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
              className="h-8 rounded-lg border border-[#E5E5E0] bg-white px-3 text-xs font-semibold text-[#111111] cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Center Minimal Hero */}
      <main className="my-auto py-8 space-y-4 max-w-sm mx-auto w-full">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111111] leading-tight">
          Simple money clarity, synced everywhere.
        </h1>
        <p className="text-sm text-[#555555] leading-relaxed">
          Track spending, bank accounts, loans, and goals in seconds — starting cleanly at ₹0 with zero bank logins.
        </p>

        <div className="pt-2 space-y-2.5">
          {user ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenDashboard();
              }}
              className="w-full h-11 rounded-xl bg-[#111111] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              Open Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                onOpenAuth('register');
              }}
              className="w-full h-11 rounded-xl bg-[#111111] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              Get Started Free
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
              className="h-10 rounded-xl border border-[#E5E5E0] bg-white text-xs font-semibold text-[#111111] cursor-pointer"
            >
              Try Demo
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenDashboard();
              }}
              className="h-10 rounded-xl border border-[#E5E5E0] bg-white text-xs font-semibold text-[#111111] cursor-pointer"
            >
              Dashboard
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="flex items-center justify-between text-[11px] text-[#777777]">
        <span>Private · INR ₹ · Cloud Synced</span>
        {!runningNative && (
          <a
            href="https://github.com/Tatakushal/SpendWise/releases/latest/download/SpendWise.apk"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#111111]"
          >
            <Smartphone className="w-3 h-3" />
            Android APK
          </a>
        )}
      </footer>
    </div>
  );
}
