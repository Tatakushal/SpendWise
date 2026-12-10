import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import {
  isWebAuthnSupported,
  registerHardwarePasskey,
  authenticateHardwarePasskey,
} from '../lib/webauthn';
import {
  sanitizeText,
  sanitizeEmail,
  checkRateLimit,
  generateSaltHex,
  derivePasswordHash,
} from '../utils/security';

const LOCAL_ACCOUNTS_KEY = 'spendwise_local_accounts_v1';
const LOCAL_SESSION_KEY = 'spendwise_local_session_v1';

// Legacy SHA-256 helper only for seamless migration of earlier local accounts
async function legacySha256(email, password) {
  const payload = `spendwise::${email.trim().toLowerCase()}::${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

function readLocalAccounts() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeLocalAccounts(accounts) {
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {}
}

function readLocalSession() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

export function useAuth() {
  const [user, setUser] = useState(() => (isFirebaseConfigured ? null : readLocalSession()));
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email, password) => {
    setAuthError('');
    const rl = checkRateLimit('auth_login', 5, 60000);
    if (!rl.allowed) {
      setAuthError(`Too many sign-in attempts. Please wait ${rl.retryAfterSec}s and try again.`);
      throw new Error('rate-limited');
    }
    const cleanEmail = sanitizeEmail(email);

    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        return;
      } catch (err) {
        setAuthError(formatAuthError(err.code));
        throw err;
      }
    }

    // Local account fallback with 100k-iteration PBKDF2-SHA256 verification
    const accounts = readLocalAccounts();
    const record = accounts[cleanEmail];
    let verified = false;
    if (record?.pbkdf2Hash && record?.salt) {
      const attempt = await derivePasswordHash(password, record.salt);
      verified = attempt === record.pbkdf2Hash;
    } else if (record?.passwordHash) {
      const legacyAttempt = await legacySha256(cleanEmail, password);
      verified = legacyAttempt === record.passwordHash;
    } else if (record?.password) {
      verified = record.password === password;
    }

    if (!record || !verified) {
      setAuthError('Invalid email or password. Please check and try again.');
      throw new Error('invalid-credential');
    }

    // Transparently upgrade any legacy record to 100k-iteration salted PBKDF2
    if (!record.pbkdf2Hash || !record.salt) {
      const salt = generateSaltHex();
      const pbkdf2Hash = await derivePasswordHash(password, salt);
      const upgraded = { ...record, salt, pbkdf2Hash };
      delete upgraded.password;
      delete upgraded.passwordHash;
      accounts[cleanEmail] = upgraded;
      writeLocalAccounts(accounts);
    }
    const localUser = {
      uid: record.uid,
      email: record.email,
      displayName: record.displayName,
      phone: record.phone || '',
      city: record.city || '',
      currency: record.currency || 'INR',
      authMethod: record.authMethod || 'Email & Password',
      createdAt: record.createdAt || new Date().toISOString().slice(0, 10),
      isLocalAccount: true,
    };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localUser));
    setUser(localUser);
  };

  const registerWithEmail = async (name, email, password, extraDetails = {}) => {
    setAuthError('');
    const rl = checkRateLimit('auth_register', 5, 60000);
    if (!rl.allowed) {
      setAuthError(`Too many sign-up attempts. Please wait ${rl.retryAfterSec}s and try again.`);
      throw new Error('rate-limited');
    }
    const cleanEmail = sanitizeEmail(email);
    const displayName = sanitizeText(name, 60) || cleanEmail.split('@')[0];
    const phone = sanitizeText(extraDetails.phone, 24);
    const city = sanitizeText(extraDetails.city, 60);
    const currency = extraDetails.currency || 'INR';
    const createdAt = new Date().toISOString().slice(0, 10);

    if (isFirebaseConfigured && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (displayName) {
          await updateProfile(cred.user, { displayName });
        }
        return cred.user;
      } catch (err) {
        setAuthError(formatAuthError(err.code));
        throw err;
      }
    }

    // Local account registration with 100,000-iteration salted PBKDF2-SHA256
    const accounts = readLocalAccounts();
    if (accounts[cleanEmail]) {
      setAuthError('An account with this email already exists. Try signing in instead.');
      throw new Error('email-already-in-use');
    }
    const uid = `local-${Date.now()}`;
    const salt = generateSaltHex();
    const pbkdf2Hash = await derivePasswordHash(password, salt);
    accounts[cleanEmail] = {
      uid,
      email: cleanEmail,
      displayName,
      phone,
      city,
      currency,
      authMethod: 'Email & Password',
      createdAt,
      salt,
      pbkdf2Hash,
    };
    writeLocalAccounts(accounts);

    const localUser = {
      uid,
      email: cleanEmail,
      displayName,
      phone,
      city,
      currency,
      authMethod: 'Email & Password',
      createdAt,
      isLocalAccount: true,
    };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localUser));
    setUser(localUser);
    return localUser;
  };

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError('Add your Firebase credentials to .env.local to enable Google Sign-In, or use Email & Password below.');
      throw new Error('firebase-not-configured');
    }
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err.code));
      throw err;
    }
  };

  const registerWithHardware = async (name, email, extraDetails = {}) => {
    setAuthError('');
    try {
      const record = await registerHardwarePasskey({ displayName: name, email });
      const hwUser = {
        uid: record.uid,
        email: email?.trim() || record.email,
        displayName: name?.trim() || record.displayName,
        phone: extraDetails.phone?.trim() || '',
        city: extraDetails.city?.trim() || '',
        currency: extraDetails.currency || 'INR',
        authMethod: 'Hardware Passkey',
        createdAt: new Date().toISOString().slice(0, 10),
        isLocalAccount: true,
        isHardwareAuth: true,
      };
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(hwUser));
      setUser(hwUser);
      return hwUser;
    } catch (err) {
      setAuthError(
        err?.name === 'NotAllowedError'
          ? 'Hardware prompt was cancelled or timed out. Please try again.'
          : err?.message || 'Could not register hardware passkey.'
      );
      throw err;
    }
  };

  const loginWithHardware = async () => {
    setAuthError('');
    try {
      const record = await authenticateHardwarePasskey();
      const hwUser = {
        uid: record.uid,
        email: record.email,
        displayName: record.displayName,
        isLocalAccount: true,
        isHardwareAuth: true,
      };
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(hwUser));
      setUser(hwUser);
      return hwUser;
    } catch (err) {
      setAuthError(
        err?.name === 'NotAllowedError'
          ? 'Hardware verification was cancelled. Please try again.'
          : err?.message || 'Could not verify hardware passkey.'
      );
      throw err;
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
      return;
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
    setUser(null);
  };

  return {
    user,
    loading,
    authError,
    clearError: () => setAuthError(''),
    isFirebaseConfigured,
    webAuthnSupported: isWebAuthnSupported(),
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    registerWithHardware,
    loginWithHardware,
    logout,
  };
}

function formatAuthError(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Auth settings.';
    default:
      return 'Could not complete sign-in. Please try again.';
  }
}
