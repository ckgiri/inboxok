/**
 * inboxok — email validation for forms. Syntax, disposable domains and typo suggestions,
 * synchronous and with no DNS, so it runs the same in browsers, edge runtimes and Node.
 *
 *   inboxok('ana@gmial.com')  // { valid: true, suggestion: 'ana@gmail.com', message: 'Did you mean ana@gmail.com?', ... }
 *   inboxok('ana@mailinator.com').reason  // 'disposable'
 *   isEmail('ana@example.com')            // true
 */

import { DISPOSABLE, FREE, POPULAR, ROLE, TLD_TYPOS } from './data';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Why an address was rejected.
 *
 * - `'empty'`: nothing entered (also `null` / `undefined`).
 * - `'syntax'`: the address is malformed: no `@`, spaces, bad characters, misplaced dots...
 * - `'too_long'`: over 64 bytes before the `@`, 254 in total, or a domain label over 63.
 * - `'domain'`: the part after the `@` is not a valid domain name.
 * - `'tld'`: the domain has no ending (`ana@gmail`) or an invalid one (`ana@example.c0m`).
 * - `'ip'`: an IP address instead of a domain, and `allowIp` is off.
 * - `'unicode'`: a non-ASCII character, and `allowUnicode` is off.
 * - `'disposable'`: a throwaway inbox provider (with `blockDisposable`, on by default).
 * - `'blocked'`: the domain is in `blockDomains`.
 * - `'free'`: a free consumer provider such as Gmail (with `blockFree`).
 * - `'role'`: a shared mailbox such as `admin@` or `noreply@` (with `blockRole`).
 */
export type Reason =
  | 'empty'
  | 'syntax'
  | 'too_long'
  | 'domain'
  | 'tld'
  | 'ip'
  | 'unicode'
  | 'disposable'
  | 'blocked'
  | 'free'
  | 'role';

/** Keys of the `messages` option: every `Reason`, plus `'suggestion'` for the *Did you mean...?* text. */
export type MessageKey = Reason | 'suggestion';

export interface ValidateOptions {
  /** Accept non-ASCII letters (`josé@exämple.de`, `用户@例子.中国`). Default `true`. */
  allowUnicode?: boolean;
  /** Accept quoted local parts (`"john doe"@example.com`). Default `false`. */
  allowQuoted?: boolean;
  /** Accept IP addresses instead of a domain (`ana@[192.168.0.1]`, `ana@[IPv6:::1]`). Default `false`. */
  allowIp?: boolean;
  /** Require a dot and a valid ending in the domain. Set `false` to accept `ana@localhost`. Default `true`. */
  requireTld?: boolean;
  /** Reject throwaway inbox providers (Mailinator, 10 Minute Mail, Guerrilla Mail...). Default `true`. */
  blockDisposable?: boolean;
  /** Reject free consumer providers (Gmail, Outlook, Yahoo...): for "use your work email" forms. Default `false`. */
  blockFree?: boolean;
  /** Reject shared role mailboxes (`admin@`, `noreply@`, `support@`...). Default `false`. */
  blockRole?: boolean;
  /** Extra domains to reject with reason `'blocked'`. Subdomains match too. */
  blockDomains?: readonly string[];
  /** Domains that are never flagged as disposable, blocked or free, and never get a typo suggestion. Subdomains match too. */
  allowDomains?: readonly string[];
  /** Suggest corrections for misspelled domains (`gmial.com` → `gmail.com`). Default `true`. */
  suggest?: boolean;
  /** Extra domains for typo suggestions, checked before the built-in list (e.g. your company's domain). */
  domains?: readonly string[];
  /**
   * Replace the built-in English messages. Placeholders: `{email}`, `{local}`, `{domain}`, `{suggestion}`.
   * Setting a reason replaces every message for that reason (the built-in ones are more specific,
   * e.g. *Email address is missing an @.* for `'syntax'`).
   */
  messages?: Partial<Record<MessageKey, string>>;
}

interface ResultBase {
  /** The address, trimmed, with the domain lowercased (and Unicode in NFC form). The local part keeps its case. */
  email: string;
  /** The part before the `@` (`''` if there is none). */
  local: string;
  /** The lowercased part after the `@` (`''` if there is none). */
  domain: string;
  /** A message to show the user. `''` for a valid address without a suggestion. */
  message: string;
  /** The corrected address when the domain looks misspelled: `'ana@gmail.com'` for `'ana@gmial.com'`. */
  suggestion?: string;
  /** The domain is a known throwaway inbox provider (even when `blockDisposable` is off). */
  disposable: boolean;
  /** The domain is a free consumer provider such as Gmail (even when `blockFree` is off). */
  free: boolean;
  /** The local part is a shared role mailbox such as `admin` (even when `blockRole` is off). */
  role: boolean;
}

export interface ValidResult extends ResultBase {
  valid: true;
  reason?: undefined;
}

export interface InvalidResult extends ResultBase {
  valid: false;
  reason: Reason;
}

export type ValidationResult = ValidResult | InvalidResult;

export interface NormalizeOptions {
  /** Lowercase the local part too. Almost every provider ignores case. Default `true`. */
  lowercase?: boolean;
  /** Remove `+tags`: `ana+news@example.com` → `ana@example.com`. Default `true`. */
  plusTags?: boolean;
  /** Gmail ignores dots: `a.n.a@gmail.com` → `ana@gmail.com`, and `googlemail.com` → `gmail.com`. Default `true`. */
  gmailDots?: boolean;
}

export interface SuggestOptions {
  /** Extra domains to suggest, checked before the built-in list. */
  domains?: readonly string[];
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const list = (s: string): readonly string[] => Object.freeze(s.split(' '));

/** The built-in list of disposable (throwaway) inbox domains. Subdomains of these match too. */
export const disposableDomains = list(DISPOSABLE);
/** The built-in list of free consumer email providers and ISPs. */
export const freeProviders = list(FREE);
/** The built-in domains used for typo suggestions, most popular first. */
export const popularDomains = list(POPULAR);
/** The built-in role mailbox names, without `.`, `-` and `_` (`no-reply` is matched as `noreply`). */
export const roleAccounts = list(ROLE);

const DISPOSABLE_SET = new Set(disposableDomains);
const FREE_SET = new Set(freeProviders);
const ROLE_SET = new Set(roleAccounts);
const TLD_FIX = new Map(Object.entries(TLD_TYPOS));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const MAX_INPUT = 1024; // anything longer is rejected before parsing
const ATEXT = "!#$%&'*+-/=?^_`{|}~";
const SPACE = /\s|\p{Z}/u;
const INVISIBLE = /\p{C}/u;
const WORD = /[\p{L}\p{M}\p{N}]/u;
const LETTERS = /^[\p{L}\p{M}]+$/u;
const NON_ASCII = /[^\x00-\x7f]/;
const HEX4 = /^[0-9a-f]{1,4}$/i;
const PLACEHOLDER = /\{(email|local|domain|suggestion|char)\}/g;

const isAlnum = (c: number) => (c >= 48 && c <= 57) || (c >= 97 && c <= 122) || (c >= 65 && c <= 90);

/** Length in UTF-8 bytes. */
const utf8Length = (s: string): number => {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }
  return n;
};

const domainOf = (s: string): string => {
  const at = s.lastIndexOf('@');
  return (at < 0 ? s : s.slice(at + 1)).trim().toLowerCase();
};

/** `'@Example.com'`, `'*.example.com'`, `'.example.com'` → `'example.com'`. */
const cleanDomain = (s: string): string => {
  let d = String(s).trim().toLowerCase();
  if (d.startsWith('@')) d = d.slice(1);
  if (d.startsWith('*.')) d = d.slice(2);
  if (d.startsWith('.')) d = d.slice(1);
  return d;
};

const setCache = new WeakMap<readonly string[], Set<string>>();
const toSet = (domains: readonly string[] | undefined): Set<string> | undefined => {
  if (!domains || domains.length === 0) return undefined;
  let set = setCache.get(domains);
  if (!set) setCache.set(domains, (set = new Set(domains.map(cleanDomain))));
  return set;
};

/** True if `domain` or one of its parent domains is in `set`. */
const matchSuffix = (domain: string, set: Set<string> | undefined): boolean => {
  if (!set || domain.length > 253) return false;
  for (let d = domain; ; ) {
    if (set.has(d)) return true;
    const dot = d.indexOf('.');
    if (dot < 0) return false;
    d = d.slice(dot + 1);
  }
};

const isIPv4 = (s: string): boolean => {
  const parts = s.split('.');
  return (
    parts.length === 4 &&
    parts.every((p) => p.length > 0 && p.length <= 3 && /^\d+$/.test(p) && (p === '0' || p[0] !== '0') && +p <= 255)
  );
};

const isIPv6 = (s: string): boolean => {
  if (s.length < 2 || s.length > 45) return false;
  if (s.includes('.')) {
    // IPv4-mapped tail: ::ffff:192.0.2.1 counts as two groups
    const colon = s.lastIndexOf(':');
    if (colon < 0 || !isIPv4(s.slice(colon + 1))) return false;
    s = s.slice(0, colon + 1) + '0:0';
  }
  const gap = s.indexOf('::');
  if (gap < 0) {
    const groups = s.split(':');
    return groups.length === 8 && groups.every((g) => HEX4.test(g));
  }
  if (s.indexOf('::', gap + 1) >= 0) return false;
  const head = s.slice(0, gap);
  const tail = s.slice(gap + 2);
  const groups = [...(head ? head.split(':') : []), ...(tail ? tail.split(':') : [])];
  return groups.length <= 7 && groups.every((g) => HEX4.test(g));
};

// Punycode (RFC 3492), used only to measure Unicode labels against the 63-byte DNS limit.
const punycodeLength = (label: string): number => {
  const cps = Array.from(label, (ch) => ch.codePointAt(0)!);
  let out = 0;
  for (const c of cps) if (c < 0x80) out++;
  const basic = out;
  if (basic) out++; // delimiter
  let n = 128;
  let delta = 0;
  let bias = 72;
  for (let h = basic; h < cps.length; ) {
    let m = Infinity;
    for (const c of cps) if (c >= n && c < m) m = c;
    delta += (m - n) * (h + 1);
    n = m;
    for (const c of cps) {
      if (c < n) delta++;
      if (c === n) {
        let q = delta;
        for (let k = 36; ; k += 36) {
          const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
          if (q < t) break;
          out++;
          q = Math.floor((q - t) / (36 - t));
        }
        out++;
        // adapt
        let d = h === basic ? Math.floor(delta / 700) : delta >> 1;
        d += Math.floor(d / (h + 1));
        let k = 0;
        for (; d > 455; k += 36) d = Math.floor(d / 35);
        bias = Math.floor(k + (36 * d) / (d + 38));
        delta = 0;
        h++;
      }
    }
    delta++;
    n++;
  }
  return out + 4; // 'xn--'
};

/** Optimal string alignment distance (Levenshtein + adjacent swaps), giving up above `max`. */
const distance = (a: string, b: string, max: number): number => {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2]! + 1);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length]!;
};

// ---------------------------------------------------------------------------
// Syntax
// ---------------------------------------------------------------------------

type Fail = readonly [reason: Reason, message: string, char?: string];

const MSG: Record<MessageKey, string> = {
  empty: 'Enter an email address.',
  syntax: 'Enter a valid email address.',
  too_long: 'This email address is too long.',
  domain: 'The domain "{domain}" is not valid.',
  tld: 'The domain "{domain}" needs an ending like .com.',
  ip: 'Use a domain name, not an IP address.',
  unicode: 'Email address can\'t contain "{char}".',
  disposable: 'Disposable email addresses are not allowed.',
  blocked: 'Email addresses from {domain} are not allowed.',
  free: 'Use your work email address.',
  role: 'Use a personal email address, not a shared one like {local}@.',
  suggestion: 'Did you mean {suggestion}?',
};

const DOUBLE_DOT = "Email address can't contain two dots in a row.";

const badChar = (ch: string, reason: Reason): Fail => {
  if (ch === '@') return ['syntax', 'Email address can only have one @.'];
  if (SPACE.test(ch)) return [reason, "Email address can't contain spaces."];
  if (INVISIBLE.test(ch)) return [reason, 'Email address contains an invisible or control character.'];
  return [reason, 'Email address can\'t contain "{char}".', ch];
};

/** Checks a non-ASCII character. */
const checkUnicode = (ch: string, reason: Reason, allowUnicode: boolean, word: boolean): Fail | undefined => {
  if (SPACE.test(ch) || INVISIBLE.test(ch) || (word && !WORD.test(ch))) return badChar(ch, reason);
  if (!allowUnicode) return ['unicode', MSG.unicode, ch];
  return undefined;
};

const checkDotAtom = (local: string, allowUnicode: boolean): Fail | undefined => {
  if (local[0] === '.' || local[local.length - 1] === '.') {
    return ['syntax', "The part before the @ can't start or end with a dot."];
  }
  let dot = false;
  for (const ch of local) {
    if (ch === '.') {
      if (dot) return ['syntax', DOUBLE_DOT];
      dot = true;
      continue;
    }
    dot = false;
    const c = ch.codePointAt(0)!;
    if (c < 0x80) {
      if (!isAlnum(c) && !ATEXT.includes(ch)) return badChar(ch, 'syntax');
    } else {
      const fail = checkUnicode(ch, 'syntax', allowUnicode, false);
      if (fail) return fail;
    }
  }
  return undefined;
};

/** `inner` is the text between the quotes. */
const checkQuoted = (inner: string, allowUnicode: boolean): Fail | undefined => {
  let escaped = false;
  for (const ch of inner) {
    const c = ch.codePointAt(0)!;
    if (c >= 0x80) {
      if (INVISIBLE.test(ch)) return badChar(ch, 'syntax');
      if (!allowUnicode) return ['unicode', MSG.unicode, ch];
    } else if (c < 32 || c === 127) {
      return badChar(ch, 'syntax');
    } else if (!escaped && ch === '\\') {
      escaped = true;
      continue;
    }
    escaped = false;
  }
  return undefined;
};

interface Parsed {
  email: string;
  local: string;
  domain: string;
  quoted: boolean;
  ip: boolean;
  /** The local part is fine (a typo suggestion for the domain makes sense). */
  localOk: boolean;
  fail?: Fail;
}

interface SyntaxOptions {
  allowUnicode: boolean;
  allowQuoted: boolean;
  allowIp: boolean;
  requireTld: boolean;
}

const checkDomain = (domain: string, o: SyntaxOptions): { fail?: Fail; ip?: boolean; length: number } => {
  if (!domain) return { fail: ['domain', 'Enter the domain after the @, like example.com.'], length: 0 };

  if (domain[0] === '[') {
    if (domain[domain.length - 1] !== ']') return { fail: ['domain', MSG.domain], length: 0 };
    if (!o.allowIp) return { fail: ['ip', MSG.ip], length: 0 };
    const inner = domain.slice(1, -1);
    const ok = inner.startsWith('ipv6:') ? isIPv6(inner.slice(5)) : isIPv4(inner);
    return ok ? { ip: true, length: domain.length } : { fail: ['domain', 'The IP address {domain} is not valid.'], length: 0 };
  }

  if (domain[0] === '.' || domain[domain.length - 1] === '.') {
    return { fail: ['domain', "The domain can't start or end with a dot."], length: 0 };
  }

  const labels = domain.split('.');
  let length = labels.length - 1; // the dots
  for (const label of labels) {
    if (!label) return { fail: ['domain', DOUBLE_DOT], length: 0 };
    let ascii = true;
    for (const ch of label) {
      const c = ch.codePointAt(0)!;
      if (c < 0x80) {
        if (!isAlnum(c) && ch !== '-') return { fail: badChar(ch, 'domain'), length: 0 };
      } else {
        ascii = false;
        const fail = checkUnicode(ch, 'domain', o.allowUnicode, true);
        if (fail) return { fail, length: 0 };
      }
    }
    if (label[0] === '-' || label[label.length - 1] === '-') {
      return { fail: ['domain', "Domain names can't start or end with a hyphen."], length: 0 };
    }
    const size = ascii ? label.length : punycodeLength(label);
    if (size > 63) return { fail: ['too_long', 'The domain name is too long.'], length: 0 };
    length += size;
  }
  if (length > 253) return { fail: ['too_long', 'The domain name is too long.'], length: 0 };

  if (isIPv4(domain)) return o.allowIp ? { ip: true, length } : { fail: ['ip', MSG.ip], length: 0 };

  const tld = labels[labels.length - 1]!;
  if (labels.length === 1) return o.requireTld ? { fail: ['tld', MSG.tld], length: 0 } : { length };
  const validTld = NON_ASCII.test(tld)
    ? LETTERS.test(tld) && Array.from(tld).length >= 2
    : tld.startsWith('xn--')
      ? tld.length > 4
      : tld.length >= 2 && /^[a-z]+$/.test(tld);
  if (!validTld) return { fail: ['tld', 'The domain "{domain}" has an invalid ending.'], length: 0 };
  return { length };
};

const parse = (input: string, o: SyntaxOptions): Parsed => {
  let email = input.trim();
  const result: Parsed = { email, local: '', domain: '', quoted: false, ip: false, localOk: false };
  if (!email) return { ...result, fail: ['empty', MSG.empty] };
  if (email.length > MAX_INPUT) return { ...result, fail: ['too_long', MSG.too_long] };
  if (NON_ASCII.test(email)) email = result.email = email.normalize('NFC');

  // Split into local and domain parts
  let at: number;
  let fail: Fail | undefined;
  const quoted = email[0] === '"';
  if (quoted) {
    let end = -1;
    for (let i = 1; i < email.length; i++) {
      if (email[i] === '\\') i++;
      else if (email[i] === '"') {
        end = i;
        break;
      }
    }
    at = end + 1;
    if (end < 0 || email[at] !== '@') {
      return { ...result, fail: ['syntax', end < 0 ? MSG.syntax : 'Email address can only have one @.'] };
    }
  } else {
    at = email.lastIndexOf('@');
    if (at < 0) return { ...result, fail: ['syntax', 'Email address is missing an @.'] };
  }

  const local = email.slice(0, at);
  const domain = email.slice(at + 1).toLowerCase();
  // Shown as [IPv6:...], checked lowercase
  const shown = domain.startsWith('[ipv6:') ? '[IPv6:' + domain.slice(6) : domain;
  Object.assign(result, { local, domain: shown, quoted, email: local + '@' + shown });

  // Local part
  if (!local || local === '""') fail = ['syntax', 'Enter the part before the @.'];
  else if (quoted) fail = o.allowQuoted ? checkQuoted(local.slice(1, -1), o.allowUnicode) : ['syntax', 'Quoted email addresses are not allowed.'];
  else fail = checkDotAtom(local, o.allowUnicode);
  const localBytes = utf8Length(local);
  if (!fail && localBytes > 64) fail = ['too_long', 'The part before the @ is too long.'];
  if (fail) return { ...result, fail };
  result.localOk = true;

  // Domain
  const d = checkDomain(domain, o);
  if (d.fail) return { ...result, fail: d.fail };
  result.ip = !!d.ip;
  if (localBytes + 1 + d.length > 254) return { ...result, fail: ['too_long', MSG.too_long] };
  return result;
};

// ---------------------------------------------------------------------------
// Suggestions
// ---------------------------------------------------------------------------

interface Candidate {
  domain: string;
  sld: string;
  suffix: string;
  flat: string;
  max: number;
}

const toCandidate = (domain: string): Candidate => {
  const dot = domain.indexOf('.');
  const sld = dot < 0 ? domain : domain.slice(0, dot);
  return {
    domain,
    sld,
    suffix: dot < 0 ? '' : domain.slice(dot + 1),
    flat: domain.split('.').join(''),
    // Short names are only matched exactly (their ending may still be fixed): aol.con -> aol.com
    max: sld.length <= 4 ? 0 : sld.length <= 8 ? 1 : 2,
  };
};

let defaultCandidates: Candidate[] | undefined;
const candidateCache = new WeakMap<readonly string[], Candidate[]>();
const candidatesFor = (extra: readonly string[] | undefined): Candidate[] => {
  defaultCandidates ??= popularDomains.map(toCandidate);
  if (!extra || extra.length === 0) return defaultCandidates;
  let c = candidateCache.get(extra);
  if (!c) candidateCache.set(extra, (c = [...extra.map((d) => toCandidate(cleanDomain(d))), ...defaultCandidates]));
  return c;
};

/** Undo common slips: `Gmail,com`, `gmail..com`, `gmail.com.`, `gmail. com`. */
const repairDomain = (domain: string): string =>
  domain.toLowerCase().replace(/\s/g, '').replace(/,/g, '.').split('.').filter(Boolean).join('.');

const suggestDomain = (domain: string, candidates: Candidate[], known: (d: string) => boolean): string | undefined => {
  if (!domain || known(domain)) return undefined;
  const dot = domain.indexOf('.');

  if (dot < 0) {
    // No ending at all: gmail -> gmail.com, gmailcom -> gmail.com
    for (const c of candidates) {
      if (distance(domain, c.sld, c.max) <= c.max || distance(domain, c.flat, c.max) <= c.max) return c.domain;
    }
    return undefined;
  }

  const sld = domain.slice(0, dot);
  let suffix = domain.slice(dot + 1);
  const last = suffix.lastIndexOf('.');
  const fixed = TLD_FIX.get(suffix.slice(last + 1));
  if (fixed) suffix = suffix.slice(0, last + 1) + fixed;

  let best: string | undefined;
  let bestScore = Infinity;
  for (const c of candidates) {
    const ds = distance(sld, c.sld, c.max);
    if (ds > c.max) continue;
    // Short names only get exact endings (typo endings like .con are fixed above): web.dk is not web.de
    const dt = distance(suffix, c.suffix, c.max ? 1 : 0);
    if (dt > (c.max ? 1 : 0)) continue;
    if (ds + dt < bestScore) {
      best = c.domain;
      bestScore = ds + dt;
      if (!bestScore) break;
    }
  }
  if (best !== undefined) return best === domain ? undefined : best;
  return fixed ? `${sld}.${suffix}` : undefined;
};

const isKnown = (domain: string, extra: readonly string[] | undefined, allow: Set<string> | undefined): boolean =>
  FREE_SET.has(domain) || matchSuffix(domain, allow) || !!toSet(extra)?.has(domain);

const LENIENT: SyntaxOptions = { allowUnicode: true, allowQuoted: true, allowIp: false, requireTld: true };

const suggestFor = (local: string, rawDomain: string, o: SyntaxOptions, extra: readonly string[] | undefined, allow?: Set<string>): string | undefined => {
  const repaired = repairDomain(rawDomain);
  const fixed = suggestDomain(repaired, candidatesFor(extra), (d) => isKnown(d, extra, allow)) ?? repaired;
  if (fixed === rawDomain) return undefined;
  const email = `${local}@${fixed}`;
  return parse(email, o).fail ? undefined : email;
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

const format = (template: string, ctx: Record<string, string | undefined>): string =>
  template.replace(PLACEHOLDER, (_, key: string) => ctx[key] ?? '');

/**
 * Validates an email address and explains the problem, if any.
 *
 *   validate('ana@example.com')    // { valid: true, email: 'ana@example.com', message: '', ... }
 *   validate('ana@gmial.com')      // { valid: true, suggestion: 'ana@gmail.com', message: 'Did you mean ana@gmail.com?', ... }
 *   validate('ana@mailinator.com') // { valid: false, reason: 'disposable', message: 'Disposable email addresses are not allowed.', ... }
 *   validate('ana@@example.com')   // { valid: false, reason: 'syntax', message: 'Email address can only have one @.', ... }
 *
 * Never throws. `null`, `undefined` and `''` give reason `'empty'`; other non-strings give `'syntax'`.
 */
export function validate(email: unknown, options: ValidateOptions = {}): ValidationResult {
  const o: SyntaxOptions = {
    allowUnicode: options.allowUnicode !== false,
    allowQuoted: !!options.allowQuoted,
    allowIp: !!options.allowIp,
    requireTld: options.requireTld !== false,
  };
  const p: Parsed =
    typeof email === 'string'
      ? parse(email, o)
      : { email: '', local: '', domain: '', quoted: false, ip: false, localOk: false, fail: email == null ? ['empty', MSG.empty] : ['syntax', MSG.syntax] };

  const allow = toSet(options.allowDomains);
  let fail = p.fail;
  let disposable = false;
  let free = false;
  let role = false;

  if (!fail) {
    if (!p.ip && !matchSuffix(p.domain, allow)) {
      disposable = matchSuffix(p.domain, DISPOSABLE_SET);
      free = FREE_SET.has(p.domain);
      if (matchSuffix(p.domain, toSet(options.blockDomains))) fail = ['blocked', MSG.blocked];
    }
    if (!p.quoted) {
      const plus = p.local.indexOf('+');
      role = ROLE_SET.has((plus < 0 ? p.local : p.local.slice(0, plus)).toLowerCase().replace(/[._-]/g, ''));
    }
    if (fail) {
      // keep 'blocked'
    } else if (disposable && options.blockDisposable !== false) fail = ['disposable', MSG.disposable];
    else if (free && options.blockFree) fail = ['free', MSG.free];
    else if (role && options.blockRole) fail = ['role', MSG.role];
  }

  let suggestion: string | undefined;
  if (options.suggest !== false && p.localOk && !p.ip && (!fail || fail[0] === 'domain' || fail[0] === 'tld')) {
    suggestion = suggestFor(p.local, p.domain, o, options.domains, allow);
  }

  const messages = options.messages ?? {};
  const ctx = { email: p.email, local: p.local, domain: p.domain, suggestion, char: fail?.[2] };
  const parts: string[] = [];
  if (fail) parts.push(format(messages[fail[0]] ?? fail[1], ctx));
  if (suggestion) parts.push(format(messages.suggestion ?? MSG.suggestion, ctx));

  const result = {
    valid: !fail,
    email: p.email,
    local: p.local,
    domain: p.domain,
    message: parts.join(' '),
    disposable,
    free,
    role,
  } as ValidationResult;
  if (fail) (result as InvalidResult).reason = fail[0];
  if (suggestion) result.suggestion = suggestion;
  return result;
}

/**
 * `true` if `validate(email, options)` accepts the address. With the default options this means valid
 * syntax and not a disposable domain; pass `{ blockDisposable: false }` for a syntax-only check.
 */
export function isEmail(email: unknown, options: ValidateOptions = {}): boolean {
  return validate(email, { ...options, suggest: false }).valid;
}

/**
 * Suggests a correction for a misspelled domain, or returns `undefined`.
 *
 *   suggest('ana@gmial.com')  // 'ana@gmail.com'
 *   suggest('ana@gmail,com')  // 'ana@gmail.com'
 *   suggest('ana@acme.con')   // 'ana@acme.com'
 *   suggest('ana@gmail.com')  // undefined
 */
export function suggest(email: string, options: SuggestOptions = {}): string | undefined {
  if (typeof email !== 'string') return undefined;
  const trimmed = email.trim();
  const at = trimmed.lastIndexOf('@');
  if (at <= 0 || trimmed.length > MAX_INPUT) return undefined;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  if (parse(`${local}@example.com`, LENIENT).fail) return undefined;
  const result = suggestFor(local, domain, LENIENT, options.domains);
  return result && result.toLowerCase() !== trimmed.toLowerCase() ? result : undefined;
}

/**
 * Normalizes an address for duplicate detection: trims, lowercases, removes `+tags` and Gmail dots.
 * It does not validate; check with `validate` first.
 *
 *   normalize(' Ana.Silva+news@GoogleMail.com ')  // 'anasilva@gmail.com'
 *   normalize('Ana+news@Example.com', { lowercase: false, plusTags: false })  // 'Ana+news@example.com'
 */
export function normalize(email: string, options: NormalizeOptions = {}): string {
  if (typeof email !== 'string') throw new TypeError(`normalize() expects a string, got ${email === null ? 'null' : typeof email}`);
  let s = email.trim();
  if (NON_ASCII.test(s)) s = s.normalize('NFC');
  const at = s.lastIndexOf('@');
  if (at < 0) return options.lowercase === false ? s : s.toLowerCase();
  let local = s.slice(0, at);
  let domain = s.slice(at + 1).toLowerCase();
  if (local[0] !== '"') {
    if (options.plusTags !== false) {
      const plus = local.indexOf('+');
      if (plus > 0) local = local.slice(0, plus);
    }
    if (options.gmailDots !== false && (domain === 'gmail.com' || domain === 'googlemail.com')) {
      domain = 'gmail.com';
      local = local.split('.').join('');
    }
    if (options.lowercase !== false) local = local.toLowerCase();
  }
  return `${local}@${domain}`;
}

/** `true` if the address (or bare domain) is on the built-in disposable list. Subdomains match. */
export function isDisposable(emailOrDomain: string): boolean {
  return typeof emailOrDomain === 'string' && matchSuffix(domainOf(emailOrDomain), DISPOSABLE_SET);
}

/** `true` if the address (or bare domain) belongs to a free consumer provider such as Gmail or Outlook. */
export function isFreeProvider(emailOrDomain: string): boolean {
  return typeof emailOrDomain === 'string' && FREE_SET.has(domainOf(emailOrDomain));
}

/** `true` if the address (or bare local part) is a shared role mailbox such as `admin`, `noreply` or `support`. */
export function isRole(emailOrLocal: string): boolean {
  if (typeof emailOrLocal !== 'string') return false;
  const s = emailOrLocal.trim();
  const at = s.lastIndexOf('@');
  let local = at < 0 ? s : s.slice(0, at);
  const plus = local.indexOf('+');
  if (plus >= 0) local = local.slice(0, plus);
  return ROLE_SET.has(local.toLowerCase().replace(/[._-]/g, ''));
}

// ---------------------------------------------------------------------------
// Default export: inboxok('ana@example.com') => ValidationResult
// ---------------------------------------------------------------------------

export interface Inboxok {
  /** Validates an email address. Same as `validate`. */
  (email: unknown, options?: ValidateOptions): ValidationResult;
  validate: typeof validate;
  isEmail: typeof isEmail;
  suggest: typeof suggest;
  normalize: typeof normalize;
  isDisposable: typeof isDisposable;
  isFreeProvider: typeof isFreeProvider;
  isRole: typeof isRole;
}

const inboxok = ((email: unknown, options?: ValidateOptions) => validate(email, options)) as Inboxok;

Object.assign(inboxok, { validate, isEmail, suggest, normalize, isDisposable, isFreeProvider, isRole });

export default inboxok;
