import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  ArrowRight,
  Wallet,
  Landmark,
  Banknote,
  Users,
  Target,
  TrendingUp,
  CreditCard,
  Sparkles,
} from 'lucide-react';

export default function CommandPalette({
  isOpen,
  onClose,
  state,
  navTabs = [],
  currencySymbol = '₹',
  onNavigateTab,
  onOpenQuickAdd,
  onOpenImport,
  onToggleTheme,
  onTogglePrivacy,
}) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const items = useMemo(() => {
    const list = [];

    // 1. Quick Actions
    list.push(
      { id: 'act-income', group: 'Quick Actions', title: 'Add Income', subtitle: 'Log salary, pocket money, or gift', icon: Wallet, run: () => onOpenQuickAdd('income') },
      { id: 'act-expense', group: 'Quick Actions', title: 'Log Expense (Need / Want)', subtitle: 'Record an expense and deduct from bank', icon: Wallet, run: () => onOpenQuickAdd('expense') },
      { id: 'act-transfer', group: 'Quick Actions', title: 'Transfer Between Accounts', subtitle: 'Move funds between Bank & Cash Wallet', icon: Landmark, run: () => onOpenQuickAdd('transfer') },
      { id: 'act-asset', group: 'Quick Actions', title: 'Add Bank Account / Asset', subtitle: 'SBI, HDFC, ICICI, Cash, Investment', icon: Landmark, run: () => onOpenQuickAdd('asset') },
      { id: 'act-import', group: 'Quick Actions', title: 'Import UPI SMS / CSV Statement', subtitle: 'Paste bank alerts or upload CSV', icon: Sparkles, run: () => onOpenImport() },
      { id: 'act-theme', group: 'Quick Actions', title: 'Toggle Dark / Light Theme', subtitle: 'Switch between Fintech Pop & Midnight Ink', icon: Sparkles, run: () => onToggleTheme() },
      { id: 'act-privacy', group: 'Quick Actions', title: 'Toggle Privacy Mode (Hide ₹ Balances)', subtitle: 'Mask all balances with ••••• instantly', icon: Sparkles, run: () => onTogglePrivacy?.() }
    );

    // 2. Navigation Tabs
    navTabs.forEach((tab) => {
      list.push({
        id: `nav-${tab.id}`,
        group: 'Navigate',
        title: tab.label,
        subtitle: `Jump to ${tab.label}`,
        icon: tab.icon,
        run: () => onNavigateTab(tab.id),
      });
    });

    // 3. User Data: Transactions
    (state.transactions || []).slice(0, 40).forEach((t) => {
      list.push({
        id: `tx-${t.id}`,
        group: 'Transactions',
        title: t.title,
        subtitle: `${t.category} · ${t.date} · ${currencySymbol}${Number(t.amount).toLocaleString()}`,
        icon: Wallet,
        run: () => onNavigateTab('budget'),
      });
    });

    // 4. Assets / Bank Accounts
    (state.assets || []).forEach((a) => {
      list.push({
        id: `asset-${a.id}`,
        group: 'Bank & Assets',
        title: a.name,
        subtitle: `${a.bankName ? `${a.bankName} · ` : ''}${currencySymbol}${Number(a.value).toLocaleString()}`,
        icon: Landmark,
        run: () => onNavigateTab('networth'),
      });
    });

    // 5. Loans & Money Lent
    (state.debts || []).forEach((d) => {
      list.push({
        id: `debt-${d.id}`,
        group: 'Loans & EMIs',
        title: d.name,
        subtitle: `Remaining ${currencySymbol}${Number(d.remaining).toLocaleString()} · EMI ${currencySymbol}${Number(d.monthlyEmi).toLocaleString()}`,
        icon: Banknote,
        run: () => onNavigateTab('loans'),
      });
    });
    (state.lentLoans || []).forEach((l) => {
      list.push({
        id: `lent-${l.id}`,
        group: 'Money Lent Out',
        title: `${l.borrower} (Owes You)`,
        subtitle: `Remaining ${currencySymbol}${Number(l.remaining).toLocaleString()} @ ${l.interestRate}%`,
        icon: Users,
        run: () => onNavigateTab('splits'),
      });
    });

    // 6. Investments / FDs / SIPs
    (state.sips || []).forEach((s) => {
      list.push({
        id: `sip-${s.id}`,
        group: 'Investments & FDs',
        title: s.name,
        subtitle: `${s.type} · ${currencySymbol}${Number(s.currentValue).toLocaleString()}`,
        icon: TrendingUp,
        run: () => onNavigateTab('investments'),
      });
    });

    // 7. Credit Cards
    (state.creditCards || []).forEach((c) => {
      list.push({
        id: `cc-${c.id}`,
        group: 'Credit Cards',
        title: c.name,
        subtitle: `Spend ${currencySymbol}${Number(c.currentSpend).toLocaleString()} / ${currencySymbol}${Number(c.limit).toLocaleString()}`,
        icon: CreditCard,
        run: () => onNavigateTab('bills'),
      });
    });

    // 8. Goals
    (state.goals || []).forEach((g) => {
      list.push({
        id: `goal-${g.id}`,
        group: 'Goals',
        title: g.name,
        subtitle: `${currencySymbol}${Number(g.saved).toLocaleString()} of ${currencySymbol}${Number(g.target).toLocaleString()}`,
        icon: Target,
        run: () => onNavigateTab('goals'),
      });
    });

    return list;
  }, [state, navTabs, currencySymbol, onNavigateTab, onOpenQuickAdd, onOpenImport, onToggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter((it) => `${it.title} ${it.subtitle} ${it.group}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [items, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].run();
        setQuery('');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, filtered, selectedIdx, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#111111]/65 backdrop-blur-xs pt-[10vh] px-4"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.95, y: -12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -8 }}
        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
        className="w-full max-w-xl rounded-3xl bg-white text-[#111111] border-2 border-[#111111] shadow-[7px_7px_0px_#111111] overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b-2 border-[#111111] bg-[#FFD84D]">
          <Search className="w-5 h-5 text-[#111111] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search expenses, banks, loans, FDs, friends, or jump to any tab..."
            className="cmd-search-input flex-1 bg-transparent text-sm font-extrabold text-[#111111] placeholder:text-[#111111]/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white hover:bg-[#111111] hover:text-white border-2 border-[#111111] flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2.5 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs font-bold text-[#555555]">
              No matching records or commands for “{query}”.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.run();
                    setQuery('');
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                    active
                      ? 'bg-[#00D67D] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]'
                      : 'border-2 border-transparent hover:bg-[#FFF9E6]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg border-2 border-[#111111] flex items-center justify-center shrink-0 ${
                        active ? 'bg-white text-[#111111]' : 'bg-[#FFF9E6] text-[#111111]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{item.title}</div>
                      <div className={`text-[11px] font-medium truncate ${active ? 'text-[#111111]/80' : 'text-[#555555]'}`}>
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-md bg-[#FFF3B0] border border-[#111111] px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#111111]">
                      {item.group}
                    </span>
                    {active ? (
                      <kbd className="rounded-md bg-[#111111] text-[#FFD84D] px-1.5 py-0.5 text-[10px] font-extrabold">
                        ↵
                      </kbd>
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t-2 border-[#111111] bg-[#FFF9E6] flex items-center justify-between text-[10px] font-extrabold text-[#555555]">
          <span>↑ ↓ Navigate · Enter to open · Esc to close</span>
          <span>Ctrl + K anywhere</span>
        </div>
      </motion.div>
    </div>
  );
}
