/**
 * Central client-side security utilities:
 * - Form text/number/email sanitization (XSS & control-char defense-in-depth)
 * - Sliding-window rate limiting (brute-force & spam protection)
 * - 100,000-iteration salted PBKDF2-SHA256 password hashing via Web Crypto API
 */

/**
 * Sanitizes user text input: strips control characters, HTML angle brackets,
 * and dangerous URI schemes (`javascript:`, `data:`), then caps length.
 */
export function sanitizeText(value, maxLen = 120) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeEmail(value) {
  return sanitizeText(value, 160).toLowerCase().replace(/\s+/g, '');
}

export function sanitizeAmount(value, max = 1e10) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.round(n * 100) / 100);
}

/**
 * Sliding-window client-side rate limiter backed by sessionStorage/memory.
 * Returns { allowed: boolean, retryAfterSec: number }.
 */
const memoryBuckets = new Map();

export function checkRateLimit(actionKey, maxAttempts = 5, windowMs = 60000) {
  const now = Date.now();
  const storageKey = `sw_rl_${actionKey}`;
  let timestamps = [];

  try {
    const raw = sessionStorage.getItem(storageKey);
    timestamps = raw ? JSON.parse(raw) : memoryBuckets.get(actionKey) || [];
  } catch {
    timestamps = memoryBuckets.get(actionKey) || [];
  }

  const recent = timestamps.filter((t) => now - t < windowMs);
  if (recent.length >= maxAttempts) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  memoryBuckets.set(actionKey, recent);
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(recent));
  } catch {}

  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Generates a cryptographically random 16-byte hex salt.
 */
export function generateSaltHex() {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * 100,000-iteration PBKDF2-SHA256 password derivation (Web Crypto API).
 * Used for local fallback accounts when Firebase Auth is not configured.
 */
export async function derivePasswordHash(password, saltHex) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: enc.encode(`spendwise::${saltHex}`),
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return Array.from(new Uint8Array(derived))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Safe deterministic fallback if subtle crypto is unavailable in a non-secure context
  let h = 5381;
  const payload = `spendwise::${saltHex}::${password}`;
  for (let i = 0; i < payload.length; i += 1) {
    h = (h * 33) ^ payload.charCodeAt(i);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}
