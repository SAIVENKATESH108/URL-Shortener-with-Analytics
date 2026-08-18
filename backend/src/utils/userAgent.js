import { UAParser } from 'ua-parser-js';

/**
 * Parse a raw User-Agent string into normalized browser, OS, and device info.
 *
 * @param {string} userAgentString
 * @returns {{ browser: string, os: string, device: string }}
 */
export function parseUserAgent(userAgentString) {
  if (!userAgentString) {
    return {
      browser: 'Unknown',
      os: 'Unknown',
      device: 'Desktop',
    };
  }

  const parser = new UAParser(userAgentString);
  const browserData = parser.getBrowser();
  const osData = parser.getOS();
  const deviceData = parser.getDevice();

  const browser = browserData.name
    ? `${browserData.name}${browserData.major ? ` ${browserData.major}` : ''}`
    : 'Other';

  const os = osData.name
    ? `${osData.name}${osData.version ? ` ${osData.version}` : ''}`
    : 'Other';

  const device = deviceData.type
    ? deviceData.type.charAt(0).toUpperCase() + deviceData.type.slice(1)
    : 'Desktop';

  return { browser, os, device };
}

/**
 * Normalize referrer header into clean domain name.
 * e.g., "https://www.google.com/search?q=..." -> "google.com"
 *
 * @param {string|undefined} referrer
 * @returns {string}
 */
export function normalizeReferrer(referrer) {
  if (!referrer || referrer.trim() === '') {
    return 'Direct / None';
  }

  try {
    const url = new URL(referrer);
    return url.hostname.replace(/^www\./, '');
  } catch {
    return referrer.slice(0, 100);
  }
}
