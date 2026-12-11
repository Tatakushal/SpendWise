import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Fingerprint, Delete, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react';
import { derivePasswordHash } from '../utils/security';
import { authenticateHardwarePasskey, isWebAuthnSupported } from '../lib/webauthn';
import { triggerHaptic } from '../lib/nativeBridge';

const APP_LOCK_STORAGE_KEY = 'spendwise_app_lock_v1';

export function readAppLockConfig() {
  try {
    return JSON.parse(localStorage.getItem(APP_LOCK_STORAGE_KEY) || 'null');
  } catch {
    return null;
  }
}

export function saveAppLockConfig(cfg) {
  try {
    if (!cfg) {
      localStorage.removeItem(APP_LOCK_STORAGE_KEY);
    } else {
      localStorage.setItem(APP_LOCK_STORAGE_KEY, JSON.stringify(cfg));
    }
  } catch {}
}

export default function AppLockScreen({ config, onUnlock }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const webAuthnReady = isWebAuthnSupported() && Boolean(config?.biometricEnabled);

  const verifyPin = async (candidate) => {
    if (!config?.pinHash || !config?.salt) {
      onUnlock();
      return;
    }
    setChecking(true);
    try {
      const attempt = await derivePasswordHash(candidate, config.salt);
      if (attempt === config.pinHash) {
        triggerHaptic('success');
        setPin('');
        setError('');
        onUnlock();
      } else {
        triggerHaptic('warning');
        setError('Incorrect 4-digit PIN. Try again.');
        setPin('');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleDigit = (d) => {
    if (checking || pin.length >= 4) return;
    triggerHaptic('light');
    setError('');
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      verifyPin(next);
    }
  };

  const handleBackspace = () => {
    if (checking || !pin.length) return;
    triggerHaptic('light');
    setPin((p) => p.slice(0, -1));
  };

  const handleBiometric = async () => {
    setError('');
    setChecking(true);
    try {
      await authenticateHardwarePasskey();
      triggerHaptic('success');
      onUnlock();
    } catch (err) {
      triggerHaptic('warning');
      setError(err?.message || 'Biometric unlock cancelled. Use your 4-digit PIN.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#FFFDF5] flex flex-col items-center justify-center p-6 safe-area-pad">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="w-full max-w-sm rounded-3xl bg-white border-2 border-[#111111] shadow-[8px_8px_0px_#111111] p-6 space-y-6 text-center"
      >
        <div className="flex flex-col items-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] flex items-center justify-center text-[#111111]">
            <Lock className="w-7 h-7" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] border-2 border-[#111111] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
            <Sparkles className="w-3 h-3" />
            SpendWise Vault Locked
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#111111]">
            Enter your 4-digit PIN
          </h2>
        </div>

        {/* 4 PIN Dots */}
        <div className="flex items-center justify-center gap-3.5 py-1">
          {[0, 1, 2, 3].map((idx) => {
            const filled = pin.length > idx;
            return (
              <motion.div
                key={idx}
                animate={{ scale: filled ? 1.15 : 1 }}
                className={`w-5 h-5 rounded-full border-2 border-[#111111] transition ${
                  filled ? 'bg-[#4F6BFF] shadow-[2px_2px_0px_#111111]' : 'bg-[#FFF9E6]'
                }`}
              />
            );
          })}
        </div>

        {error && (
          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FFE5D9] border-2 border-[#111111] px-3 py-2 text-xs font-bold text-[#111111]">
            <AlertCircle className="w-4 h-4 text-[#FF4D6D] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Neo-Brutalist Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <motion.button
              key={digit}
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => handleDigit(digit)}
              disabled={checking}
              className="h-14 rounded-2xl bg-[#FFFDF5] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] font-display text-xl font-extrabold text-[#111111] transition cursor-pointer"
            >
              {digit}
            </motion.button>
          ))}
          {webAuthnReady ? (
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={handleBiometric}
              disabled={checking}
              title="Unlock with Biometrics"
              className="h-14 rounded-2xl bg-[#111111] hover:bg-[#4F6BFF] border-2 border-[#111111] shadow-[3px_3px_0px_#00D67D] flex items-center justify-center text-[#FFD84D] transition cursor-pointer"
            >
              <Fingerprint className="w-6 h-6" />
            </motion.button>
          ) : (
            <div className="h-14 flex items-center justify-center text-[#666666]">
              <ShieldCheck className="w-5 h-5" />
            </div>
          )}
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={() => handleDigit('0')}
            disabled={checking}
            className="h-14 rounded-2xl bg-[#FFFDF5] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] font-display text-xl font-extrabold text-[#111111] transition cursor-pointer"
          >
            0
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={handleBackspace}
            disabled={checking}
            aria-label="Backspace"
            className="h-14 rounded-2xl bg-[#FFE5D9] hover:bg-[#FF6B35] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center text-[#111111] transition cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </motion.button>
        </div>

        {webAuthnReady && (
          <button
            type="button"
            onClick={handleBiometric}
            disabled={checking}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-2.5 text-xs font-extrabold text-[#111111] cursor-pointer"
          >
            <Fingerprint className="w-4 h-4" />
            Unlock with Fingerprint / Face ID
          </button>
        )}
      </motion.div>
    </div>
  );
}
