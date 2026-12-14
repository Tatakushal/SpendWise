import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import SpotlightCard from './SpotlightCard';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseTxDate(dateStr) {
  const s = String(dateStr || '').trim();
  // YYYY-MM-DD (or ISO)
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return { y: Number(iso[1]), m: Number(iso[2]) - 1, d: Number(iso[3]) };
  }
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) {
    return { y: Number(dmy[3]), m: Number(dmy[2]) - 1, d: Number(dmy[1]) };
  }
  const dt = new Date(s);
  if (!Number.isNaN(dt.getTime())) {
    return { y: dt.getFullYear(), m: dt.getMonth(), d: dt.getDate() };
  }
  return null;
}

export default function CalendarPanel({ state, currencySymbol = '₹' }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-11
  const [selectedDay, setSelectedDay] = useState(now.getDate());

  const monthLabel = new Date(year, month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();

  // Build day -> events map across Settings Income, Recurring, Loans/EMIs, Lent Loans, Credit Cards, SIPs, Bills & Logged Transactions
  const { eventsByDay, totals } = useMemo(() => {
    const map = {};
    const summary = { income: 0, outflows: 0, sips: 0, count: 0 };

    const push = (day, ev) => {
      const d = Math.min(daysInMonth, Math.max(1, Number(day) || 1));
      if (!map[d]) map[d] = [];
      map[d].push(ev);
      summary.count += 1;
      const amt = Number(ev.amount) || 0;
      if (ev.kind === 'income' || ev.kind === 'lent') summary.income += amt;
      else if (ev.kind === 'sip') summary.sips += amt;
      else summary.outflows += amt;
    };

    const activeRecurring = (state.recurring || []).filter((r) => r.active !== false);
    const hasRecurringIncome = activeRecurring.some((r) => r.bucket === 'income' && Number(r.amount) > 0);

    // 1. Primary Monthly Income / Pocket Money from Settings (if not already in recurring)
    const monthlyInc = Number(state.settings?.monthlyIncome) || 0;
    const incomeDay = Number(state.settings?.incomeDay) || 1;
    if (monthlyInc > 0 && !hasRecurringIncome) {
      const isStudent = state.settings?.lifeProfile?.profession === 'student';
      push(incomeDay, {
        title: isStudent ? 'Monthly Pocket Money / Allowance' : 'Monthly Salary / Income',
        amount: monthlyInc,
        kind: 'income',
        tag: 'Payday',
      });
    }

    // 2. Recurring Income & Auto-Expenses
    activeRecurring.forEach((r) => {
      push(r.dayOfMonth || 1, {
        title: r.title,
        amount: r.amount,
        kind: r.bucket === 'income' ? 'income' : r.bucket === 'savings' ? 'sip' : 'expense',
        tag: r.bucket === 'income' ? 'Income' : 'Recurring',
      });
    });

    // 3. Borrowed Loans & EMIs
    (state.debts || [])
      .filter((d) => Number(d.total) > 0 && Number(d.emi) > 0)
      .forEach((loan) => {
        push(loan.dueDay || 5, {
          title: `EMI: ${loan.name}`,
          amount: loan.emi,
          kind: 'expense',
          tag: loan.paidThisMonth ? 'EMI Paid' : 'Loan EMI',
        });
      });

    // 4. Money Lent Repayments Due
    (state.lentLoans || [])
      .filter((l) => Number(l.remaining) > 0)
      .forEach((l) => {
        push(l.dueDay || 5, {
          title: `Collect from ${l.borrower}`,
          amount: l.monthlyPayment || l.remaining,
          kind: 'lent',
          tag: 'Lent Due',
        });
      });

    // 5. Credit Card Bill Due Dates
    (state.creditCards || [])
      .filter((c) => Number(c.balance) > 0)
      .forEach((c) => {
        push(c.dueDay || 15, {
          title: `Card Bill: ${c.name}`,
          amount: c.balance,
          kind: 'expense',
          tag: 'Card Due',
        });
      });

    // 6. SIPs & Recurring Investments
    (state.sips || []).forEach((s) => {
      const amt = Number(s.monthlyAmount || s.amount) || 0;
      if (amt > 0) {
        push(s.dayOfMonth || 10, {
          title: `SIP: ${s.name}`,
          amount: amt,
          kind: 'sip',
          tag: 'SIP',
        });
      }
    });

    // 7. Bills & Subscriptions
    (state.bills || []).forEach((b) => {
      const d = Number(String(b.dueDate || b.dueDay || '').match(/\d+/)?.[0]) || 5;
      push(d, {
        title: b.name,
        amount: b.amount,
        kind: 'expense',
        tag: b.paid ? 'Bill Paid' : 'Bill Due',
      });
    });

    // 8. Logged Transactions for this Month
    (state.transactions || []).forEach((t) => {
      const parsed = parseTxDate(t.date);
      if (parsed && parsed.y === year && parsed.m === month) {
        const isInc = t.bucket === 'income' || t.type === 'income';
        push(parsed.d, {
          title: t.title,
          amount: t.amount,
          kind: isInc ? 'income' : t.bucket === 'savings' ? 'sip' : 'expense',
          tag: isInc ? 'Logged Income' : t.bucket === 'savings' ? 'Saved' : 'Expense',
        });
      }
    });

    return { eventsByDay: map, totals: summary };
  }, [state, daysInMonth, year, month]);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const selectedEvents = eventsByDay[selectedDay] || [];

  const dotColor = (kind) => {
    if (kind === 'income') return 'bg-[#00D67D]';
    if (kind === 'lent') return 'bg-[#4F6BFF]';
    if (kind === 'sip') return 'bg-[#FFD84D]';
    return 'bg-[#FF6B35]';
  };

  return (
    <SpotlightCard className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#111111]">
            <CalendarDays className="w-3.5 h-3.5" />
            Visual Financial Calendar
          </span>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-[#111111]">
            {monthLabel}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Previous month"
            className="w-9 h-9 rounded-xl bg-white hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setYear(now.getFullYear());
              setMonth(now.getMonth());
              setSelectedDay(now.getDate());
            }}
            className="rounded-xl bg-white hover:bg-[#00D67D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] px-3.5 py-2 text-xs font-extrabold cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Next month"
            className="w-9 h-9 rounded-xl bg-white hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Month Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-[#D1FAE5] border-2 border-[#111111] px-3 py-2">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/70">Inflows</div>
          <div className="font-display text-sm sm:text-base font-extrabold text-[#111111] tabular-nums">
            +{currencySymbol}{Math.round(totals.income).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-xl bg-[#FFE5D9] border-2 border-[#111111] px-3 py-2">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/70">Bills & EMIs</div>
          <div className="font-display text-sm sm:text-base font-extrabold text-[#111111] tabular-nums">
            -{currencySymbol}{Math.round(totals.outflows).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-xl bg-[#FFF3B0] border-2 border-[#111111] px-3 py-2">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/70">SIPs & Save</div>
          <div className="font-display text-sm sm:text-base font-extrabold text-[#111111] tabular-nums">
            {currencySymbol}{Math.round(totals.sips).toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#333333]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#00D67D] border border-[#111111]" />
          Income / Payday
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#4F6BFF] border border-[#111111]" />
          Lent Due
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#FF6B35] border border-[#111111]" />
          Bills / EMIs / Expenses
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#FFD84D] border border-[#111111]" />
          SIP / Savings
        </span>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center text-[11px] font-extrabold uppercase text-[#555555] py-1">
            {w}
          </div>
        ))}
        {Array.from({ length: firstWeekday }).map((_, i) => (
          <div key={`empty-${i}`} className="h-16 sm:h-20 rounded-xl bg-[#FFFDF5]/50" />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
          const dayEvs = eventsByDay[d] || [];
          const isSelected = selectedDay === d;
          const isToday =
            d === now.getDate() && month === now.getMonth() && year === now.getFullYear();

          return (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDay(d)}
              className={`h-16 sm:h-20 rounded-xl border-2 p-1.5 flex flex-col justify-between text-left transition cursor-pointer ${
                isSelected
                  ? 'border-[#111111] bg-[#FFD84D] shadow-[3px_3px_0px_#111111]'
                  : isToday
                  ? 'border-[#4F6BFF] bg-[#DBEAFE]'
                  : 'border-[#111111]/25 bg-white hover:border-[#111111] hover:bg-[#FFF9E6]'
              }`}
            >
              <span className="text-xs font-extrabold text-[#111111]">{d}</span>
              <div className="flex flex-wrap gap-1">
                {dayEvs.slice(0, 4).map((ev, idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full border border-[#111111] ${dotColor(ev.kind)}`}
                    title={`${ev.title}: ${currencySymbol}${ev.amount}`}
                  />
                ))}
                {dayEvs.length > 4 && (
                  <span className="text-[9px] font-extrabold text-[#111111]">+{dayEvs.length - 4}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Breakdown */}
      <div className="rounded-2xl glass-subpanel p-4 space-y-2.5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#111111]">
          {monthLabel.split(' ')[0]} {selectedDay}, {year} · {selectedEvents.length} item{selectedEvents.length === 1 ? '' : 's'}
        </div>
        {selectedEvents.length === 0 ? (
          <p className="text-xs text-[#555555]">No entries scheduled on this day.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {selectedEvents.map((ev, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white border-2 border-[#111111] px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full border border-[#111111] shrink-0 ${dotColor(ev.kind)}`} />
                  <div className="min-w-0">
                    <div className="font-bold text-[#111111] truncate">{ev.title}</div>
                    <div className="text-[10px] font-bold text-[#666666]">{ev.tag}</div>
                  </div>
                </div>
                <span
                  className={`font-extrabold tabular-nums shrink-0 ${
                    ev.kind === 'income' || ev.kind === 'lent' ? 'text-[#00A862]' : 'text-[#111111]'
                  }`}
                >
                  {ev.kind === 'income' || ev.kind === 'lent' ? '+' : '-'}
                  {currencySymbol}{Number(ev.amount || 0).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
