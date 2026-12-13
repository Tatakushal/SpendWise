import { motion, useScroll, useSpring } from 'framer-motion';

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
      className="fixed top-0 left-0 right-0 h-1.5 z-50 bg-gradient-to-r from-[#00D67D] via-[#FFD84D] to-[#4F6BFF] pointer-events-none"
    />
  );
}

/**
 * Smooth spring-powered scroll reveal for sections & blocks.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  y = 26,
  x = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: Math.min(y, 18), x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        type: 'spring',
        stiffness: 240,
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
