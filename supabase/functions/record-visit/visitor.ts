const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const AUTOMATED =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|python|curl|wget/i;
const IPV6_GROUPS = 8;
const IPV6_NETWORK_GROUPS = 4;

function canonicalIpv6(ip: string): string | null {
  try {
    return new URL(`http://[${ip}]`).hostname.slice(1, -1);
  } catch {
    return null;
  }
}

export function visitorNetwork(ip: string): string | null {
  if (IPV4.test(ip)) return ip;
  const address = ip.includes(':') ? canonicalIpv6(ip) : null;
  if (!address) return null;
  const [head = '', tail = ''] = address.split('::');
  const before = head ? head.split(':') : [];
  const after = tail ? tail.split(':') : [];
  const zeros = Array<string>(IPV6_GROUPS - before.length - after.length).fill(
    '0'
  );
  return [...before, ...zeros, ...after]
    .slice(0, IPV6_NETWORK_GROUPS)
    .join(':');
}

export function isAutomated(userAgent: string | null): boolean {
  return !userAgent || AUTOMATED.test(userAgent);
}
