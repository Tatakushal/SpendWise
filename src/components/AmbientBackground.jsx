import { useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

const FLOATING_SHAPES = [
  {
    id: 'coin-1',
    label: '₹',
    className: 'top-[14%] left-[6%] w-12 h-12 rounded-2xl bg-[#FFD84D] text-[#111111] text-lg font-extrabold',
    anim: { y: [0, -24, 0], rotate: [-8, 10, -8] },
    duration: 9,
  },
  {
    id: 'pill-1',
    label: '0–100',
    className: 'top-[22%] right-[5%] px-3 py-1.5 rounded-full bg-[#00D67D] text-[#111111] text-xs font-extrabold',
    anim: { y: [0, 20, 0], rotate: [6, -6, 6] },
    duration: 11,
  },
  {
    id: 'sq-1',
    label: '★',
    className: 'top-[54%] left-[4%] w-10 h-10 rounded-xl bg-[#C4B5FD] text-[#111111] text-base font-extrabold',
    anim: { y: [0, -18, 0], x: [0, 10, 0], rotate: [0, 18, 0] },
    duration: 12,
  },
  {
    id: 'ring-1',
    label: '%',
    className: 'top-[68%] right-[6%] w-11 h-11 rounded-full bg-[#FF6B35] text-white text-sm font-extrabold',
    anim: { y: [0, -22, 0], rotate: [-10, 12, -10] },
    duration: 10,
  },
  {
    id: 'chip-1',
    label: '+₹',
    className: 'bottom-[12%] left-[12%] px-3 py-1 rounded-xl bg-[#4F6BFF] text-white text-xs font-extrabold',
    anim: { y: [0, 16, 0], rotate: [5, -8, 5] },
    duration: 13,
  },
];

export default function AmbientBackground({ variant = 'dashboard' }) {
  const isLanding = variant === 'landing';

  const mouseX = useMotionValue(-400);
  const mouseY = useMotionValue(-400);
  const smoothX = useSpring(mouseX, { stiffness: 70, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 70, damping: 24 });

  useEffect(() => {
    if (!isLanding) return;
    const onMove = (e) => {
      mouseX.set(e.clientX - 180);
      mouseY.set(e.clientY - 180);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [isLanding, mouseX, mouseY]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#FFFDF5]">
      {/* Slowly drifting architectural dot grid */}
      <motion.div
        animate={isLanding ? { backgroundPosition: ['0px 0px', '26px 26px'] } : undefined}
        transition={isLanding ? { duration: 12, repeat: Infinity, ease: 'linear' } : undefined}
        className="ambient-dot-grid absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage: 'radial-gradient(#111111 1.3px, transparent 1.3px)',
          backgroundSize: '26px 26px',
        }}
      />

      {/* Interactive cursor-following soft color aura (Landing only) */}
      {isLanding && (
        <motion.div
          style={{ x: smoothX, y: smoothY }}
          className="absolute top-0 left-0 w-[360px] h-[360px] rounded-full bg-gradient-to-tr from-[#00D67D]/20 via-[#FFD84D]/22 to-[#4F6BFF]/18 blur-3xl"
        />
      )}

      {/* Drifting Neo-Brutalist kinetic color blobs */}
      <motion.div
        animate={{
          y: [0, -28, 0],
          x: [0, 18, 0],
          scale: [1, 1.08, 1],
        }}
        transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full blur-3xl ${
          isLanding ? 'bg-[#FFD84D]/35' : 'bg-[#FFD84D]/22'
        }`}
      />
      <motion.div
        animate={{
          y: [0, 30, 0],
          x: [0, -20, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
        className={`absolute top-[38%] -left-28 w-[380px] h-[380px] rounded-full blur-3xl ${
          isLanding ? 'bg-[#00D67D]/28' : 'bg-[#00D67D]/16'
        }`}
      />
      <motion.div
        animate={{
          y: [0, -24, 0],
          x: [0, 22, 0],
          scale: [1, 1.07, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 2.5 }}
        className={`absolute -bottom-24 right-[15%] w-[380px] h-[380px] rounded-full blur-3xl ${
          isLanding ? 'bg-[#4F6BFF]/24' : 'bg-[#4F6BFF]/14'
        }`}
      />
      {isLanding && (
        <motion.div
          animate={{ y: [0, 24, 0], x: [0, -16, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          className="absolute top-[18%] left-[38%] w-[280px] h-[280px] rounded-full bg-[#FF6B35]/16 blur-3xl"
        />
      )}

      {/* Floating Neo-Brutalist Geometric Fintech Badges (Landing only, desktop) */}
      {isLanding &&
        FLOATING_SHAPES.map((shape) => (
          <motion.div
            key={shape.id}
            animate={shape.anim}
            transition={{
              duration: shape.duration,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className={`hidden xl:flex items-center justify-center absolute border-2 border-[#111111] shadow-[3px_3px_0px_#111111] opacity-40 font-display ${shape.className}`}
          >
            {shape.label}
          </motion.div>
        ))}
    </div>
  );
}
