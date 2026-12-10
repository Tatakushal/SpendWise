import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import SpotlightCard from './SpotlightCard';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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
  const ymStr = `${year}-${String(month + 1).padStart(2, '0')}`;

  // Build day -> events map across Recurring Income/Bills, Lent Loans, Debts, SIPs & Logged Transactions
  const eventsByDay = useMemo(() => {
    const map = {};
    const push = (day, ev) => {
      const d = Math.min(daysInMonth, Math.max(1, Number(day) || 1));
      if (!map[d]) map[d] = [];
      map[d].push(ev);
    };

    (state.recurring || [])
      .filter((r) => r.active)
      .forEach((r) => {
        push(r.dayOfMonth, {
          title: r.title,
          amount: r.amount,
          kind: r.bucket === 'income' ? 'income' : 'expense',
          tag: r.bucket === 'income' ? 'Credit' : 'Recurring',
        });
      });

    (state.lentLoans || [])
      .filter((l) => Number(l.remaining) > 0)
      .forEach((l) => {
        push(l.dueDay, {
          title: `Collect from ${l.borrower}`,
          amount: l.monthlyPayment,
          kind: 'lent',
          tag: 'Lent EMI',
        });
      });

    (state.sips || []).forEach((s) => {
      if (Number(s.monthlyAmount) > 0) {
        push(s.dayOfMonth, {
          title: `SIP: ${s.name}`,
          amount: s.monthlyAmount,
          kind: 'sip',
          tag: 'SIP',
        });
      }
    });

    (state.bills || []).forEach((b) => {
      const d = Number(String(b.dueDate || '').match(/\d+/)?.[0]) || 5;
      push(d, {
        title: b.name,
        amount: b.amount,
        kind: 'expense',
        tag: b.paid ? 'Bill Paid' : 'Bill Due',
      });
    });

    (state.transactions || []).forEach((t) => {
      if ((t.date || '').startsWith(ymStr)) {
        const d = Number(t.date.slice(8, 10));
        push(d, {
          title: t.title,
          amount: t.amount,
          kind: t.bucket === 'income' ? 'income' : t.bucket === 'savings' ? 'sip' : 'expense',
          tag: 'Logged',
        });
      }
    });

    return map;
  }, [state, daysInMonth, ymStr]);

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
            className="w-9 h-9 rounded-xl bg-white hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#333333]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#00D67D] border border-[#111111]" />
          Salary / Credit
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#4F6BFF] border border-[#111111]" />
          Lent Repayment Due
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#FF6B35] border border-[#111111]" />
          Bills / Expenses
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
          Schedule for {monthLabel.split(' ')[0]} {selectedDay}, {year} ({selectedEvents.length} item{selectedEvents.length === 1 ? '' : 's'})
        </div>
        {selectedEvents.length === 0 ? (
          <p className="text-xs text-[#555555]">No scheduled bills, credits, SIPs, or entries on this day.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {selectedEvents.map((ev, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white border-2 border-[#111111] px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full border border-[#111111] shrink-0 ${dotColor(ev.kind)}`} />
                  <span className="font-bold text-[#111111] truncate">{ev.title}</span>
                </div>
                <span className="font-extrabold text-[#111111] shrink-0">
                  {currencySymbol}{Number(ev.amount || 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
