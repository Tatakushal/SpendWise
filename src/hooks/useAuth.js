import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  fetchSignInMethodsForEmail,
  getAdditionalUserInfo,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
} from 'firebase/auth';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { isNativeApp } from '../lib/nativeBridge';
import { doc, collection, getDocs, writeBatch, deleteDoc } from 'firebase/firestore';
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
  const [authErrorCode, setAuthErrorCode] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      try {
        if (firebaseUser) localStorage.setItem('spendwise_has_session_v1', '1');
        else localStorage.removeItem('spendwise_has_session_v1');
      } catch {}
      setLoading(false);
    });

    // Complete any pending native mobile Google redirect sign-in
    getRedirectResult(auth).catch(() => {});

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email, password) => {
    setAuthError('');
    setAuthErrorCode('');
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
        if (err.code === 'auth/user-not-found') {
          setAuthErrorCode('account-not-found');
          setAuthError(`No SpendWise account found for ${cleanEmail}. Create an account first.`);
        } else if (err.code === 'auth/invalid-credential') {
          let methods = null;
          try {
            methods = await fetchSignInMethodsForEmail(auth, cleanEmail);
          } catch {}
          if (Array.isArray(methods) && methods.length === 0) {
            setAuthErrorCode('account-or-password');
            setAuthError('No account found for this email, or incorrect password.');
          } else {
            setAuthErrorCode('wrong-password');
            setAuthError('Incorrect password for this account. Please try again.');
          }
        } else {
          setAuthErrorCode(err.code || '');
          setAuthError(formatAuthError(err.code));
        }
        throw err;
      }
    }

    // Local account fallback with 100k-iteration PBKDF2-SHA256 verification
    const accounts = readLocalAccounts();
    const record = accounts[cleanEmail];
    if (!record) {
      setAuthErrorCode('account-not-found');
      setAuthError(`No SpendWise account found for ${cleanEmail}. Create an account first.`);
      throw new Error('user-not-found');
    }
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

    if (!verified) {
      setAuthErrorCode('wrong-password');
      setAuthError('Incorrect password for this account. Please try again.');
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
    setAuthErrorCode('');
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
        if (err.code === 'auth/email-already-in-use') {
          setAuthErrorCode('account-exists');
        }
        setAuthError(formatAuthError(err.code));
        throw err;
      }
    }

    // Local account registration with 100,000-iteration salted PBKDF2-SHA256
    const accounts = readLocalAccounts();
    if (accounts[cleanEmail]) {
      setAuthErrorCode('account-exists');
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

  const loginWithGoogle = async (intent = 'login') => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError('Add your Firebase credentials to .env.local to enable Google Sign-In, or use Email & Password below.');
      throw new Error('firebase-not-configured');
    }
    setAuthError('');
    setAuthErrorCode('');
    try {
      if (isNativeApp()) {
        await signInWithRedirect(auth, googleProvider);
        return { user: null, isNewUser: false, redirected: true };
      }
      const cred = await signInWithPopup(auth, googleProvider);
      const isNew = Boolean(getAdditionalUserInfo(cred)?.isNewUser);
      if (intent === 'login' && isNew) {
        const attemptedEmail = cred.user?.email || 'this Google account';
        try {
          await deleteUser(cred.user);
        } catch {
          await signOut(auth);
        }
        setAuthErrorCode('account-not-found');
        setAuthError(`No SpendWise account found for ${attemptedEmail}. Click "Create Account" to sign up first!`);
        throw new Error('account-not-found');
      }
      return { user: cred.user, isNewUser: isNew };
    } catch (err) {
      if (err?.message === 'account-not-found') {
        throw err;
      }
      setAuthErrorCode(err.code || '');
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

  const resetPassword = async (email) => {
    setAuthError('');
    setAuthErrorCode('');
    const rl = checkRateLimit('auth_reset', 3, 60000);
    if (!rl.allowed) {
      setAuthError(`Too many reset requests. Please wait ${rl.retryAfterSec}s.`);
      throw new Error('rate-limited');
    }
    const cleanEmail = sanitizeEmail(email);
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAuthError('Enter your email address first so we can send a password reset link.');
      throw new Error('invalid-email');
    }
    if (isFirebaseConfigured && auth) {
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        return true;
      } catch (err) {
        setAuthError(formatAuthError(err.code));
        throw err;
      }
    }
    setAuthError('Password reset emails require live Firebase Cloud Auth.');
    throw new Error('firebase-not-configured');
  };

  const resendVerificationEmail = async () => {
    if (!isFirebaseConfigured || !auth?.currentUser) return false;
    const rl = checkRateLimit('auth_verify', 2, 60000);
    if (!rl.allowed) return false;
    await sendEmailVerification(auth.currentUser);
    return true;
  };

  const deleteAccount = async ({ password = '' } = {}) => {
    setAuthError('');
    setAuthErrorCode('');
    const uid = auth?.currentUser?.uid || user?.uid;

    if (isFirebaseConfigured && auth?.currentUser) {
      const currentUser = auth.currentUser;
      const providerIds = (currentUser.providerData || []).map((p) => p.providerId);
      const isPasswordUser = providerIds.includes('password');
      const isGoogleUser = providerIds.includes('google.com');

      const makeNeedsPasswordErr = () => {
        const e = new Error('For security, enter your account password below to confirm permanent deletion.');
        e.code = 'requires-password';
        return e;
      };

      const wipeFirestoreBestEffort = async () => {
        if (!db || !uid) return;
        try {
          await Promise.race([
            (async () => {
              try {
                const txSnap = await getDocs(collection(db, 'users', uid, 'transactions'));
                if (!txSnap.empty) {
                  for (let i = 0; i < txSnap.docs.length; i += 400) {
                    const batch = writeBatch(db);
                    txSnap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
                    await batch.commit();
                  }
                }
              } catch {}
              await deleteDoc(doc(db, 'users', uid));
            })(),
            new Promise((resolve) => setTimeout(resolve, 4000)),
          ]);
        } catch {}
      };

      try {
        // 1. If password was provided, re-authenticate immediately
        if (password && isPasswordUser && currentUser.email) {
          const cred = EmailAuthProvider.credential(currentUser.email, password);
          await reauthenticateWithCredential(currentUser, cred);
        } else {
          // Check if login is older than 4 minutes so we re-auth BEFORE wiping Firestore
          const lastSignInMs = currentUser.metadata?.lastSignInTime
            ? Date.parse(currentUser.metadata.lastSignInTime)
            : 0;
          const isRecent = lastSignInMs > 0 && Date.now() - lastSignInMs < 4 * 60 * 1000;
          if (!isRecent) {
            if (isGoogleUser && googleProvider) {
              await reauthenticateWithPopup(currentUser, googleProvider);
            } else if (isPasswordUser) {
              throw makeNeedsPasswordErr();
            }
          }
        }

        // 2. Wipe Firestore cloud document, then permanently delete Auth user
        await wipeFirestoreBestEffort();
        await deleteUser(currentUser);
      } catch (err) {
        if (err?.code === 'requires-password') {
          setAuthError(err.message);
          throw err;
        }
        if (err?.code === 'auth/requires-recent-login') {
          if (isGoogleUser && googleProvider) {
            try {
              await reauthenticateWithPopup(currentUser, googleProvider);
              await wipeFirestoreBestEffort();
              await deleteUser(currentUser);
            } catch (reauthErr) {
              const msg = formatAuthError(reauthErr?.code) || 'Could not re-verify Google sign-in. Please sign out, sign back in, and retry.';
              setAuthError(msg);
              throw new Error(msg);
            }
          } else if (isPasswordUser) {
            const needPw = makeNeedsPasswordErr();
            setAuthError(needPw.message);
            throw needPw;
          } else {
            const msg = 'For security, please sign out and sign back in once, then click Delete Account again.';
            setAuthError(msg);
            throw new Error(msg);
          }
        } else {
          const msg = formatAuthError(err?.code) || err?.message || 'Could not delete account right now.';
          setAuthError(msg);
          throw new Error(msg);
        }
      }

      setUser(null);
    } else {
      if (user?.email) {
        const accounts = readLocalAccounts();
        delete accounts[sanitizeEmail(user.email)];
        writeLocalAccounts(accounts);
      }
      localStorage.removeItem(LOCAL_SESSION_KEY);
      setUser(null);
    }

    // Wipe user-scoped local caches, onboarding flag & App Lock
    try {
      if (uid) {
        localStorage.removeItem(`spendwise_user_state_${uid}`);
        localStorage.removeItem(`spendwise_subscriptions_v1_${uid}`);
      }
      localStorage.removeItem(LOCAL_SESSION_KEY);
      localStorage.removeItem('spendwise_has_session_v1');
      localStorage.removeItem('spendwise_app_lock_v1');
      localStorage.removeItem('spendwise_onboarded_v1');
    } catch {}
    return true;
  };

  const logout = async () => {
    try {
      localStorage.removeItem('spendwise_has_session_v1');
    } catch {}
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
    authErrorCode,
    clearError: () => {
      setAuthError('');
      setAuthErrorCode('');
    },
    isFirebaseConfigured,
    webAuthnSupported: isWebAuthnSupported(),
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    registerWithHardware,
    loginWithHardware,
    resetPassword,
    resendVerificationEmail,
    deleteAccount,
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
    case 'auth/popup-blocked':
      return 'Popup was blocked (common inside mobile apps). Use Email & Password above, or allow popups.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google popup is not supported in this mobile WebView. Please sign in with Email & Password above.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled in Firebase Console → Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Auth settings.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Firebase. Please check your connection and try again.';
    default:
      return code ? `Could not complete sign-in (${code}). Please try again.` : 'Could not complete sign-in. Please try again.';
  }
}
