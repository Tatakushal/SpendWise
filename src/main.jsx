import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import { PrivacyProvider } from './context/PrivacyContext';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig
      reducedMotion="user"
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
    >
      <PrivacyProvider>
        <App />
      </PrivacyProvider>
    </MotionConfig>
  </StrictMode>
);
