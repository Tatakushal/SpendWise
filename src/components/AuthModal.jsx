import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  AlertCircle,
  Sparkles,
  Fingerprint,
  Wifi,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { CURRENCIES } from '../data/demoData';

export default function AuthModal({
  isOpen,
  initialMode = 'register',
  onClose,
  isFirebaseConfigured,
  webAuthnSupported,
  initialCurrency = 'INR',
  authError,
  authErrorCode,
  clearError,
  onLoginEmail,
  onRegisterEmail,
  onLoginGoogle,
  onRegisterHardware,
  onLoginHardware,
  onResetPassword,
  onAuthSuccess,
}) {
  const [mode, setMode] = useState(initialMode || 'register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(initialCurrency || 'INR');
  const [localHint, setLocalHint] = useState('');
  const [resetSent, setResetSent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const activeCurrency = CURRENCIES.find((c) => c.code === selectedCurrency) || CURRENCIES[0];
  const displayInitials = (name.trim() || email.trim() || 'SW')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalHint('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLoginEmail(email, password);
        onClose();
        onAuthSuccess?.(false);
      } else {
        await onRegisterEmail(name, email, password, {
          phone,
          city,
          currency: selectedCurrency,
        });
        onClose();
        onAuthSuccess?.(true, selectedCurrency, name.trim());
      }
    } catch {
      // Surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleHardwareAction = async () => {
    setLocalHint('');
    if (mode === 'register' && !name.trim()) {
      setLocalHint('Enter your Full Name first so we can stamp it on your SpendWise Passkey Card.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLoginHardware();
        onClose();
        onAuthSuccess?.(false);
      } else {
        await onRegisterHardware(name.trim(), email.trim(), {
          phone,
          city,
          currency: selectedCurrency,
        });
        onClose();
        onAuthSuccess?.(true, selectedCurrency, name.trim());
      }
    } catch {
      // Surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setLocalHint('');
    setSubmitting(true);
    try {
      const result = await onLoginGoogle(mode);
      onClose();
      const isNew = typeof result?.isNewUser === 'boolean' ? result.isNewUser : mode === 'register';
      const displayName = name.trim() || result?.user?.displayName || '';
      onAuthSuccess?.(isNew, selectedCurrency, displayName);
    } catch {
      // Surfaced via authError
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/70 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[#FFFDF5] text-[#111111] border-[1.5px] sm:border-2 border-[#111111] shadow-[4px_4px_0px_#111111] sm:shadow-[8px_8px_0px_#111111] my-auto grid grid-cols-1 md:grid-cols-12"
      >
        {/* Close Button */}
        <motion.button
          whileHover={{ rotate: 90, scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            clearError();
            setLocalHint('');
            onClose();
          }}
          aria-label="Close modal"
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white hover:bg-[#FFD84D] border-[1.5px] sm:border-2 border-[#111111] shadow-[1.5px_1.5px_0px_#111111] sm:shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </motion.button>

        {/* LEFT SHOWCASE PANEL: Desktop/Tablet only so mobile phones open straight to the form */}
        <div className="hidden md:flex md:col-span-5 bg-[#111111] text-white p-6 sm:p-7 flex-col justify-between gap-6 border-r-2 border-[#111111] relative overflow-hidden">
          {/* Decorative dot texture */}
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage: 'radial-gradient(#FFD84D 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          />

          <div className="relative z-10 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FFD84D] border-2 border-[#111111] flex items-center justify-center text-[#111111]">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="font-display text-base font-extrabold tracking-tight">SpendWise</div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#00D67D]">
                  Member Pass Studio
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-display text-2xl font-extrabold leading-tight">
                {mode === 'register' ? (
                  <>
                    Your money, <span className="text-[#FFD84D]">your rules.</span>
                  </>
                ) : (
                  <>
                    Welcome back to <span className="text-[#00D67D]">SpendWise.</span>
                  </>
                )}
              </h3>
              <p className="text-xs text-white/75 mt-1.5 leading-relaxed">
                {mode === 'register'
                  ? 'Watch your personal Member Pass update live as you type—then start with a 100% fresh workspace at ₹0.'
                  : 'Pick up right where you left off with your Habit Score, Net Worth, and Loans intact.'}
              </p>
            </div>

            {/* LIVE INTERACTIVE MEMBER CARD */}
            <motion.div
              whileHover={{ rotate: -1.5, y: -4, scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              className="rounded-2xl bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[5px_5px_0px_#FFD84D] p-4 space-y-4 select-none"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-6 rounded-md bg-[#FFD84D] border-2 border-[#111111]" />
                  <Wifi className="w-4 h-4 rotate-90 text-[#111111]" />
                </div>
                <span className="rounded-full bg-[#111111] text-[#FFD84D] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                  {activeCurrency.code} · {activeCurrency.symbol}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center font-display text-sm font-extrabold text-[#111111] shrink-0">
                  {displayInitials}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/70">
                    Cardholder
                  </div>
                  <div className="font-display text-base font-extrabold text-[#111111] truncate">
                    {name.trim() || 'Your Name Here'}
                  </div>
                  <div className="text-[11px] font-semibold text-[#111111]/80 truncate">
                    {email.trim() || 'you@example.com'}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t-2 border-[#111111]/20 flex items-center justify-between text-[10px] font-extrabold">
                <span className="truncate">{city.trim() || 'Fresh Start · 0/100'}</span>
                <span className="shrink-0 rounded-md bg-white border border-[#111111] px-2 py-0.5">
                  {activeCurrency.symbol}0 Ready
                </span>
              </div>
            </motion.div>
          </div>

          {/* 3 Compact Perks */}
          <div className="relative z-10 space-y-2 pt-2 border-t border-white/15 text-xs">
            {[
              { icon: CheckCircle2, text: 'Starts strictly at 0 — zero fake balances', color: 'text-[#00D67D]' },
              { icon: ShieldCheck, text: 'Income-agnostic Habit Score (0–100)', color: 'text-[#FFD84D]' },
              { icon: Fingerprint, text: 'Windows Hello, Touch ID & Passkeys', color: 'text-[#C4B5FD]' },
            ].map((perk, idx) => {
              const Icon = perk.icon;
              return (
                <div key={idx} className="flex items-center gap-2 text-white/90 font-medium">
                  <Icon className={`w-4 h-4 shrink-0 ${perk.color}`} />
                  <span>{perk.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT FORM PANEL */}
        <div className="md:col-span-7 p-4 sm:p-7 bg-white flex flex-col justify-center space-y-3 sm:space-y-4">
          {/* Animated Mode Switcher */}
          <div className="pr-10">
            <div className="inline-grid grid-cols-2 rounded-2xl bg-[#FFF9E6] border-2 border-[#111111] p-1 w-full max-w-xs">
              {[
                { id: 'register', label: 'Create Account' },
                { id: 'login', label: 'Sign In' },
              ].map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      clearError();
                      setLocalHint('');
                      setMode(tab.id);
                    }}
                    className={`relative rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                      active ? 'text-[#111111]' : 'text-[#555555] hover:text-[#111111]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="authModePill"
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {(authError || localHint) && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex items-start gap-2 rounded-xl bg-[#FFE5D9] border-2 border-[#111111] p-3 text-xs font-semibold text-[#111111]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF4D6D]" />
                <div className="space-y-1.5 flex-1">
                  <div>{localHint || authError}</div>
                  {!localHint && (authErrorCode === 'account-not-found' || authErrorCode === 'account-or-password') && mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        clearError();
                        setMode('register');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FFD84D] hover:bg-[#00D67D] border-2 border-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
                    >
                      Create Account Instead →
                    </button>
                  )}
                  {!localHint && authErrorCode === 'account-exists' && mode === 'register' && (
                    <button
                      type="button"
                      onClick={() => {
                        clearError();
                        setMode('login');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FFD84D] hover:bg-[#00D67D] border-2 border-[#111111] px-2.5 py-1 text-[11px] font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
                    >
                      Switch to Sign In →
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#333333] mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#555555] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kushal Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white pl-9 pr-3 py-2.5 text-sm font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF] transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#333333] mb-1">
                      Phone (Optional)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#555555] absolute left-3 top-2.5" />
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white pl-9 pr-3 py-2 text-xs font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF] transition"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#333333] mb-1">
                      City / Location
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#555555] absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="e.g. Bengaluru, IN"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white pl-9 pr-3 py-2 text-xs font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF] transition"
                      />
                    </div>
                  </div>
                </div>

                {/* Preferred Currency */}
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#333333] mb-1">
                    Preferred Currency
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {CURRENCIES.map((c) => {
                      const active = selectedCurrency === c.code;
                      return (
                        <motion.button
                          key={c.code}
                          type="button"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedCurrency(c.code)}
                          className={`rounded-xl border-2 border-[#111111] py-2 text-xs font-extrabold transition cursor-pointer ${
                            active
                              ? 'bg-[#00D67D] text-[#111111] shadow-[2px_2px_0px_#111111]'
                              : 'bg-[#FFF9E6] text-[#111111] hover:bg-[#FFD84D]'
                          }`}
                        >
                          {c.label}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#333333] mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#555555] absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white pl-9 pr-3 py-2.5 text-xs sm:text-sm font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#333333] mb-1">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#555555] absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Min 6 chars"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white pl-9 pr-9 py-2.5 text-xs sm:text-sm font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-2.5 p-0.5 text-[#555555] hover:text-[#111111] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'login' && isFirebaseConfigured && onResetPassword && (
                  <div className="mt-1 flex justify-end">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={async () => {
                        setResetSent('');
                        setLocalHint('');
                        try {
                          await onResetPassword(email);
                          setResetSent(`Password reset link sent to ${email.trim()}. Check your inbox or spam.`);
                        } catch {}
                      }}
                      className="text-[11px] font-extrabold text-[#4F6BFF] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
              </div>
            </div>

            {resetSent && (
              <div className="rounded-xl bg-[#D1FAE5] border-2 border-[#111111] px-3 py-2 text-xs font-bold text-[#111111]">
                {resetSent}
              </div>
            )}

            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#4F6BFF] hover:bg-[#111111] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] py-3 text-sm font-extrabold text-white transition cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? 'Creating your pass...'
                : mode === 'login'
                ? 'Sign In to Dashboard →'
                : 'Create Account & Start Setup →'}
            </motion.button>
          </form>

          {(isFirebaseConfigured || webAuthnSupported) && (
            <>
              <div className="flex items-center gap-3">
                <div className="border-t-2 border-[#111111]/15 flex-1" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#555555] whitespace-nowrap">
                  or continue with
                </span>
                <div className="border-t-2 border-[#111111]/15 flex-1" />
              </div>

              <div className="grid grid-cols-1 gap-2">
                {isFirebaseConfigured && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleGoogle}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-[#111111] bg-[#FFF9E6] hover:bg-[#FFD84D] py-2.5 text-xs sm:text-sm font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] transition cursor-pointer disabled:opacity-50"
                  >
                    Continue with Google
                  </button>
                )}

                {!isFirebaseConfigured && webAuthnSupported && (
                  <motion.button
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    disabled={submitting}
                    onClick={handleHardwareAction}
                    className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-[#111111] hover:bg-[#222222] border-2 border-[#111111] shadow-[3px_3px_0px_#00D67D] py-2.5 px-4 text-xs sm:text-sm font-extrabold text-white transition cursor-pointer disabled:opacity-50"
                  >
                    <Fingerprint className="w-5 h-5 text-[#FFD84D]" />
                    <span>
                      {mode === 'register'
                        ? 'Sign Up with Local Passkey'
                        : 'Sign In with Local Passkey'}
                    </span>
                  </motion.button>
                )}
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
