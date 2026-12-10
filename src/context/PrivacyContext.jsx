import { createContext, useContext, useEffect, useState } from 'react';

const PrivacyContext = createContext({
  privacyMode: false,
  togglePrivacy: () => {},
});

export function PrivacyProvider({ children }) {
  const [privacyMode, setPrivacyMode] = useState(() => {
    try {
      return localStorage.getItem('spendwise_privacy_v1') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('privacy-mode', privacyMode);
    try {
      localStorage.setItem('spendwise_privacy_v1', String(privacyMode));
    } catch {}
  }, [privacyMode]);

  const togglePrivacy = () => setPrivacyMode((v) => !v);

  return (
    <PrivacyContext.Provider value={{ privacyMode, togglePrivacy }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}
