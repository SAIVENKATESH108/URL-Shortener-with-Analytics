import crypto from 'crypto';

const BASE62_CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BASE62_LENGTH = BASE62_CHARS.length; // 62

/**
 * Generate a random Base62 string of specified length (default 6).
 * 62^6 = 56,800,235,584 possible unique short codes.
 *
 * @param {number} length
 * @returns {string}
 */
export function generateBase62Code(length = 6) {
  const bytes = crypto.randomBytes(length);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += BASE62_CHARS[bytes[i] % BASE62_LENGTH];
  }
  return result;
}

/**
 * Check if a code matches the base62 6-character format.
 * @param {string} code
 * @returns {boolean}
 */
export function isValidBase62Code(code) {
  return /^[0-9a-zA-Z]{6,10}$/.test(code);
}
