import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  useMotionValue,
  useAnimationFrame,
  AnimatePresence,
} from 'framer-motion';
import { ArrowUp } from 'lucide-react';

/**
 * Sticky Neo-Brutalist reading progress bar across the top edge.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-1.5 z-50 bg-gradient-to-r from-[#00D67D] via-[#FFD84D] to-[#4F6BFF] border-b border-[#111111]/40 pointer-events-none"
    />
  );
}

/**
 * Smooth spring-powered scroll reveal with subtle depth scale.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  y = 22,
  x = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: Math.min(y, 18), x, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        type: 'spring',
        stiffness: 250,
        damping: 26,
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-linked GPU parallax depth container — glides smoothly into crisp focus as you scroll.
 */
export function ScrollDepthSection({ children, className = '', offset = 28 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 160, damping: 28 });
  const y = useTransform(smoothProgress, [0, 0.5, 1], [offset, 0, -offset * 0.55]);
  const scale = useTransform(smoothProgress, [0, 0.35, 0.7, 1], [0.975, 1, 1, 0.985]);

  return (
    <motion.div ref={ref} style={{ y, scale }} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Scroll-velocity-reactive kinetic marquee:
 * Smoothly accelerates and subtly skews in the direction of your scroll!
 */
export function VelocityMarquee({ items = [], baseVelocity = -1.6 }) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 55, stiffness: 260 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1600], [0, 1.8], { clamp: false });
  const skewX = useTransform(smoothVelocity, [-1800, 0, 1800], [3, 0, -3]);
  const directionRef = useRef(1);
  const pausedRef = useRef(false);

  useAnimationFrame((_, delta) => {
    if (pausedRef.current) return;
    const vf = velocityFactor.get();
    if (vf < -0.25) directionRef.current = -1;
    else if (vf > 0.25) directionRef.current = 1;

    let moveBy = directionRef.current * baseVelocity * (delta / 1000);
    moveBy += directionRef.current * moveBy * Math.min(Math.abs(vf), 1.8);

    let next = baseX.get() + moveBy;
    if (next <= -50) next += 50;
    if (next > 0) next -= 50;
    baseX.set(next);
  });

  const xPercent = useTransform(baseX, (v) => `${v}%`);

  return (
    <div
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
      className="relative z-10 border-y-2 border-[#111111] bg-[#FFD84D] text-[#111111] py-3.5 overflow-hidden select-none"
    >
      <motion.div
        style={{ x: xPercent, skewX }}
        className="flex w-max will-change-transform"
      >
        {[...items, ...items].map((item, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 px-6 text-xs sm:text-sm font-extrabold uppercase tracking-wider whitespace-nowrap"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#111111] shrink-0" />
            <span>{item}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/**
 * Floating Neo-Brutalist Scroll Chapter Navigator + Live Progress Ring + Back-to-Top pill.
 */
export function ScrollChapterDock({ chapters = [] }) {
  const [activeId, setActiveId] = useState(chapters[0]?.id || '');
  const [percent, setPercent] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))) : 0;
      setPercent(pct);
      setVisible(scrollTop > 220);

      let current = chapters[0]?.id || '';
      for (const ch of chapters) {
        const el = document.getElementById(ch.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.42) {
            current = ch.id;
          }
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [chapters]);

  const activeChapter = chapters.find((c) => c.id === activeId) || chapters[0];
  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percent / 100) * circumference;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 340, damping: 26 }}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2"
        >
          {/* Floating Chapter Pill */}
          <div className="flex items-center gap-2.5 rounded-2xl bg-[#FFFDF5]/95 backdrop-blur-md border-2 border-[#111111] shadow-[4px_4px_0px_#111111] px-3 py-2">
            {/* Live Circular Progress Ring */}
            <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
              <svg className="w-8 h-8 -rotate-90" viewBox="0 0 32 32">
                <circle
                  cx="16"
                  cy="16"
                  r={radius}
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth="3"
                />
                <circle
                  cx="16"
                  cy="16"
                  r={radius}
                  fill="none"
                  stroke="#4F6BFF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className="absolute text-[9px] font-extrabold tabular-nums text-[#111111]">
                {percent}%
              </span>
            </div>

            {/* Active Chapter Label + Quick Dot Rail on Desktop */}
            <div className="hidden sm:flex flex-col pr-1">
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#555555]">
                Reading
              </span>
              <span className="font-display text-xs font-extrabold text-[#111111] leading-tight whitespace-nowrap">
                {activeChapter?.label || 'SpendWise'}
              </span>
            </div>

            <div className="hidden md:flex items-center gap-1 pl-1 border-l border-[#111111]/15">
              {chapters.map((ch) => {
                const isActive = ch.id === activeId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    title={ch.label}
                    aria-label={`Jump to ${ch.label}`}
                    onClick={() => {
                      const el = document.getElementById(ch.id);
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`h-2.5 rounded-full border border-[#111111] transition-all cursor-pointer ${
                      isActive ? 'w-6 bg-[#00D67D]' : 'w-2.5 bg-[#FFF3B0] hover:bg-[#FFD84D]'
                    }`}
                  />
                );
              })}
            </div>

            {/* Tactile Back to Top Button */}
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Back to top"
              title="Back to top"
              className="w-8 h-8 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-[#FFD84D] flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Staggered choreography container for grids and lists.
 */
export function StaggerContainer({
  children,
  className = '',
  stagger = 0.07,
  delayChildren = 0.05,
  inView = true,
}) {
  const variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: stagger,
        delayChildren,
      },
    },
  };

  if (inView) {
    return (
      <motion.div
        variants={variants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 'some' }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.97 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { type: 'spring', stiffness: 280, damping: 24 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
