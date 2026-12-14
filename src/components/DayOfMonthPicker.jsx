import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarClock, ChevronDown } from 'lucide-react';

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

export default function DayOfMonthPicker({
  value = 1,
  onChange,
  label = '',
  align = 'right',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = Math.min(28, Math.max(1, Number(value) || 1));

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const pick = (day) => {
    onChange?.(day);
    setOpen(false);
  };

  return (
    <div ref={ref} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full inline-flex items-center justify-between gap-2 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FFF9E6] px-3 py-2 text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] transition cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <CalendarClock className="w-3.5 h-3.5 text-[#4F6BFF] shrink-0" />
          {label && (
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">
              {label}
            </span>
          )}
          <span className="text-[#111111]">{ordinal(current)} of mo</span>
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#555555] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Mobile backdrop so centered bottom-sheet picker never clips off screen edges */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="sm:hidden fixed inset-0 z-[65] bg-[#111111]/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              className={`fixed inset-x-4 bottom-6 z-[70] mx-auto max-w-xs sm:max-w-none sm:mx-0 sm:inset-auto sm:absolute sm:z-50 sm:mt-2 sm:w-64 rounded-2xl bg-white border-2 border-[#111111] shadow-[5px_5px_0px_#111111] p-3.5 sm:p-3 space-y-2.5 ${
                align === 'left' ? 'sm:left-0' : 'sm:right-0'
              }`}
            >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555]">
                Pick Monthly Day
              </span>
              <div className="flex items-center gap-1">
                {[1, 5, 10, 15].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => pick(p)}
                    className={`rounded-md border border-[#111111] px-1.5 py-0.5 text-[10px] font-extrabold cursor-pointer ${
                      current === p ? 'bg-[#00D67D] text-[#111111]' : 'bg-[#FFF9E6] hover:bg-[#FFD84D]'
                    }`}
                  >
                    {ordinal(p)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => {
                const active = d === current;
                return (
                  <motion.button
                    key={d}
                    type="button"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => pick(d)}
                    className={`h-7 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                      active
                        ? 'bg-[#FFD84D] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]'
                        : 'bg-[#FFFDF5] text-[#222222] border border-[#111111]/20 hover:border-[#111111] hover:bg-[#D1FAE5]'
                    }`}
                  >
                    {d}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
