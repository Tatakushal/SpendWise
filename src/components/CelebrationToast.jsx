import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, CheckCircle2 } from 'lucide-react';

const PARTICLES = [
  { x: -38, y: -26, color: '#FFD84D', size: 7 },
  { x: 36, y: -28, color: '#00D67D', size: 8 },
  { x: -24, y: 24, color: '#FF6B35', size: 6 },
  { x: 42, y: 18, color: '#4F6BFF', size: 7 },
  { x: 0, y: -34, color: '#C4B5FD', size: 6 },
  { x: -44, y: 4, color: '#FFD84D', size: 6 },
];

export default function CelebrationToast({ toast }) {
  return (
    <div className="pointer-events-none fixed top-14 inset-x-3 sm:inset-x-auto sm:top-20 sm:right-6 z-50 flex justify-center sm:justify-end">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -18, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="pointer-events-auto relative flex items-center gap-2.5 rounded-2xl bg-[#111111] text-white border-2 border-[#111111] px-4 py-3 shadow-[5px_5px_0px_#00D67D]"
          >
            {/* Burst particles */}
            {PARTICLES.map((p, i) => (
              <motion.span
                key={i}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
                animate={{ x: p.x, y: p.y, opacity: 0, scale: 1.3 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                style={{
                  backgroundColor: p.color,
                  width: p.size,
                  height: p.size,
                }}
                className="absolute left-5 top-5 rounded-full pointer-events-none"
              />
            ))}

            <div className="w-7 h-7 rounded-xl bg-[#FFD84D] text-[#111111] border-2 border-[#111111] flex items-center justify-center shrink-0">
              {toast.icon === 'spark' ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="text-xs font-extrabold text-white">{toast.title}</div>
              {toast.subtitle && (
                <div className="text-[11px] text-[#E5E7EB] font-medium">{toast.subtitle}</div>
              )}
            </div>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={toast.onAction}
                className="ml-2 rounded-lg bg-[#FFD84D] hover:bg-[#00D67D] text-[#111111] border border-[#111111] px-2.5 py-1 text-[11px] font-extrabold shrink-0 transition cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
