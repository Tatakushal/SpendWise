/**
 * Real browser WebAuthn / Passkey helper supporting:
 * - Windows Hello (Fingerprint / Face / PIN)
 * - Apple Touch ID / Face ID
 * - FIDO2 USB Hardware Security Keys (YubiKey, Titan, etc.)
 * Works natively on HTTPS and http://localhost.
 */

const PASSKEY_REGISTRY_KEY = 'spendwise_webauthn_passkeys_v1';

export function isWebAuthnSupported() {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials?.create) &&
    Boolean(navigator.credentials?.get)
  );
}

function bufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function readRegistry() {
  try {
    return JSON.parse(localStorage.getItem(PASSKEY_REGISTRY_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeRegistry(list) {
  try {
    localStorage.setItem(PASSKEY_REGISTRY_KEY, JSON.stringify(list));
  } catch {}
}

export function getRegisteredPasskeys() {
  return readRegistry();
}

export async function registerHardwarePasskey({ displayName, email }) {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn hardware sign-in is not supported in this browser.');
  }

  const cleanName = displayName?.trim() || email?.split('@')[0] || 'SpendWise User';
  const cleanEmail = email?.trim().toLowerCase() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@passkey.local`;
  const uid = `hw-${Date.now()}`;

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const userIdBytes = new TextEncoder().encode(uid);

  const credential = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: 'SpendWise',
        id: window.location.hostname,
      },
      user: {
        id: userIdBytes,
        name: cleanEmail,
        displayName: cleanName,
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        userVerification: 'preferred',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    },
  });

  if (!credential) {
    throw new Error('Hardware key registration was cancelled.');
  }

  const credentialId = bufferToBase64Url(credential.rawId);
  const record = {
    credentialId,
    uid,
    displayName: cleanName,
    email: cleanEmail,
    createdAt: new Date().toISOString(),
  };

  const registry = readRegistry();
  writeRegistry([record, ...registry]);
  return record;
}

export async function authenticateHardwarePasskey() {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn hardware sign-in is not supported in this browser.');
  }

  const registry = readRegistry();
  if (registry.length === 0) {
    throw new Error('No hardware passkey registered on this device yet. Create an account with Hardware Passkey first.');
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const allowCredentials = registry.map((r) => ({
    type: 'public-key',
    id: base64UrlToBuffer(r.credentialId),
  }));

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials,
      userVerification: 'preferred',
      timeout: 60000,
    },
  });

  if (!assertion) {
    throw new Error('Hardware authentication was cancelled.');
  }

  const matchedId = bufferToBase64Url(assertion.rawId);
  const matched = registry.find((r) => r.credentialId === matchedId) || registry[0];
  return matched;
}
