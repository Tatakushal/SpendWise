import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Plus,
  Copy,
  Check,
  Trash2,
  CheckCircle2,
  KeyRound,
  Sparkles,
  Cloud,
  CloudOff,
} from 'lucide-react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  getDocs,
  arrayUnion,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { sanitizeText } from '../utils/security';
import { triggerHaptic } from '../lib/nativeBridge';
import SpotlightCard from './SpotlightCard';

const LOCAL_SPACES_KEY = 'spendwise_shared_spaces_v1';

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'SW-';
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function readLocalSpaces() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_SPACES_KEY) || '[]');
  } catch {
    return [];
  }
}

export default function SharedSpacesPanel({ user, currencySymbol = '₹', onToast }) {
  const isCloud = Boolean(isFirebaseConfigured && db && user && !user.isLocalAccount);
  const myUid = user?.uid || 'local-me';
  const myName = user?.displayName || user?.email?.split('@')[0] || 'You';

  const [spaces, setSpaces] = useState(() => (isCloud ? [] : readLocalSpaces()));
  const [activeSpaceId, setActiveSpaceId] = useState(null);
  const [newSpaceName, setNewSpaceName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!isCloud) {
      const local = readLocalSpaces();
      setSpaces(local);
      if (local.length && !activeSpaceId) setActiveSpaceId(local[0].id);
      return;
    }

    const q = query(collection(db, 'spaces'), where('memberIds', 'array-contains', myUid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setSpaces(list);
        if (list.length && !activeSpaceId) setActiveSpaceId(list[0].id);
      },
      () => {
        setStatusMsg('Could not sync cloud spaces — check Firestore Rules.');
      }
    );
    return () => unsub();
  }, [isCloud, myUid]);

  const saveLocal = (nextList) => {
    setSpaces(nextList);
    try {
      localStorage.setItem(LOCAL_SPACES_KEY, JSON.stringify(nextList));
    } catch {}
  };

  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === activeSpaceId) || spaces[0] || null,
    [spaces, activeSpaceId]
  );

  // Compute net per-member balances for active space
  const balances = useMemo(() => {
    if (!activeSpace) return [];
    const members = activeSpace.members || [];
    const map = {};
    members.forEach((m) => {
      map[m.uid] = { uid: m.uid, name: m.name, net: 0 };
    });
    const activeExpenses = (activeSpace.expenses || []).filter((e) => !e.settled);
    activeExpenses.forEach((e) => {
      const amt = Number(e.amount) || 0;
      const count = Math.max(1, members.length);
      const share = amt / count;
      if (map[e.paidByUid]) map[e.paidByUid].net += amt;
      members.forEach((m) => {
        if (map[m.uid]) map[m.uid].net -= share;
      });
    });
    return Object.values(map).map((b) => ({ ...b, net: Math.round(b.net) }));
  }, [activeSpace]);

  const handleCreateSpace = async (e) => {
    e.preventDefault();
    const cleanName = sanitizeText(newSpaceName, 60);
    if (!cleanName) return;
    const code = generateInviteCode();
    const id = `space-${Date.now()}`;
    const payload = {
      name: cleanName,
      code,
      createdBy: myUid,
      memberIds: [myUid],
      members: [{ uid: myUid, name: myName }],
      expenses: [],
      updatedAt: new Date().toISOString(),
    };

    triggerHaptic('medium');
    if (isCloud) {
      await setDoc(doc(db, 'spaces', id), payload);
    } else {
      saveLocal([{ id, ...payload }, ...spaces]);
    }
    setActiveSpaceId(id);
    setNewSpaceName('');
    setStatusMsg(`Created "${cleanName}" · Share invite code ${code}`);
    onToast?.('Shared Space Created!', `Invite code: ${code}`, 'spark');
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    const cleanCode = joinCode.trim().toUpperCase();
    if (!cleanCode) return;
    if (!isCloud) {
      setStatusMsg('Sign in with Firebase Cloud Sync to join a roommate’s live space by invite code.');
      return;
    }
    try {
      const q = query(collection(db, 'spaces'), where('code', '==', cleanCode));
      const snap = await getDocs(q);
      if (snap.empty) {
        setStatusMsg(`No space found with code "${cleanCode}".`);
        return;
      }
      const targetDoc = snap.docs[0];
      const data = targetDoc.data();
      if (!(data.memberIds || []).includes(myUid)) {
        await updateDoc(doc(db, 'spaces', targetDoc.id), {
          memberIds: arrayUnion(myUid),
          members: [...(data.members || []), { uid: myUid, name: myName }],
          updatedAt: new Date().toISOString(),
        });
      }
      setActiveSpaceId(targetDoc.id);
      setJoinCode('');
      setStatusMsg(`Joined "${data.name}"!`);
      onToast?.('Joined Shared Space!', data.name, 'spark');
    } catch {
      setStatusMsg('Could not join space. Make sure Firestore Rules are published.');
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!activeSpace) return;
    const clean = sanitizeText(newMemberName, 40);
    if (!clean) return;
    const nextMembers = [...(activeSpace.members || []), { uid: `guest-${Date.now()}`, name: clean }];
    if (isCloud) {
      await updateDoc(doc(db, 'spaces', activeSpace.id), {
        members: nextMembers,
        updatedAt: new Date().toISOString(),
      });
    } else {
      saveLocal(spaces.map((s) => (s.id === activeSpace.id ? { ...s, members: nextMembers } : s)));
    }
    setNewMemberName('');
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!activeSpace) return;
    const cleanTitle = sanitizeText(expTitle, 60);
    const num = Math.round(Number(expAmount) || 0);
    if (!cleanTitle || num <= 0) return;

    const item = {
      id: `sexp-${Date.now()}`,
      title: cleanTitle,
      amount: num,
      paidByUid: myUid,
      paidByName: myName,
      date: new Date().toISOString().slice(0, 10),
      settled: false,
    };
    const nextExpenses = [item, ...(activeSpace.expenses || [])];
    triggerHaptic('light');
    if (isCloud) {
      await updateDoc(doc(db, 'spaces', activeSpace.id), {
        expenses: nextExpenses,
        updatedAt: new Date().toISOString(),
      });
    } else {
      saveLocal(spaces.map((s) => (s.id === activeSpace.id ? { ...s, expenses: nextExpenses } : s)));
    }
    setExpTitle('');
    setExpAmount('');
  };

  const handleToggleSettled = async (expId) => {
    if (!activeSpace) return;
    const nextExpenses = (activeSpace.expenses || []).map((ex) =>
      ex.id === expId ? { ...ex, settled: !ex.settled } : ex
    );
    if (isCloud) {
      await updateDoc(doc(db, 'spaces', activeSpace.id), {
        expenses: nextExpenses,
        updatedAt: new Date().toISOString(),
      });
    } else {
      saveLocal(spaces.map((s) => (s.id === activeSpace.id ? { ...s, expenses: nextExpenses } : s)));
    }
  };

  const handleDeleteSpace = async (spaceId) => {
    if (isCloud) {
      await deleteDoc(doc(db, 'spaces', spaceId));
    } else {
      saveLocal(spaces.filter((s) => s.id !== spaceId));
    }
    setActiveSpaceId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Create / Join Controls */}
      <SpotlightCard className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E9D5FF] border-2 border-[#111111] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
              <Users className="w-3 h-3" />
              Roommates · Hostel · Family · Trips
            </div>
            <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold text-[#111111]">
              Shared Expense Spaces
            </h2>
            <p className="text-xs sm:text-sm text-[#444444] font-medium">
              Create a shared room, share the 6-character invite code, and auto-calculate who owes whom in real time.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#D1FAE5] border-2 border-[#111111] px-3 py-1.5 text-xs font-extrabold text-[#111111]">
            {isCloud ? <Cloud className="w-3.5 h-3.5 text-[#4F6BFF]" /> : <CloudOff className="w-3.5 h-3.5" />}
            {isCloud ? 'Real-Time Firestore Sync' : 'Local Preview Mode'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <form onSubmit={handleCreateSpace} className="flex gap-2">
            <input
              type="text"
              value={newSpaceName}
              onChange={(e) => setNewSpaceName(e.target.value)}
              placeholder="New Space (e.g., Hostel Room 304)"
              className="flex-1 rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#111111]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-4 py-2 text-xs font-extrabold text-[#111111] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Create
            </button>
          </form>

          <form onSubmit={handleJoinByCode} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Join with Code (e.g., SW-4K9M)"
              className="flex-1 rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-xs sm:text-sm font-extrabold uppercase text-[#111111]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#4F6BFF] hover:bg-[#111111] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#FFD84D]" />
              Join
            </button>
          </form>
        </div>

        {statusMsg && (
          <div className="rounded-xl bg-[#FFF3B0] border-2 border-[#111111] px-3.5 py-2 text-xs font-extrabold text-[#111111]">
            {statusMsg}
          </div>
        )}

        {/* Space Switcher Pills */}
        {spaces.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {spaces.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setActiveSpaceId(sp.id)}
                className={`rounded-xl border-2 border-[#111111] px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  activeSpace?.id === sp.id
                    ? 'bg-[#FFD84D] shadow-[3px_3px_0px_#111111] text-[#111111]'
                    : 'bg-white text-[#444444] hover:bg-[#FFF9E6]'
                }`}
              >
                {sp.name} · {(sp.members || []).length}
              </button>
            ))}
          </div>
        )}
      </SpotlightCard>

      {/* Active Space Ledger */}
      {activeSpace ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Members & Live Net Balances */}
          <SpotlightCard className="lg:col-span-5 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#111111]">
                  {activeSpace.name}
                </h3>
                <div className="text-[11px] font-bold text-[#555555]">
                  Invite Code: <span className="font-extrabold text-[#4F6BFF]">{activeSpace.code}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(activeSpace.code);
                    setCopiedCode(activeSpace.code);
                    setTimeout(() => setCopiedCode(''), 1800);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#FFF9E6] hover:bg-[#FFD84D] border-2 border-[#111111] px-2.5 py-1.5 text-[11px] font-extrabold text-[#111111] cursor-pointer"
                >
                  {copiedCode === activeSpace.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCode === activeSpace.code ? 'Copied' : 'Copy Code'}
                </button>
                {activeSpace.createdBy === myUid && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSpace(activeSpace.id)}
                    title="Delete Space"
                    className="p-1.5 rounded-xl bg-[#FFE5D9] hover:bg-[#FF4D6D] hover:text-white border-2 border-[#111111] text-[#111111] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Net Balances */}
            <div className="space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">
                Live Member Balances
              </div>
              {balances.map((b) => (
                <div
                  key={b.uid}
                  className={`flex items-center justify-between rounded-xl border-2 border-[#111111] px-3 py-2 text-xs font-extrabold ${
                    b.net > 0 ? 'bg-[#D1FAE5]' : b.net < 0 ? 'bg-[#FFE5D9]' : 'bg-[#FFF9E6]'
                  }`}
                >
                  <span className="text-[#111111]">{b.name}</span>
                  <span className="tabular-nums text-[#111111]">
                    {b.net > 0
                      ? `+${currencySymbol}${b.net.toLocaleString('en-IN')} owed`
                      : b.net < 0
                      ? `-${currencySymbol}${Math.abs(b.net).toLocaleString('en-IN')} owes`
                      : 'Settled ✓'}
                  </span>
                </div>
              ))}
            </div>

            {/* Quick Add Roommate / Family Member */}
            <form onSubmit={handleAddMember} className="flex gap-2 pt-2 border-t border-[#111111]/15">
              <input
                type="text"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="Add roommate name (offline/guest)"
                className="flex-1 rounded-xl border-2 border-[#111111] bg-white px-3 py-1.5 text-xs font-bold text-[#111111]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#111111] text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer"
              >
                + Add
              </button>
            </form>
          </SpotlightCard>

          {/* Right: Add Shared Expense & Activity Feed */}
          <SpotlightCard className="lg:col-span-7 p-5 space-y-4">
            <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Shared expense (e.g., Electricity Bill, Groceries)"
                className="sm:col-span-6 rounded-xl border-2 border-[#111111] bg-[#FFF9E6] px-3 py-2 text-xs font-bold text-[#111111]"
              />
              <input
                type="number"
                required
                min="1"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder={`Amount (${currencySymbol})`}
                className="sm:col-span-3 rounded-xl border-2 border-[#111111] bg-white px-3 py-2 text-xs font-extrabold text-[#111111]"
              />
              <button
                type="submit"
                className="sm:col-span-3 rounded-xl bg-[#4F6BFF] hover:bg-[#111111] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] py-2 text-xs font-extrabold cursor-pointer"
              >
                + Log Split
              </button>
            </form>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {(activeSpace.expenses || []).length === 0 ? (
                <div className="rounded-2xl bg-[#FFF9E6] border-2 border-dashed border-[#111111]/40 p-6 text-center text-xs font-bold text-[#555555]">
                  No shared expenses yet — add your first hostel bill, trip expense, or family grocery run above!
                </div>
              ) : (
                (activeSpace.expenses || []).map((ex) => (
                  <motion.div
                    key={ex.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-center justify-between gap-3 rounded-xl border-2 border-[#111111] p-3 ${
                      ex.settled ? 'bg-[#F3F4F6] opacity-70' : 'bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className={`text-xs font-extrabold text-[#111111] truncate ${ex.settled ? 'line-through' : ''}`}>
                        {ex.title}
                      </div>
                      <div className="text-[10px] font-bold text-[#555555]">
                        Paid by {ex.paidByName} · {ex.date}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-display text-sm font-extrabold tabular-nums text-[#111111]">
                        {currencySymbol}
                        {Number(ex.amount).toLocaleString('en-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleSettled(ex.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border border-[#111111] px-2 py-1 text-[10px] font-extrabold cursor-pointer ${
                          ex.settled ? 'bg-[#D1FAE5] text-[#111111]' : 'bg-[#FFD84D] text-[#111111]'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {ex.settled ? 'Settled' : 'Settle'}
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </SpotlightCard>
        </div>
      ) : (
        <SpotlightCard className="p-8 text-center space-y-2">
          <Sparkles className="w-7 h-7 mx-auto text-[#4F6BFF]" />
          <div className="font-display text-base font-extrabold text-[#111111]">
            Start your first Shared Space above
          </div>
          <p className="text-xs text-[#555555] max-w-md mx-auto">
            Perfect for college roommates, flatmates, family budgets, or weekend trips — everyone sees live balances instantly.
          </p>
        </SpotlightCard>
      )}
    </div>
  );
}
