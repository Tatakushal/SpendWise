import { useState } from 'react';
import {
  SlidersHorizontal,
  GitCompareArrows,
  PlayCircle,
  FilePlus2,
  RotateCcw,
  Download,
  Cloud,
  CloudOff,
  CheckCircle2,
  LogOut,
  Globe,
  Lock,
  Fingerprint,
  Smartphone,
  Upload,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { CURRENCIES } from '../data/demoData';
import { generateSaltHex, derivePasswordHash } from '../utils/security';
import { isWebAuthnSupported } from '../lib/webauthn';
import { readReminderConfig, configureDailyExpenseReminder } from '../lib/nativeBridge';
import SpotlightCard from './SpotlightCard';
import DayOfMonthPicker from './DayOfMonthPicker';

export default function SettingsPage({
  state,
  scoreData,
  user,
  syncStatus,
  syncError,
  onForceSync,
  isFirebaseConfigured,
  appLockConfig,
  onUpdateAppLock,
  onLockNow,
  onCurrencyChange,
  onMonthlyIncomeChange,
  onIncomeDayChange,
  onOpenProfileModal,
  onOpenTransitionModal,
  onReplayDemo,
  onStartFresh,
  onResetDemoData,
  onRestoreBackup,
  onResendVerification,
  onDeleteAccount,
  onOpenAuth,
  onLogout,
}) {
  const { settings } = state;
  const { benchmark } = scoreData;
  const [pinInput, setPinInput] = useState('');
  const [biometricOpt, setBiometricOpt] = useState(Boolean(appLockConfig?.biometricEnabled));
  const [pinMsg, setPinMsg] = useState('');
  const [reminderCfg, setReminderCfg] = useState(() => readReminderConfig());
  const [reminderMsg, setReminderMsg] = useState('');
  const [backupMsg, setBackupMsg] = useState('');
  const [verifyMsg, setVerifyMsg] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [needsPasswordReauth, setNeedsPasswordReauth] = useState(false);
  const [deletingAcc, setDeletingAcc] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const webAuthnReady = isWebAuthnSupported();

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setBackupMsg('Backup file is too large (max 2 MB).');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      onRestoreBackup?.(parsed);
      setBackupMsg('Backup restored successfully! All accounts, transactions, and goals synced.');
    } catch {
      setBackupMsg('Could not restore file — make sure it is a valid SpendWise JSON backup.');
    }
  };

  const handleEnableLock = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      setPinMsg('Please enter exactly 4 digits.');
      return;
    }
    const salt = generateSaltHex();
    const pinHash = await derivePasswordHash(pinInput, salt);
    onUpdateAppLock?.({
      enabled: true,
      salt,
      pinHash,
      biometricEnabled: biometricOpt && webAuthnReady,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setPinInput('');
    setPinMsg('App Lock enabled! Your PIN is encrypted with PBKDF2-SHA256.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendwise-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* 1. Active Life Profile & Morphing */}
      <SpotlightCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                Active Life Profile
              </span>
              <span className="rounded-full bg-[#D1FAE5] border border-[#111111] px-2.5 py-0.5 text-[10px] font-bold text-[#111111]">
                {benchmark.persona.badge}
              </span>
            </div>
            <h2 className="mt-1 font-display text-xl font-extrabold text-[#111111]">
              {benchmark.persona.label}
            </h2>
            <p className="text-xs text-[#444444] mt-0.5">{benchmark.persona.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenProfileModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] px-4 py-2 text-xs font-bold text-white transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FFD84D]" />
              Morph Parameters
            </button>
            <button
              type="button"
              onClick={onOpenTransitionModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#111111] bg-[#FFF9E6] hover:bg-[#FFF3B0] px-4 py-2 text-xs font-bold text-[#111111] transition cursor-pointer"
            >
              <GitCompareArrows className="w-3.5 h-3.5 text-[#FF6B35]" />
              Life Transition
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#111111]">
          {benchmark.contextTags.map((tag) => (
            <span
              key={tag}
              className="rounded-lg bg-[#FFF3B0] border border-[#111111] px-2.5 py-1 text-xs font-semibold text-[#222222]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="rounded-xl bg-[#FFF9E6] border border-[#111111] px-4 py-3 text-xs text-[#333333] flex flex-wrap items-center justify-between gap-2">
          <span>
            Current Fair Formula:{' '}
            <strong className="text-[#111111]">
              {benchmark.targets.need}% Needs · {benchmark.targets.want}% Wants · {benchmark.targets.savings}% Savings
            </strong>
          </span>
          <button
            type="button"
            onClick={onReplayDemo}
            className="inline-flex items-center gap-1 font-bold text-[#111111] hover:underline cursor-pointer"
          >
            <PlayCircle className="w-3.5 h-3.5" />
            Replay Guided Onboarding Demo
          </button>
        </div>
      </SpotlightCard>

      {/* 2. Currency & Monthly Income / Pocket Money */}
      <SpotlightCard className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#111111] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#111111]" />
              Display Currency
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CURRENCIES.map((c) => {
              const active = (settings.currency || 'INR') === c.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => onCurrencyChange(c.code)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-[#FFF9E6] text-[#111111] border-[#111111] hover:border-[#CFC8B9]'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#111111] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h4 className="font-display text-sm font-bold text-[#111111]">
              {benchmark.persona.id === 'student'
                ? 'Monthly Pocket Money / Allowance'
                : benchmark.flags.incomeStability === 'unstable'
                ? 'Approx. Average Monthly Income'
                : 'Monthly Take-Home Income'}
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl bg-[#FFF3B0] border-2 border-[#111111] px-3 py-2 text-xs font-extrabold text-[#111111]">
              {settings.currencySymbol}
            </span>
            <input
              type="number"
              min="0"
              step="any"
              value={settings.monthlyIncome ?? 0}
              onChange={(e) => onMonthlyIncomeChange?.(Number(e.target.value) || 0)}
              className="w-32 rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-sm font-extrabold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
            />
            <DayOfMonthPicker
              value={settings.incomeDay || 1}
              onChange={(d) => onIncomeDayChange?.(d)}
              label={benchmark.persona.id === 'student' ? 'Credit:' : 'Salary:'}
            />
          </div>
        </div>
      </SpotlightCard>

      {/* 3. Account Profile & Cross-Device Sync */}
      <SpotlightCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-extrabold text-[#111111] flex items-center gap-2">
              {user ? <Cloud className="w-4 h-4 text-[#4F6BFF]" /> : <CloudOff className="w-4 h-4 text-[#FF6B35]" />}
              Account Profile & Sync
            </h3>
            <p className="text-xs text-[#444444] mt-0.5">
              {user
                ? isFirebaseConfigured && !user.isLocalAccount
                  ? 'Synced in real time via Firebase Cloud Firestore.'
                  : 'Active in Local Account Mode (add Firebase keys in .env.local anytime for multi-device cloud sync).'
                : 'Currently exploring in Guest Mode. Create a free account to save your name, details, and fresh workspace.'}
            </p>
          </div>

          {user ? (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111111] px-3 py-1.5 text-xs font-extrabold shadow-[2px_2px_0px_#111111] ${
                  syncStatus === 'error'
                    ? 'bg-[#FFE5D9] text-[#111111]'
                    : syncStatus === 'syncing'
                    ? 'bg-[#FFD84D] text-[#111111]'
                    : 'bg-[#00D67D] text-[#111111]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {syncStatus === 'syncing'
                  ? 'Syncing...'
                  : syncStatus === 'error'
                  ? 'Sync Error'
                  : 'Cloud Synced'}
              </span>
              {onForceSync && !user.isLocalAccount && (
                <button
                  type="button"
                  onClick={onForceSync}
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-[#111111] bg-[#DBEAFE] hover:bg-[#FFD84D] px-3 py-1.5 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Sync Now
                </button>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FFD84D] px-3.5 py-2 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F6BFF] hover:bg-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
            >
              Sign In / Create Account
            </button>
          )}
        </div>

        {user && syncStatus === 'error' && (
          <div className="rounded-xl bg-[#FFE5D9] border-2 border-[#FF4D6D] px-3.5 py-2.5 text-xs font-bold text-[#111111]">
            Cloud sync blocked ({syncError || 'permission-denied'}). Publish <code>firestore.rules</code> in Firebase Console → Firestore → Rules, then tap <strong>Sync Now</strong>.
          </div>
        )}

        {user && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t-2 border-[#111111]/15">
            <div className="rounded-xl glass-subpanel p-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">Full Name</div>
              <div className="text-sm font-extrabold text-[#111111] mt-0.5 truncate">
                {user.displayName || settings.profileName || 'Member'}
              </div>
            </div>
            <div className="rounded-xl glass-subpanel p-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">Email Address</div>
              <div className="text-sm font-bold text-[#111111] mt-0.5 truncate">
                {user.email || '—'}
              </div>
            </div>
            <div className="rounded-xl glass-subpanel p-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">Phone</div>
              <div className="text-sm font-bold text-[#111111] mt-0.5 truncate">
                {user.phone || 'Not added'}
              </div>
            </div>
            <div className="rounded-xl glass-subpanel p-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">Location</div>
              <div className="text-sm font-bold text-[#111111] mt-0.5 truncate">
                {user.city || 'Not added'}
              </div>
            </div>
            <div className="rounded-xl glass-subpanel p-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">Sign-In Method</div>
              <div className="text-sm font-bold text-[#111111] mt-0.5 truncate">
                {user.authMethod || (user.isHardwareAuth ? 'Hardware Passkey' : 'Email & Password')}
              </div>
            </div>
            <div className="rounded-xl glass-subpanel p-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">Member Since</div>
              <div className="text-sm font-bold text-[#111111] mt-0.5 truncate">
                {user.createdAt || new Date().toISOString().slice(0, 10)}
              </div>
            </div>
          </div>
        )}
      </SpotlightCard>

      {/* 4. Data & Workspace Controls */}
      <SpotlightCard className="p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#111111]">
            Workspace Data Management
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={onStartFresh}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#111111] bg-[#D1FAE5] hover:bg-[#DCECE5] px-4 py-3 text-xs font-bold text-[#111111] transition cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            Start Fresh (Empty)
          </button>
          <button
            type="button"
            onClick={onResetDemoData}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#111111] bg-[#FFF9E6] hover:bg-[#FFF3B0] px-4 py-3 text-xs font-bold text-[#111111] transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Load Sample Data
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#111111] bg-[#FFF9E6] hover:bg-[#FFF3B0] px-4 py-3 text-xs font-bold text-[#111111] transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#111111]" />
            Export JSON Backup
          </button>
          <label className="flex items-center justify-center gap-2 rounded-2xl border border-[#111111] bg-[#DBEAFE] hover:bg-[#FFD84D] px-4 py-3 text-xs font-bold text-[#111111] transition cursor-pointer">
            <Upload className="w-4 h-4 text-[#111111]" />
            Restore JSON Backup
            <input type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
        {backupMsg && (
          <div className="text-xs font-bold text-[#111111] bg-[#D1FAE5] border-2 border-[#111111] rounded-xl px-3 py-2">
            {backupMsg}
          </div>
        )}
        {user && !user.isLocalAccount && user.emailVerified === false && onResendVerification && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFF3B0] border-2 border-[#111111] px-3.5 py-2.5 text-xs font-bold text-[#111111]">
            <span>Your email ({user.email}) is not verified yet.</span>
            <button
              type="button"
              onClick={async () => {
                const ok = await onResendVerification();
                setVerifyMsg(ok ? 'Verification email sent! Check your inbox.' : 'Please wait a moment before resending.');
              }}
              className="rounded-lg bg-[#111111] text-white px-3 py-1 text-[11px] font-extrabold cursor-pointer"
            >
              Send Verification Email
            </button>
            {verifyMsg && <span className="w-full text-[11px] font-extrabold">{verifyMsg}</span>}
          </div>
        )}
      </SpotlightCard>

      {/* 5. Mobile & Biometric App Lock */}
      <SpotlightCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE9FE] border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
              <Smartphone className="w-3 h-3" />
              Mobile & Tablet Security
            </div>
            <h3 className="mt-1.5 font-display text-base font-bold text-[#111111]">
              Biometric & 4-Digit PIN App Lock
            </h3>
          </div>
          {appLockConfig?.enabled && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLockNow}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD84D] hover:bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-1.5 text-xs font-extrabold text-[#111111] cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Lock Now
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateAppLock?.(null);
                  setPinMsg('App Lock turned off.');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFE5D9] hover:bg-[#FF6B35] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3 py-1.5 text-xs font-extrabold text-[#111111] cursor-pointer"
              >
                Disable Lock
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleEnableLock} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#444444] mb-1">
              {appLockConfig?.enabled ? 'Change 4-Digit PIN' : 'Set 4-Digit PIN'}
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              className="w-full rounded-xl border-2 border-[#111111] bg-[#FFFDF5] px-3.5 py-2 text-sm font-extrabold tracking-[0.4em] text-[#111111] focus:outline-none focus:border-[#4F6BFF]"
            />
          </div>
          {webAuthnReady && (
            <label className="sm:col-span-4 flex items-center gap-2 rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                checked={biometricOpt}
                onChange={(e) => setBiometricOpt(e.target.checked)}
                className="w-4 h-4 accent-[#4F6BFF]"
              />
              <Fingerprint className="w-4 h-4 text-[#4F6BFF] shrink-0" />
              <span>Fingerprint / Face ID</span>
            </label>
          )}
          <button
            type="submit"
            className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] border-2 border-[#111111] shadow-[3px_3px_0px_#00D67D] px-4 py-2.5 text-xs font-extrabold text-white transition cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#FFD84D]" />
            {appLockConfig?.enabled ? 'Update PIN' : 'Enable Lock'}
          </button>
        </form>

        {pinMsg && (
          <div className="text-xs font-bold text-[#111111] bg-[#D1FAE5] border-2 border-[#111111] rounded-xl px-3 py-2">
            {pinMsg}
          </div>
        )}

        {/* Daily Expense Reminder Toggle */}
        <div className="pt-4 border-t-2 border-[#111111]/15 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-sm font-extrabold text-[#111111]">
              Daily Expense Reminder
            </h4>
            <p className="text-[11px] font-medium text-[#555555]">
              Gentle daily nudge to log spending & protect your Habit Score.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={reminderCfg.hour}
              onChange={async (e) => {
                const nextHour = Number(e.target.value);
                const next = { ...reminderCfg, hour: nextHour };
                setReminderCfg(next);
                if (next.enabled) {
                  const res = await configureDailyExpenseReminder(next);
                  setReminderMsg(res.message);
                }
              }}
              className="rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-2.5 py-1.5 text-xs font-bold text-[#111111]"
            >
              <option value={20}>8:00 PM</option>
              <option value={21}>9:00 PM</option>
              <option value={22}>10:00 PM</option>
            </select>
            <button
              type="button"
              onClick={async () => {
                const next = { ...reminderCfg, enabled: !reminderCfg.enabled };
                setReminderCfg(next);
                const res = await configureDailyExpenseReminder(next);
                setReminderMsg(res.message);
              }}
              className={`rounded-xl border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                reminderCfg.enabled
                  ? 'bg-[#00D67D] text-[#111111]'
                  : 'bg-white hover:bg-[#FFD84D] text-[#111111]'
              }`}
            >
              {reminderCfg.enabled ? 'On' : 'Enable'}
            </button>
          </div>
          {reminderMsg && (
            <div className="w-full text-[11px] font-bold text-[#111111] bg-[#FFF3B0] border border-[#111111] rounded-xl px-3 py-1.5">
              {reminderMsg}
            </div>
          )}
        </div>
      </SpotlightCard>

      {/* 6. Danger Zone: Permanently Delete Account */}
      {user && onDeleteAccount && (
        <SpotlightCard className="p-6 space-y-4 border-[#FF4D6D]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE5D9] border border-[#111111] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
                <AlertTriangle className="w-3 h-3 text-[#FF4D6D]" />
                Danger Zone
              </div>
              <h3 className="mt-1.5 font-display text-base font-bold text-[#111111]">
                Permanently Delete Account
              </h3>
              <p className="text-xs text-[#444444] mt-0.5">
                Permanently deletes {user.email} and all synced data.
              </p>
            </div>
            {!showDeleteConfirm && (
              <button
                type="button"
                onClick={() => {
                  setDeleteError('');
                  setDeleteConfirmText('');
                  setDeletePassword('');
                  setNeedsPasswordReauth(false);
                  setShowDeleteConfirm(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF4D6D] hover:bg-[#111111] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-4 py-2 text-xs font-extrabold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete My Account
              </button>
            )}
          </div>

          {showDeleteConfirm && (
            <div className="rounded-2xl bg-[#FFE5D9] border-2 border-[#111111] p-4 space-y-3">
              <div className="text-xs font-extrabold text-[#111111]">
                Type <span className="rounded bg-white border border-[#111111] px-1.5 py-0.5">DELETE</span> below to permanently delete your account:
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE to confirm"
                  className="flex-1 rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-xs font-extrabold text-[#111111]"
                />
                {needsPasswordReauth && (
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Enter account password"
                    className="flex-1 rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-xs font-extrabold text-[#111111]"
                  />
                )}
                <button
                  type="button"
                  disabled={
                    deletingAcc ||
                    deleteConfirmText.trim().toUpperCase() !== 'DELETE' ||
                    (needsPasswordReauth && !deletePassword.trim())
                  }
                  onClick={async () => {
                    setDeleteError('');
                    setDeletingAcc(true);
                    try {
                      await onDeleteAccount({ password: deletePassword });
                    } catch (err) {
                      if (err?.code === 'requires-password') {
                        setNeedsPasswordReauth(true);
                      }
                      setDeleteError(err?.message || 'Could not delete account. Please sign out, sign back in, and retry.');
                    } finally {
                      setDeletingAcc(false);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF4D6D] hover:bg-[#111111] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deletingAcc ? 'Deleting...' : needsPasswordReauth ? 'Verify & Delete' : 'Confirm Permanent Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteConfirmText('');
                    setDeletePassword('');
                    setNeedsPasswordReauth(false);
                    setDeleteError('');
                  }}
                  className="rounded-xl bg-white border-2 border-[#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              {deleteError && (
                <div className="text-xs font-bold text-[#111111] bg-white border-2 border-[#FF4D6D] rounded-xl px-3 py-2">
                  {deleteError}
                </div>
              )}
            </div>
          )}
        </SpotlightCard>
      )}
    </div>
  );
}
