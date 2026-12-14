import { useEffect, useState, useCallback, useRef } from 'react';
import {
  doc,
  collection,
  onSnapshot,
  setDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { createDemoState, createBlankState } from '../data/demoData';
import { PERSONAS } from '../data/personas';
import { sanitizeText, sanitizeAmount } from '../utils/security';

const GUEST_STORAGE_KEY = 'spendwise_adaptive_state_v3';

function getStorageKey(uid) {
  return uid ? `spendwise_user_state_${uid}` : GUEST_STORAGE_KEY;
}

function normalizeState(parsed, fallbackFactory) {
  const fallback = fallbackFactory();
  if (!parsed || !parsed.settings || !Array.isArray(parsed.transactions)) {
    return fallback;
  }
  let assets = Array.isArray(parsed.assets) ? parsed.assets : [];
  // Backfill Main Bank & Cash Account if user already logged income before auto-sync was enabled
  if (assets.length === 0 && parsed.transactions.length > 0) {
    const netFlow = parsed.transactions.reduce((sum, t) => {
      const amt = Number(t.amount) || 0;
      if (t.bucket === 'income') return sum + amt;
      if (t.bucket === 'need' || t.bucket === 'want') return sum - amt;
      return sum;
    }, 0);
    if (netFlow > 0) {
      assets = [
        {
          id: 'asset-main-account',
          name: 'Main Bank & Cash Account',
          type: 'liquid',
          value: Math.round(netFlow * 100) / 100,
        },
      ];
    }
  }
  return {
    ...parsed,
    debts: Array.isArray(parsed.debts) ? parsed.debts : [],
    assets,
    splits: Array.isArray(parsed.splits) ? parsed.splits : [],
    recurring: Array.isArray(parsed.recurring) ? parsed.recurring : [],
    lentLoans: Array.isArray(parsed.lentLoans) ? parsed.lentLoans : [],
    envelopes: Array.isArray(parsed.envelopes) ? parsed.envelopes : [],
    sips: Array.isArray(parsed.sips) ? parsed.sips : [],
    creditCards: Array.isArray(parsed.creditCards) ? parsed.creditCards : [],
    settings: {
      ...fallback.settings,
      ...parsed.settings,
      lifeProfile: {
        ...PERSONAS.salaried.defaultProfile,
        ...(parsed.settings.lifeProfile || {}),
      },
      visibleModules: {
        ...PERSONAS.salaried.recommendedModules,
        ...(parsed.settings.visibleModules || {}),
      },
    },
  };
}

function loadStorageState(uid, userDisplayName) {
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    if (!raw) {
      // Signed-in accounts start completely fresh; Guests start with interactive demo data
      return uid
        ? createBlankState('salaried', userDisplayName || 'Member')
        : createDemoState('salaried');
    }
    return normalizeState(JSON.parse(raw), () =>
      uid ? createBlankState('salaried', userDisplayName || 'Member') : createDemoState('salaried')
    );
  } catch {
    return uid ? createBlankState('salaried', userDisplayName || 'Member') : createDemoState('salaried');
  }
}

export function useDashboardData(user) {
  const [state, setState] = useState(() =>
    loadStorageState(user?.uid, user?.displayName || user?.email?.split('@')[0])
  );
  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'
  const [syncError, setSyncError] = useState('');
  const stateRef = useRef(state);
  stateRef.current = state;
  const subcollectionReadyRef = useRef(false);
  const subcollectionTxsRef = useRef(null);
  const migratedLegacyRef = useRef(false);

  const isCloudMode = Boolean(isFirebaseConfigured && db && user?.uid && !user?.isLocalAccount);

  const sanitizeTxForSubcollection = useCallback((tx) => {
    const clean = {
      id: String(tx.id || `tx-${Date.now()}`).slice(0, 120),
      title: sanitizeText(tx.title, 120) || 'Entry',
      amount: sanitizeAmount(tx.amount),
      bucket: ['income', 'need', 'want', 'savings'].includes(tx.bucket) ? tx.bucket : 'need',
      category: sanitizeText(tx.category || 'General', 80),
      date: sanitizeText(tx.date || new Date().toISOString().slice(0, 10), 30),
    };
    if (tx.type && ['income', 'expense', 'transfer'].includes(tx.type)) {
      clean.type = tx.type;
    }
    if (tx.accountId && typeof tx.accountId === 'string') {
      clean.accountId = tx.accountId.slice(0, 120);
    }
    if (tx.note && typeof tx.note === 'string') {
      clean.note = sanitizeText(tx.note, 300);
    }
    return clean;
  }, []);

  const sortTransactionsDesc = useCallback((list) => {
    return [...list].sort((a, b) => {
      const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
      if (dateCmp !== 0) return dateCmp;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
  }, []);

  // Clean payload strictly matching firestore.rules so PERMISSION_DENIED never occurs from stray keys/types
  const buildCloudPayload = useCallback((raw, includeLegacyTransactions = false) => {
    const s = raw.settings || {};
    const lp = s.lifeProfile || {};
    const t = s.targets || {};
    const vm = s.visibleModules || {};

    const validProfessions = ['student', 'salaried', 'freelancer', 'family', 'jobless', 'retired', 'custom'];
    const validStability = ['steady', 'unstable'];
    const validHousing = ['rent', 'hostel', 'family_home'];
    const validMarital = ['single', 'married'];

    const cleanSettings = {
      currency: String(s.currency || 'INR').slice(0, 10) || 'INR',
      currencySymbol: String(s.currencySymbol || '₹').slice(0, 5) || '₹',
      monthlyIncome: Math.min(1000000000, Math.max(0, Number(s.monthlyIncome) || 0)),
      incomeDay: Math.min(31, Math.max(1, Math.round(Number(s.incomeDay) || 1))),
      profileName: String(s.profileName || '').slice(0, 150),
      lifeProfile: {
        profession: validProfessions.includes(lp.profession) ? lp.profession : 'salaried',
        incomeStability: validStability.includes(lp.incomeStability) ? lp.incomeStability : 'steady',
        housing: validHousing.includes(lp.housing) ? lp.housing : 'rent',
        maritalStatus: validMarital.includes(lp.maritalStatus) ? lp.maritalStatus : 'single',
        dependents: Math.min(20, Math.max(0, Math.round(Number(lp.dependents) || 0))),
        hasLoans: Boolean(lp.hasLoans),
      },
      targets: {
        need: Math.min(100, Math.max(0, Number(t.need ?? 50) || 0)),
        want: Math.min(100, Math.max(0, Number(t.want ?? 30) || 0)),
        savings: Math.min(100, Math.max(0, Number(t.savings ?? 20) || 0)),
      },
      visibleModules: {
        budget: vm.budget !== false,
        goals: vm.goals !== false,
        bills: vm.bills !== false,
        habits: vm.habits !== false,
        debts: Boolean(vm.debts),
      },
    };

    const clean = JSON.parse(
      JSON.stringify({
        settings: cleanSettings,
        transactions:
          includeLegacyTransactions && Array.isArray(raw.transactions) ? raw.transactions.slice(0, 2000) : [],
        goals: Array.isArray(raw.goals) ? raw.goals.slice(0, 100) : [],
        bills: Array.isArray(raw.bills) ? raw.bills.slice(0, 100) : [],
        debts: Array.isArray(raw.debts) ? raw.debts.slice(0, 100) : [],
        assets: Array.isArray(raw.assets) ? raw.assets.slice(0, 100) : [],
        habits: Array.isArray(raw.habits) ? raw.habits.slice(0, 100) : [],
        splits: Array.isArray(raw.splits) ? raw.splits.slice(0, 200) : [],
        recurring: Array.isArray(raw.recurring) ? raw.recurring.slice(0, 100) : [],
        lentLoans: Array.isArray(raw.lentLoans) ? raw.lentLoans.slice(0, 100) : [],
        envelopes: Array.isArray(raw.envelopes) ? raw.envelopes.slice(0, 100) : [],
        sips: Array.isArray(raw.sips) ? raw.sips.slice(0, 100) : [],
        creditCards: Array.isArray(raw.creditCards) ? raw.creditCards.slice(0, 30) : [],
      })
    );
    return {
      ...clean,
      updatedAt: serverTimestamp(),
    };
  }, []);

  const syncTransactionDiffToSubcollection = useCallback(
    async (uid, prevTxs = [], nextTxs = []) => {
      if (!db || !uid) return false;
      const prevMap = new Map(prevTxs.map((t) => [t.id, t]));
      const nextMap = new Map(nextTxs.map((t) => [t.id, t]));
      const toUpsert = [];
      const toDelete = [];

      for (const [id, tx] of nextMap.entries()) {
        const old = prevMap.get(id);
        if (!old || JSON.stringify(old) !== JSON.stringify(tx)) {
          toUpsert.push(sanitizeTxForSubcollection(tx));
        }
      }
      for (const id of prevMap.keys()) {
        if (!nextMap.has(id)) toDelete.push(id);
      }

      if (toUpsert.length === 0 && toDelete.length === 0) return true;

      // Chunk writes in groups of 400 (Firestore batch limit is 500)
      const ops = [
        ...toUpsert.map((tx) => ({ kind: 'set', tx })),
        ...toDelete.map((id) => ({ kind: 'del', id })),
      ];
      for (let i = 0; i < ops.length; i += 400) {
        const batch = writeBatch(db);
        const slice = ops.slice(i, i + 400);
        for (const op of slice) {
          const ref = doc(db, 'users', uid, 'transactions', op.kind === 'set' ? op.tx.id : op.id);
          if (op.kind === 'set') batch.set(ref, { ...op.tx, createdAt: serverTimestamp() });
          else batch.delete(ref);
        }
        await batch.commit();
      }
      return true;
    },
    [sanitizeTxForSubcollection]
  );

  // Load cached state immediately when switching accounts so frame 0 matches last synced data
  useEffect(() => {
    subcollectionReadyRef.current = false;
    subcollectionTxsRef.current = null;
    migratedLegacyRef.current = false;
    setState(loadStorageState(user?.uid, user?.displayName || user?.email?.split('@')[0]));
  }, [user?.uid]);

  // Always mirror state to localStorage cache (instant frame-0 load in both Web & Android App)
  useEffect(() => {
    if (!isCloudMode) {
      setSyncStatus('local');
    }
    try {
      localStorage.setItem(getStorageKey(user?.uid), JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state, isCloudMode, user?.uid]);

  useEffect(() => {
    if (!isCloudMode) return;

    setSyncStatus('syncing');
    const userDocRef = doc(db, 'users', user.uid);
    const txColRef = collection(db, 'users', user.uid, 'transactions');

    const unsubTxs = onSnapshot(
      txColRef,
      (snap) => {
        subcollectionReadyRef.current = true;
        const rows = sortTransactionsDesc(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        subcollectionTxsRef.current = rows;
        setState((prev) => ({
          ...prev,
          transactions: rows.length > 0 || migratedLegacyRef.current ? rows : prev.transactions,
        }));
      },
      () => {
        // Subcollection rules not published yet — gracefully keep legacy parent-doc mode
        subcollectionReadyRef.current = false;
      }
    );

    const unsubscribe = onSnapshot(
      userDocRef,
      async (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const fallback = createBlankState(
            'salaried',
            user.displayName || user.email?.split('@')[0] || 'Member'
          );
          const legacyTxs = Array.isArray(data.transactions) ? data.transactions : [];
          const subTxs = subcollectionTxsRef.current;

          // Auto-migrate legacy single-doc transactions into users/{uid}/transactions subcollection
          if (
            subcollectionReadyRef.current &&
            !migratedLegacyRef.current &&
            legacyTxs.length > 0 &&
            Array.isArray(subTxs) &&
            subTxs.length === 0
          ) {
            migratedLegacyRef.current = true;
            try {
              await syncTransactionDiffToSubcollection(user.uid, [], legacyTxs);
              await setDoc(userDocRef, { transactions: [], updatedAt: serverTimestamp() }, { merge: true });
            } catch {
              migratedLegacyRef.current = false;
            }
          }

          const effectiveTxs =
            subcollectionReadyRef.current && Array.isArray(subTxs) && (subTxs.length > 0 || legacyTxs.length === 0)
              ? subTxs
              : legacyTxs;

          const hydrated = {
            settings: {
              ...fallback.settings,
              ...(data.settings || {}),
              lifeProfile: {
                ...fallback.settings.lifeProfile,
                ...(data.settings?.lifeProfile || {}),
              },
              visibleModules: {
                ...fallback.settings.visibleModules,
                ...(data.settings?.visibleModules || {}),
              },
            },
            transactions: effectiveTxs,
            goals: Array.isArray(data.goals) ? data.goals : [],
            bills: Array.isArray(data.bills) ? data.bills : [],
            debts: Array.isArray(data.debts) ? data.debts : [],
            assets: Array.isArray(data.assets) ? data.assets : [],
            habits: Array.isArray(data.habits) ? data.habits : [],
            splits: Array.isArray(data.splits) ? data.splits : [],
            recurring: Array.isArray(data.recurring) ? data.recurring : [],
            lentLoans: Array.isArray(data.lentLoans) ? data.lentLoans : [],
            envelopes: Array.isArray(data.envelopes) ? data.envelopes : [],
            sips: Array.isArray(data.sips) ? data.sips : [],
            creditCards: Array.isArray(data.creditCards) ? data.creditCards : [],
          };
          setState(hydrated);
          setSyncStatus('synced');
          setSyncError('');
        } else {
          // Brand-new Firestore doc: if user already entered local data before Firestore existed, upload it instead of wiping!
          const currentLocal = stateRef.current;
          const hasLocalData =
            (currentLocal?.transactions?.length || 0) > 0 ||
            (currentLocal?.assets?.length || 0) > 0 ||
            (currentLocal?.debts?.length || 0) > 0 ||
            (currentLocal?.goals?.length || 0) > 0 ||
            (currentLocal?.bills?.length || 0) > 0 ||
            Number(currentLocal?.settings?.monthlyIncome || 0) > 0;

          const seed = hasLocalData
            ? currentLocal
            : createBlankState(
                'salaried',
                user.displayName || user.email?.split('@')[0] || 'Member'
              );
          try {
            let usedSub = false;
            if (subcollectionReadyRef.current && (seed.transactions?.length || 0) > 0) {
              try {
                await syncTransactionDiffToSubcollection(user.uid, [], seed.transactions);
                usedSub = true;
              } catch {
                subcollectionReadyRef.current = false;
              }
            }
            await setDoc(userDocRef, buildCloudPayload(seed, !usedSub));
            setState(seed);
            setSyncStatus('synced');
            setSyncError('');
          } catch (err) {
            setSyncStatus('error');
            setSyncError(err?.code || err?.message || 'Could not write to Firestore');
          }
        }
      },
      (err) => {
        setSyncStatus('error');
        setSyncError(err?.code || err?.message || 'Could not read Firestore');
      }
    );

    return () => {
      unsubscribe();
      unsubTxs();
    };
  }, [
    isCloudMode,
    user?.uid,
    user?.displayName,
    user?.email,
    buildCloudPayload,
    sortTransactionsDesc,
    syncTransactionDiffToSubcollection,
  ]);

  const commitState = useCallback(
    (updater) => {
      const prev = stateRef.current;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      stateRef.current = next;
      setState(next);
      if (isCloudMode && db && user?.uid) {
        setSyncStatus('syncing');
        const userDocRef = doc(db, 'users', user.uid);
        (async () => {
          try {
            let usedSubcollection = false;
            if (subcollectionReadyRef.current) {
              try {
                await syncTransactionDiffToSubcollection(user.uid, prev.transactions, next.transactions);
                usedSubcollection = true;
              } catch {
                subcollectionReadyRef.current = false;
              }
            }
            await setDoc(userDocRef, buildCloudPayload(next, !usedSubcollection), { merge: true });
            setSyncStatus('synced');
            setSyncError('');
          } catch (err) {
            setSyncStatus('error');
            setSyncError(err?.code || err?.message || 'Sync write failed');
          }
        })();
      }
    },
    [isCloudMode, user?.uid, buildCloudPayload, syncTransactionDiffToSubcollection]
  );

  const forceSyncNow = useCallback(async () => {
    if (!isCloudMode || !db || !user?.uid) return false;
    setSyncStatus('syncing');
    setSyncError('');
    try {
      const current = stateRef.current;
      let usedSub = false;
      try {
        await syncTransactionDiffToSubcollection(user.uid, [], current.transactions || []);
        usedSub = true;
        subcollectionReadyRef.current = true;
      } catch {
        subcollectionReadyRef.current = false;
      }
      await setDoc(doc(db, 'users', user.uid), buildCloudPayload(current, !usedSub), { merge: true });
      setSyncStatus('synced');
      return true;
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err?.code || err?.message || 'Could not sync right now');
      return false;
    }
  }, [isCloudMode, user?.uid, buildCloudPayload, syncTransactionDiffToSubcollection]);

  // Helper: sync income inflows (+) and expense outflows (-) with chosen or Main Liquid Account
  const applyDeltaToMainAccount = (assets = [], delta = 0, accountId = null) => {
    if (!delta) return assets;
    const list = Array.isArray(assets) ? [...assets] : [];
    let idx = accountId ? list.findIndex((a) => a.id === accountId) : -1;
    if (idx === -1) {
      idx = list.findIndex((a) => a.id === 'asset-main-account');
    }
    if (idx === -1) {
      idx = list.findIndex((a) => a.type === 'bank' || a.type === 'liquid');
    }
    if (idx === -1) {
      if (delta > 0) {
        return [
          {
            id: 'asset-main-account',
            name: 'Main Bank & Cash Account',
            type: 'bank',
            bankName: 'Primary Bank',
            value: Math.max(0, Math.round(delta * 100) / 100),
          },
          ...list,
        ];
      }
      return list;
    }
    const current = Number(list[idx].value) || 0;
    list[idx] = {
      ...list[idx],
      value: Math.max(0, Math.round((current + delta) * 100) / 100),
    };
    return list;
  };

  // Transactions (updates chosen Bank/Cash Account or Main Account automatically!)
  const addTransaction = (tx) => {
    const amount = sanitizeAmount(tx.amount);
    const newTx = {
      id: `tx-${Date.now()}`,
      date: sanitizeText(tx.date || new Date().toISOString().slice(0, 10), 20),
      ...tx,
      title: sanitizeText(tx.title, 100) || 'Entry',
      category: sanitizeText(tx.category, 60) || 'General',
      amount,
    };
    const accountDelta =
      newTx.bucket === 'income'
        ? amount
        : newTx.bucket === 'need' || newTx.bucket === 'want'
        ? -amount
        : 0;

    commitState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
      assets: applyDeltaToMainAccount(prev.assets || [], accountDelta, newTx.accountId || null),
    }));
  };

  const deleteTransaction = (id) => {
    commitState((prev) => {
      const target = prev.transactions.find((t) => t.id === id);
      const amount = Number(target?.amount) || 0;
      const reverseDelta =
        target?.bucket === 'income'
          ? -amount
          : target?.bucket === 'need' || target?.bucket === 'want'
          ? amount
          : 0;
      return {
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
        assets: applyDeltaToMainAccount(prev.assets || [], reverseDelta, target?.accountId || null),
      };
    });
  };

  const updateTransaction = (id, updates) => {
    commitState((prev) => {
      const target = prev.transactions.find((t) => t.id === id);
      if (!target) return prev;
      const oldAmt = Number(target.amount) || 0;
      const oldDelta =
        target.bucket === 'income'
          ? oldAmt
          : target.bucket === 'need' || target.bucket === 'want'
          ? -oldAmt
          : 0;

      const nextTx = {
        ...target,
        title: sanitizeText(updates.title ?? target.title, 100) || target.title,
        amount: sanitizeAmount(updates.amount ?? target.amount),
        bucket: ['income', 'need', 'want', 'savings'].includes(updates.bucket) ? updates.bucket : target.bucket,
        category: sanitizeText(updates.category ?? target.category, 60) || target.category,
        date: sanitizeText(updates.date ?? target.date, 20) || target.date,
      };
      const newAmt = Number(nextTx.amount) || 0;
      const newDelta =
        nextTx.bucket === 'income'
          ? newAmt
          : nextTx.bucket === 'need' || nextTx.bucket === 'want'
          ? -newAmt
          : 0;
      const netDelta = newDelta - oldDelta;

      return {
        ...prev,
        transactions: prev.transactions.map((t) => (t.id === id ? nextTx : t)),
        assets: applyDeltaToMainAccount(prev.assets || [], netDelta, nextTx.accountId || null),
      };
    });
  };

  // Transfer money cleanly between two Bank/Cash/Investment accounts (auto-creates Liquid Cash if needed)
  const transferBetweenAccounts = ({ fromId, toId, amount, note = '', date }) => {
    const amt = Math.max(0, Number(amount) || 0);
    if (!fromId || !toId || fromId === toId || amt <= 0) return;
    commitState((prev) => {
      const list = [...(prev.assets || [])];
      const fromIdx = list.findIndex((a) => a.id === fromId);
      if (fromIdx === -1) return prev;

      let toIdx = list.findIndex((a) => a.id === toId);
      if (toIdx === -1 && toId === '__NEW_LIQUID_CASH__') {
        list.push({
          id: `asset-cash-${Date.now()}`,
          name: 'Liquid Cash Wallet',
          type: 'liquid',
          bankName: '',
          value: 0,
        });
        toIdx = list.length - 1;
      }
      if (toIdx === -1) return prev;

      list[fromIdx] = {
        ...list[fromIdx],
        value: Math.max(0, Math.round(((Number(list[fromIdx].value) || 0) - amt) * 100) / 100),
      };
      list[toIdx] = {
        ...list[toIdx],
        value: Math.round(((Number(list[toIdx].value) || 0) + amt) * 100) / 100,
      };

      const transferTx = {
        id: `tx-tr-${Date.now()}`,
        date: date || new Date().toISOString().slice(0, 10),
        title: note.trim() || `Transfer: ${list[fromIdx].name} → ${list[toIdx].name}`,
        category: 'Account Transfer',
        bucket: 'savings',
        amount: amt,
      };

      return {
        ...prev,
        assets: list,
        transactions: [transferTx, ...prev.transactions],
      };
    });
  };

  // Budget Envelopes (Category Monthly Caps)
  const setEnvelope = ({ category, limit }) => {
    const cat = category?.trim();
    const cap = Math.max(1, Number(limit) || 0);
    if (!cat || cap <= 0) return;
    commitState((prev) => {
      const list = [...(prev.envelopes || [])];
      const idx = list.findIndex((e) => e.category.toLowerCase() === cat.toLowerCase());
      if (idx >= 0) {
        list[idx] = { ...list[idx], limit: cap };
      } else {
        list.push({ id: `env-${Date.now()}`, category: cat, limit: cap });
      }
      return { ...prev, envelopes: list };
    });
  };

  const deleteEnvelope = (id) => {
    commitState((prev) => ({
      ...prev,
      envelopes: (prev.envelopes || []).filter((e) => e.id !== id),
    }));
  };

  // Investments, FDs, RDs, PPF, Gold, Stocks & SIP Portfolio
  const addSip = (sip) => {
    const item = {
      id: `sip-${Date.now()}`,
      name: sip.name?.trim() || 'Investment',
      type: sip.type || 'Mutual Fund SIP',
      institution: sip.institution?.trim() || '',
      monthlyAmount: Math.max(0, Number(sip.monthlyAmount) || 0),
      currentValue: Math.max(0, Number(sip.currentValue) || 0),
      expectedReturn: Math.max(0, Number(sip.expectedReturn) || 8),
      dayOfMonth: Math.min(28, Math.max(1, Number(sip.dayOfMonth) || 10)),
      maturityDate: sip.maturityDate || '',
    };
    commitState((prev) => ({
      ...prev,
      sips: [item, ...(prev.sips || [])],
    }));
  };

  const logSipContribution = (sipId, amountOverride = null) => {
    commitState((prev) => {
      const target = (prev.sips || []).find((s) => s.id === sipId);
      if (!target) return prev;
      const amt = Math.max(0, Number(amountOverride ?? target.monthlyAmount) || 0);
      if (amt <= 0) return prev;

      const updatedSips = (prev.sips || []).map((s) =>
        s.id === sipId
          ? { ...s, currentValue: Math.round(((Number(s.currentValue) || 0) + amt) * 100) / 100 }
          : s
      );

      const tx = {
        id: `tx-sip-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        title: `SIP Invested: ${target.name}`,
        category: 'Investments / SIP',
        bucket: 'savings',
        amount: amt,
      };

      // Deduct from liquid bank account and credit investment value
      const nextAssets = applyDeltaToMainAccount(prev.assets || [], -amt);
      return {
        ...prev,
        sips: updatedSips,
        transactions: [tx, ...prev.transactions],
        assets: nextAssets,
      };
    });
  };

  const deleteSip = (id) => {
    commitState((prev) => ({
      ...prev,
      sips: (prev.sips || []).filter((s) => s.id !== id),
    }));
  };

  // Credit Cards & Utilization Tracker
  const addCreditCard = (card) => {
    const item = {
      id: `cc-${Date.now()}`,
      name: card.name?.trim() || 'Credit Card',
      bank: card.bank?.trim() || '',
      limit: Math.max(1000, Number(card.limit) || 50000),
      currentSpend: Math.max(0, Number(card.currentSpend) || 0),
      statementDay: Math.min(28, Math.max(1, Number(card.statementDay) || 15)),
      dueDay: Math.min(28, Math.max(1, Number(card.dueDay) || 5)),
    };
    commitState((prev) => ({
      ...prev,
      creditCards: [item, ...(prev.creditCards || [])],
    }));
  };

  const addCreditCardSpend = (cardId, amount) => {
    const amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) return;
    commitState((prev) => ({
      ...prev,
      creditCards: (prev.creditCards || []).map((c) =>
        c.id === cardId
          ? { ...c, currentSpend: Math.round(((Number(c.currentSpend) || 0) + amt) * 100) / 100 }
          : c
      ),
    }));
  };

  const payCreditCardBill = (cardId) => {
    commitState((prev) => {
      const target = (prev.creditCards || []).find((c) => c.id === cardId);
      const amt = Number(target?.currentSpend) || 0;
      if (!target || amt <= 0) return prev;
      const payTx = {
        id: `tx-cc-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        title: `Credit Card Bill Paid: ${target.name}`,
        category: 'Credit Card Bill',
        bucket: 'need',
        amount: amt,
      };
      return {
        ...prev,
        creditCards: (prev.creditCards || []).map((c) =>
          c.id === cardId ? { ...c, currentSpend: 0 } : c
        ),
        transactions: [payTx, ...prev.transactions],
        assets: applyDeltaToMainAccount(prev.assets || [], -amt),
      };
    });
  };

  const deleteCreditCard = (cardId) => {
    commitState((prev) => ({
      ...prev,
      creditCards: (prev.creditCards || []).filter((c) => c.id !== cardId),
    }));
  };

  // Batch import transactions (CSV / UPI SMS parser) & sync Main Account in one commit
  const addTransactionsBatch = (txList = []) => {
    if (!Array.isArray(txList) || txList.length === 0) return;
    const now = Date.now();
    const formatted = txList.map((tx, idx) => ({
      id: `tx-imp-${now}-${idx}`,
      date: tx.date || new Date().toISOString().slice(0, 10),
      title: tx.title || 'Imported Entry',
      category: tx.category || 'General',
      bucket: tx.bucket || 'need',
      amount: Math.abs(Number(tx.amount) || 0),
    }));
    const netDelta = formatted.reduce((sum, t) => {
      if (t.bucket === 'income') return sum + t.amount;
      if (t.bucket === 'need' || t.bucket === 'want') return sum - t.amount;
      return sum;
    }, 0);
    commitState((prev) => ({
      ...prev,
      transactions: [...formatted, ...prev.transactions],
      assets: applyDeltaToMainAccount(prev.assets || [], netDelta),
    }));
  };

  // Friends & Roommates Splits Ledger
  const addSplit = (split) => {
    const item = {
      id: `sp-${Date.now()}`,
      person: split.person?.trim() || 'Friend',
      description: split.description?.trim() || 'Shared Expense',
      amount: Math.max(1, Number(split.amount) || 0),
      direction: split.direction === 'i_owe' ? 'i_owe' : 'owed_to_me',
      date: split.date || new Date().toISOString().slice(0, 10),
      settled: false,
    };
    commitState((prev) => ({
      ...prev,
      splits: [item, ...(prev.splits || [])],
    }));
  };

  const toggleSplitSettled = (id, syncCashflow = true) => {
    commitState((prev) => {
      const target = (prev.splits || []).find((s) => s.id === id);
      if (!target) return prev;
      const nowSettled = !target.settled;
      const updatedSplits = (prev.splits || []).map((s) =>
        s.id === id ? { ...s, settled: nowSettled } : s
      );
      if (!syncCashflow || !nowSettled) {
        return { ...prev, splits: updatedSplits };
      }
      // Settling "owed_to_me" = inflow (+); settling "i_owe" = outflow (-)
      const delta = target.direction === 'owed_to_me' ? target.amount : -target.amount;
      const settleTx = {
        id: `tx-sp-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        title:
          target.direction === 'owed_to_me'
            ? `Split received from ${target.person} (${target.description})`
            : `Split paid to ${target.person} (${target.description})`,
        category: target.direction === 'owed_to_me' ? 'Split Settlement' : 'Shared Expense',
        bucket: target.direction === 'owed_to_me' ? 'income' : 'want',
        amount: target.amount,
      };
      return {
        ...prev,
        splits: updatedSplits,
        transactions: [settleTx, ...prev.transactions],
        assets: applyDeltaToMainAccount(prev.assets || [], delta),
      };
    });
  };

  const deleteSplit = (id) => {
    commitState((prev) => ({
      ...prev,
      splits: (prev.splits || []).filter((s) => s.id !== id),
    }));
  };

  // Money Lent Out (Receivable Loans with Monthly Interest / EMI)
  const addLentLoan = (loan) => {
    const principal = Math.max(1, Number(loan.principal) || 0);
    const item = {
      id: `lent-${Date.now()}`,
      borrower: loan.borrower?.trim() || 'Borrower',
      note: loan.note?.trim() || '',
      principal,
      remaining: principal,
      interestRate: Math.max(0, Number(loan.interestRate) || 0),
      rateUnit: loan.rateUnit === 'monthly' ? 'monthly' : 'yearly',
      repaymentType: loan.repaymentType === 'interest_only' ? 'interest_only' : 'emi',
      tenureMonths: Math.max(1, Number(loan.tenureMonths) || 12),
      monthlyPayment: Math.max(0, Number(loan.monthlyPayment) || 0),
      dueDay: Math.min(28, Math.max(1, Number(loan.dueDay) || 5)),
      startDate: loan.startDate || new Date().toISOString().slice(0, 10),
      interestEarned: 0,
      payments: [],
    };
    commitState((prev) => ({
      ...prev,
      lentLoans: [item, ...(prev.lentLoans || [])],
    }));
  };

  const recordLentPayment = (loanId, payment) => {
    const totalReceived = Math.max(0, Number(payment.amount) || 0);
    if (totalReceived <= 0) return;
    const interestPart = Math.min(totalReceived, Math.max(0, Number(payment.interestPart) || 0));
    const principalPart = Math.max(0, Math.round((totalReceived - interestPart) * 100) / 100);
    const payDate = payment.date || new Date().toISOString().slice(0, 10);

    commitState((prev) => {
      const target = (prev.lentLoans || []).find((l) => l.id === loanId);
      if (!target) return prev;

      const payEntry = {
        id: `lpay-${Date.now()}`,
        amount: totalReceived,
        interestPart,
        principalPart,
        date: payDate,
        note: payment.note?.trim() || 'Monthly repayment received',
      };

      const updatedLoans = (prev.lentLoans || []).map((l) =>
        l.id === loanId
          ? {
              ...l,
              remaining: Math.max(0, Math.round((l.remaining - principalPart) * 100) / 100),
              interestEarned: Math.round(((l.interestEarned || 0) + interestPart) * 100) / 100,
              payments: [payEntry, ...(l.payments || [])],
            }
          : l
      );

      // Sync inflow straight into transactions & Main Bank/Cash Account
      const inflowTx = {
        id: `tx-lpay-${Date.now()}`,
        date: payDate,
        title: `Repayment from ${target.borrower}${interestPart > 0 ? ` (incl. ${prev.settings.currencySymbol}${interestPart} interest)` : ''}`,
        category: 'Loan Repayment Received',
        bucket: 'income',
        amount: totalReceived,
      };

      return {
        ...prev,
        lentLoans: updatedLoans,
        transactions: [inflowTx, ...prev.transactions],
        assets: applyDeltaToMainAccount(prev.assets || [], totalReceived),
      };
    });
  };

  const deleteLentPayment = (loanId, paymentId) => {
    commitState((prev) => {
      const target = (prev.lentLoans || []).find((l) => l.id === loanId);
      const pay = target?.payments?.find((p) => p.id === paymentId);
      if (!target || !pay) return prev;

      return {
        ...prev,
        lentLoans: (prev.lentLoans || []).map((l) =>
          l.id === loanId
            ? {
                ...l,
                remaining: Math.min(l.principal, Math.round((l.remaining + (pay.principalPart || 0)) * 100) / 100),
                interestEarned: Math.max(0, Math.round(((l.interestEarned || 0) - (pay.interestPart || 0)) * 100) / 100),
                payments: (l.payments || []).filter((p) => p.id !== paymentId),
              }
            : l
        ),
        assets: applyDeltaToMainAccount(prev.assets || [], -(Number(pay.amount) || 0)),
      };
    });
  };

  const deleteLentLoan = (loanId) => {
    commitState((prev) => ({
      ...prev,
      lentLoans: (prev.lentLoans || []).filter((l) => l.id !== loanId),
    }));
  };

  // Recurring Auto-Transactions
  const addRecurring = (rec) => {
    const item = {
      id: `rec-${Date.now()}`,
      title: rec.title?.trim() || 'Monthly Entry',
      amount: Math.max(1, Number(rec.amount) || 0),
      bucket: rec.bucket || 'need',
      category: rec.category || 'Bills & Utilities',
      dayOfMonth: Math.min(28, Math.max(1, Number(rec.dayOfMonth) || 1)),
      active: true,
      lastLoggedMonth: '',
    };
    commitState((prev) => ({
      ...prev,
      recurring: [...(prev.recurring || []), item],
    }));
  };

  const toggleRecurring = (id) => {
    commitState((prev) => ({
      ...prev,
      recurring: (prev.recurring || []).map((r) =>
        r.id === id ? { ...r, active: !r.active } : r
      ),
    }));
  };

  const deleteRecurring = (id) => {
    commitState((prev) => ({
      ...prev,
      recurring: (prev.recurring || []).filter((r) => r.id !== id),
    }));
  };

  const runRecurringDue = () => {
    const now = new Date();
    const ym = now.toISOString().slice(0, 7); // YYYY-MM
    const todayStr = now.toISOString().slice(0, 10);
    let loggedCount = 0;
    commitState((prev) => {
      const list = prev.recurring || [];
      const toLog = list.filter((r) => r.active && r.lastLoggedMonth !== ym);
      if (toLog.length === 0) return prev;
      loggedCount = toLog.length;
      const newTxs = toLog.map((r, idx) => ({
        id: `tx-rec-${Date.now()}-${idx}`,
        date: todayStr,
        title: `${r.title} (Auto)`,
        category: r.category,
        bucket: r.bucket,
        amount: Number(r.amount) || 0,
      }));
      const netDelta = newTxs.reduce((sum, t) => {
        if (t.bucket === 'income') return sum + t.amount;
        if (t.bucket === 'need' || t.bucket === 'want') return sum - t.amount;
        return sum;
      }, 0);
      return {
        ...prev,
        recurring: list.map((r) =>
          r.active && r.lastLoggedMonth !== ym ? { ...r, lastLoggedMonth: ym } : r
        ),
        transactions: [...newTxs, ...prev.transactions],
        assets: applyDeltaToMainAccount(prev.assets || [], netDelta),
      };
    });
    return loggedCount;
  };

  // Savings Goals
  const addGoal = (goal) => {
    const newGoal = {
      id: `goal-${Date.now()}`,
      name: goal.name,
      saved: Number(goal.saved) || 0,
      target: Math.max(1, Number(goal.target) || 100),
      color: goal.color || 'emerald',
      lastContributed: new Date().toISOString().slice(0, 10),
    };
    commitState((prev) => ({
      ...prev,
      goals: [...prev.goals, newGoal],
    }));
  };

  const contributeGoal = (id, delta) => {
    const amount = Number(delta) || 0;
    if (amount <= 0) return;
    const today = new Date().toISOString().slice(0, 10);
    commitState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id
          ? {
              ...g,
              saved: Math.min(g.target * 2, g.saved + amount),
              lastContributed: today,
            }
          : g
      ),
    }));
  };

  const deleteGoal = (id) => {
    commitState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  };

  // Bills & Subscriptions
  const addBill = (bill) => {
    const newBill = {
      id: `bill-${Date.now()}`,
      name: bill.name,
      amount: Number(bill.amount) || 0,
      dueDay: Math.min(31, Math.max(1, Number(bill.dueDay) || 1)),
      type: bill.type || 'bill',
      paid: false,
    };
    commitState((prev) => ({
      ...prev,
      bills: [...prev.bills, newBill],
    }));
  };

  const toggleBillPaid = (id) => {
    commitState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === id ? { ...b, paid: !b.paid } : b)),
    }));
  };

  const deleteBill = (id) => {
    commitState((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== id),
    }));
  };

  // Loans / Debts / EMIs
  const addDebt = (debt) => {
    const total = Math.max(1, Number(debt.total) || 1000);
    const remaining = Math.min(total, Math.max(0, Number(debt.remaining ?? total)));
    const newDebt = {
      id: `debt-${Date.now()}`,
      name: debt.name,
      purpose: debt.purpose || 'personal',
      interestRate: debt.interestRate ? Number(debt.interestRate) : 0,
      tenureMonths: Number(debt.tenureMonths) || 12,
      total,
      remaining,
      monthlyEmi: Math.max(1, Number(debt.monthlyEmi) || 100),
      dueDay: Math.min(31, Math.max(1, Number(debt.dueDay) || 10)),
      paidThisMonth: false,
      payments: [],
    };
    commitState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        lifeProfile: {
          ...prev.settings.lifeProfile,
          hasLoans: true,
        },
        visibleModules: {
          ...prev.settings.visibleModules,
          debts: true,
        },
      },
      debts: [...prev.debts, newDebt],
    }));
  };

  const recordLoanPayment = (debtId, payment) => {
    const amt = Math.max(0, Number(payment.amount) || 0);
    if (amt <= 0) return;
    const entry = {
      id: `pay-${Date.now()}`,
      amount: amt,
      date: payment.date || new Date().toISOString().slice(0, 10),
      note: payment.note?.trim() || 'EMI Payment',
    };
    commitState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) =>
        d.id === debtId
          ? {
              ...d,
              remaining: Math.max(0, Number(d.remaining) - amt),
              paidThisMonth: true,
              payments: [entry, ...(Array.isArray(d.payments) ? d.payments : [])],
            }
          : d
      ),
    }));
  };

  const deleteLoanPayment = (debtId, paymentId) => {
    commitState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => {
        if (d.id !== debtId) return d;
        const existing = Array.isArray(d.payments) ? d.payments : [];
        const target = existing.find((p) => p.id === paymentId);
        if (!target) return d;
        const nextPayments = existing.filter((p) => p.id !== paymentId);
        return {
          ...d,
          remaining: Math.min(d.total, Number(d.remaining) + Number(target.amount || 0)),
          payments: nextPayments,
        };
      }),
    }));
  };

  const toggleDebtPaid = (id) => {
    commitState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => {
        if (d.id !== id) return d;
        const nowPaid = !d.paidThisMonth;
        return {
          ...d,
          paidThisMonth: nowPaid,
          remaining: nowPaid
            ? Math.max(0, d.remaining - d.monthlyEmi)
            : Math.min(d.total, d.remaining + d.monthlyEmi),
        };
      }),
    }));
  };

  const deleteDebt = (id) => {
    commitState((prev) => ({
      ...prev,
      debts: prev.debts.filter((d) => d.id !== id),
    }));
  };

  // Assets (for Net Worth & Net Worth Score)
  const addAsset = (asset) => {
    const newAsset = {
      id: `asset-${Date.now()}`,
      name: asset.name,
      value: Math.max(0, Number(asset.value) || 0),
      type: asset.type || 'bank', // 'bank' | 'liquid' | 'investment' | 'property'
      bankName: asset.bankName || '',
    };
    commitState((prev) => ({
      ...prev,
      assets: [...(prev.assets || []), newAsset],
    }));
  };

  const deleteAsset = (id) => {
    commitState((prev) => ({
      ...prev,
      assets: (prev.assets || []).filter((a) => a.id !== id),
    }));
  };

  // Daily Habits
  const addHabit = (habit) => {
    const newHabit = {
      id: `hab-${Date.now()}`,
      name: habit.name,
      category: habit.category || 'finance',
      streak: 0,
      completedToday: false,
    };
    commitState((prev) => ({
      ...prev,
      habits: [...prev.habits, newHabit],
    }));
  };

  const toggleHabit = (id) => {
    commitState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== id) return h;
        const completed = !h.completedToday;
        return {
          ...h,
          completedToday: completed,
          streak: completed ? h.streak + 1 : Math.max(0, h.streak - 1),
        };
      }),
    }));
  };

  const deleteHabit = (id) => {
    commitState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  };

  // Settings & Adaptive Life Profile
  const updateSettings = (partial) => {
    commitState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  };

  const updateLifeProfile = (partialProfile) => {
    commitState((prev) => {
      const nextProfile = {
        ...prev.settings.lifeProfile,
        ...partialProfile,
      };
      const nextModules = { ...prev.settings.visibleModules };
      if (partialProfile.hasLoans !== undefined) {
        nextModules.debts = Boolean(partialProfile.hasLoans);
      }
      return {
        ...prev,
        settings: {
          ...prev.settings,
          lifeProfile: nextProfile,
          visibleModules: nextModules,
        },
      };
    });
  };

  const switchPersona = (profession, loadSampleData = false) => {
    const persona = PERSONAS[profession] || PERSONAS.salaried;
    if (loadSampleData) {
      commitState((prev) => {
        const fresh = createDemoState(profession);
        return {
          ...fresh,
          settings: {
            ...fresh.settings,
            currency: prev.settings.currency,
            currencySymbol: prev.settings.currencySymbol,
            profileName: prev.settings.profileName,
          },
        };
      });
    } else {
      commitState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          lifeProfile: {
            ...persona.defaultProfile,
          },
          targets: { ...persona.baseTargets },
          visibleModules: { ...persona.recommendedModules },
        },
      }));
    }
  };

  const resetDemoData = () => {
    commitState((prev) =>
      createDemoState(prev.settings.lifeProfile?.profession || 'salaried')
    );
  };

  const startFreshWorkspace = (overrideSettings = null) => {
    commitState((prev) => {
      const prof = overrideSettings?.lifeProfile?.profession || prev.settings.lifeProfile?.profession || 'salaried';
      const curr = overrideSettings?.currency || prev.settings.currency || 'INR';
      const blank = createBlankState(
        prof,
        user?.displayName || prev.settings.profileName || 'Member',
        curr
      );
      if (!overrideSettings) return blank;
      const incAmt = Number(overrideSettings.monthlyIncome) || 0;
      const incDay = Math.min(28, Math.max(1, Number(overrideSettings.incomeDay) || 1));
      const initialRecurring =
        incAmt > 0
          ? [
              {
                id: 'rec-primary-income',
                title: prof === 'student' ? 'Monthly Pocket Money / Allowance' : 'Monthly Salary / Income',
                amount: incAmt,
                bucket: 'income',
                category: prof === 'student' ? 'Pocket Money / Allowance' : 'Salary / Paycheck',
                dayOfMonth: incDay,
                active: true,
                lastLoggedMonth: '',
              },
            ]
          : [];
      return {
        ...blank,
        recurring: initialRecurring,
        settings: {
          ...blank.settings,
          ...overrideSettings,
          incomeDay: incDay,
        },
      };
    });
  };

  // Keep primary recurring salary/allowance rule synced when user updates income or payday
  const syncPrimaryRecurringIncome = (amount, dayOfMonth, profession) => {
    const incAmt = Math.max(0, Number(amount) || 0);
    const incDay = Math.min(28, Math.max(1, Number(dayOfMonth) || 1));
    commitState((prev) => {
      const prof = profession || prev.settings.lifeProfile?.profession || 'salaried';
      const nextSettings = {
        ...prev.settings,
        monthlyIncome: incAmt,
        incomeDay: incDay,
      };
      if (incAmt <= 0) return { ...prev, settings: nextSettings };

      const list = [...(prev.recurring || [])];
      const idx = list.findIndex((r) => r.id === 'rec-primary-income' || r.bucket === 'income');
      const rule = {
        id: idx >= 0 ? list[idx].id : 'rec-primary-income',
        title: prof === 'student' ? 'Monthly Pocket Money / Allowance' : 'Monthly Salary / Income',
        amount: incAmt,
        bucket: 'income',
        category: prof === 'student' ? 'Pocket Money / Allowance' : 'Salary / Paycheck',
        dayOfMonth: incDay,
        active: true,
        lastLoggedMonth: idx >= 0 ? list[idx].lastLoggedMonth || '' : '',
      };
      if (idx >= 0) list[idx] = rule;
      else list.unshift(rule);

      return {
        ...prev,
        settings: nextSettings,
        recurring: list,
      };
    });
  };

  const restoreWorkspaceState = (rawBackup) => {
    if (!rawBackup || typeof rawBackup !== 'object' || Array.isArray(rawBackup)) {
      throw new Error('Invalid SpendWise backup file.');
    }
    const normalized = normalizeState(rawBackup);
    commitState(() => normalized);
  };

  return {
    state,
    syncStatus,
    syncError,
    forceSyncNow,
    isCloudMode,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addTransactionsBatch,
    transferBetweenAccounts,
    setEnvelope,
    deleteEnvelope,
    addSip,
    logSipContribution,
    deleteSip,
    addCreditCard,
    addCreditCardSpend,
    payCreditCardBill,
    deleteCreditCard,
    addSplit,
    toggleSplitSettled,
    deleteSplit,
    addLentLoan,
    recordLentPayment,
    deleteLentPayment,
    deleteLentLoan,
    addRecurring,
    toggleRecurring,
    deleteRecurring,
    runRecurringDue,
    addGoal,
    contributeGoal,
    deleteGoal,
    addBill,
    toggleBillPaid,
    deleteBill,
    addDebt,
    toggleDebtPaid,
    deleteDebt,
    recordLoanPayment,
    deleteLoanPayment,
    addAsset,
    deleteAsset,
    addHabit,
    toggleHabit,
    deleteHabit,
    updateSettings,
    updateLifeProfile,
    switchPersona,
    resetDemoData,
    startFreshWorkspace,
    syncPrimaryRecurringIncome,
    restoreWorkspaceState,
  };
}
