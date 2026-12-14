import { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import { PrivacyProvider } from './context/PrivacyContext';
import './index.css';
import App from './App.jsx';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFDF5] text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-white border-2 border-[#111111] shadow-[6px_6px_0px_#111111] p-6 text-center space-y-4">
            <div className="inline-block rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-1 text-xs font-extrabold uppercase">
              SpendWise Recovery
            </div>
            <h1 className="font-display text-xl font-extrabold">Something hiccuped!</h1>
            <p className="text-xs text-[#444444] font-medium">
              Your data is completely safe. Tap below to reload SpendWise cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-2xl bg-[#00D67D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-3 text-sm font-extrabold text-[#111111] cursor-pointer"
            >
              Reload SpendWise
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <MotionConfig
        reducedMotion="user"
        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      >
        <PrivacyProvider>
          <App />
        </PrivacyProvider>
      </MotionConfig>
    </ErrorBoundary>
  </StrictMode>
);
