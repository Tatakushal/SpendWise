import { motion } from 'framer-motion';

/**
 * Neo-Brutalist tactile card with 2px pitch-black border, hard offset shadow,
 * smooth spring entrance, and responsive hover lift.
 * Note: children are rendered directly inside motion.section so layout utilities
 * passed via className (space-y-*, flex, grid) apply directly to children.
 */
export default function SpotlightCard({
  children,
  className = '',
  delay = 0,
  hoverLift = true,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      whileHover={hoverLift ? { y: -3 } : undefined}
      transition={{
        type: 'spring',
        stiffness: 280,
        damping: 26,
        delay,
      }}
      className={`relative rounded-2xl glass-panel ${className}`}
    >
      {children}
    </motion.section>
  );
}
