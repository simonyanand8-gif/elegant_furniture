import crypto from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;

export function validatePasswordStrength(password) {
  if (typeof password !== 'string') {
    return { valid: false, message: 'Գաղտնաբառը պարտադիր է / Password is required' };
  }
  if (password.length < 10 || password.length > 128) {
    return { valid: false, message: 'Գաղտնաբառը պետք է լինի 10-ից 128 նիշ / Password must be 10-128 characters' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Անհրաժեշտ է առնվազն 1 մեծատառ / Must include at least 1 uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Անհրաժեշտ է առնվազն 1 փոքրատառ / Must include at least 1 lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Անհրաժեշտ է առնվազն 1 թիվ / Must include at least 1 number' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, message: 'Անհրաժեշտ է առնվազն 1 հատուկ նիշ (!@#$%^&*) / Must include at least 1 special character' };
  }
  return { valid: true };
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derivedKey = crypto.scryptSync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, nStr, rStr, pStr, saltHex, keyHex] = parts;
  const N = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) {
    return false;
  }

  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expectedKey = Buffer.from(keyHex, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, expectedKey.length, { N, r, p });
    if (derivedKey.length !== expectedKey.length) return false;
    return crypto.timingSafeEqual(derivedKey, expectedKey);
  } catch {
    return false;
  }
}
