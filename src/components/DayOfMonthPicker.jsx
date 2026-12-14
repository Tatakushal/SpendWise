import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  const [coords, setCoords] = useState(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const current = Math.min(28, Math.max(1, Number(value) || 1));

  const updatePosition = () => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const isMobile = window.innerWidth < 640;
    if (isMobile) {
      setCoords({ isMobile: true });
      return;
    }
    const rect = triggerRef.current.getBoundingClientRect();
    const panelW = 264;
    const panelH = 215;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < panelH + 16 && rect.top > panelH + 16;
    const rawLeft = align === 'left' ? rect.left : rect.right - panelW;
    const clampedLeft = Math.max(12, Math.min(rawLeft, window.innerWidth - panelW - 12));
    setCoords({
      isMobile: false,
      top: openUp ? Math.max(12, rect.top - panelH - 8) : rect.bottom + 8,
      left: clampedLeft,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target) &&
        panelRef.current &&
        !panelRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pick = (day) => {
    onChange?.(day);
    setOpen(false);
  };

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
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

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && coords && (
              <>
                {coords.isMobile && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setOpen(false)}
                    className="fixed inset-0 z-[85] bg-[#111111]/45 backdrop-blur-xs"
                  />
                )}
                <motion.div
                  ref={panelRef}
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  style={
                    coords.isMobile
                      ? undefined
                      : { position: 'fixed', top: coords.top, left: coords.left, width: 264 }
                  }
                  className={
                    coords.isMobile
                      ? 'fixed inset-x-4 bottom-6 z-[90] mx-auto max-w-xs rounded-2xl bg-white border-2 border-[#111111] shadow-[5px_5px_0px_#111111] p-3.5 space-y-2.5'
                      : 'z-[90] rounded-2xl bg-white border-2 border-[#111111] shadow-[5px_5px_0px_#111111] p-3 space-y-2.5'
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#555555] whitespace-nowrap">
                      Monthly Day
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
                          whileHover={{ scale: 1.08 }}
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
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
