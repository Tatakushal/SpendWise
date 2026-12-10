import { motion } from 'framer-motion';
import { Home, LayoutDashboard, Sparkles, Compass } from 'lucide-react';
import AmbientBackground from './AmbientBackground';

export default function NotFoundPage({ onGoHome, onGoDashboard, onStartDemo }) {
  return (
    <div className="relative min-h-screen text-[#111111] flex items-center justify-center p-6">
      <AmbientBackground variant="landing" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="relative z-10 w-full max-w-xl rounded-3xl bg-white border-2 border-[#111111] shadow-[8px_8px_0px_#111111] p-8 sm:p-10 text-center space-y-6"
      >
        <div className="flex justify-center">
          <motion.div
            animate={{ rotate: [-4, 4, -4] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#FFD84D] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] px-5 py-2.5"
          >
            <Compass className="w-6 h-6 text-[#111111]" />
            <span className="font-display text-3xl font-extrabold text-[#111111]">404</span>
          </motion.div>
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#111111] tracking-tight">
            This budget line doesn’t exist
          </h1>
          <p className="text-sm text-[#444444] font-medium max-w-md mx-auto">
            Looks like the page you tried to open moved or doesn’t exist. Jump back to SpendWise below—your data and scores are safe.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onGoHome();
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] px-5 py-3 text-xs sm:text-sm font-extrabold text-[#111111] transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </a>
          <a
            href="#/dashboard"
            onClick={(e) => {
              e.preventDefault();
              onGoDashboard();
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#111111] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] px-5 py-3 text-xs sm:text-sm font-extrabold text-white transition cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4 text-[#FFD84D]" />
            Open Dashboard
          </a>
          <button
            type="button"
            onClick={onStartDemo}
            className="inline-flex items-center gap-2 rounded-2xl bg-white hover:bg-[#FFF3B0] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] px-4 py-3 text-xs sm:text-sm font-extrabold text-[#111111] transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#FF6B35]" />
            Try Live Demo
          </button>
        </div>
      </motion.div>
    </div>
  );
}
