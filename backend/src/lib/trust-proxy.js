import net from 'node:net';

/**
 * Safe Express `trust proxy` parsing (LM-285).
 *
 * Accepts false/empty (default: ignore proxy headers), a positive hop count,
 * or a comma-separated list of explicit IP addresses/CIDR subnets. Wildcards
 * and boolean `true` are rejected: trusting every hop lets clients spoof
 * X-Forwarded-For and bypass the per-IP rate limits (LM-274).
 */
export function parseTrustProxy(value) {
  if (value === undefined || value === null) return false;

  const raw = String(value).trim();
  if (raw === '' || raw.toLowerCase() === 'false') return false;

  if (/^\d+$/.test(raw)) {
    const hops = Number(raw);
    if (hops < 1 || hops > 10) {
      throw new Error('TRUST_PROXY hop count must be between 1 and 10');
    }
    return hops;
  }

  const entries = raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (entries.length === 0) {
    throw new Error('TRUST_PROXY must be false, a hop count, or a list of IP addresses/subnets');
  }

  for (const entry of entries) {
    if (entry === '*') {
      throw new Error('TRUST_PROXY cannot use the wildcard "*"');
    }

    const [address, prefix, extra] = entry.split('/');
    const version = net.isIP(address);
    if (extra !== undefined || !version) {
      throw new Error(`TRUST_PROXY must list IP addresses or CIDR subnets, got: ${entry}`);
    }
    if (prefix !== undefined) {
      const maxPrefix = version === 4 ? 32 : 128;
      if (!/^\d+$/.test(prefix) || Number(prefix) > maxPrefix) {
        throw new Error(`Invalid TRUST_PROXY subnet prefix: ${entry}`);
      }
    }
  }

  return entries;
}
