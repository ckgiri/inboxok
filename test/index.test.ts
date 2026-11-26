import { domainToASCII } from 'node:url';
import { describe, expect, it } from 'vitest';
import inboxok, {
  disposableDomains,
  freeProviders,
  isDisposable,
  isEmail,
  isFreeProvider,
  isRole,
  normalize,
  popularDomains,
  roleAccounts,
  suggest,
  validate,
  type InvalidResult,
  type Reason,
  type ValidationResult,
} from '../src/index';

const reason = (email: unknown, options?: Parameters<typeof validate>[1]) => validate(email, options).reason;

describe('default export', () => {
  it('is validate with the helpers attached', () => {
    expect(inboxok('ana@example.com')).toEqual(validate('ana@example.com'));
    expect(inboxok.validate).toBe(validate);
    expect(inboxok.isEmail).toBe(isEmail);
    expect(inboxok.suggest).toBe(suggest);
    expect(inboxok.normalize).toBe(normalize);
    expect(inboxok.isDisposable).toBe(isDisposable);
    expect(inboxok.isFreeProvider).toBe(isFreeProvider);
    expect(inboxok.isRole).toBe(isRole);
  });
});

describe('result shape', () => {
  it('valid address', () => {
    expect(validate('ana@example.com')).toEqual({
      valid: true,
      email: 'ana@example.com',
      local: 'ana',
      domain: 'example.com',
      message: '',
      disposable: false,
      free: false,
      role: false,
    });
  });

  it('invalid address', () => {
    expect(validate('ana@mailinator.com')).toEqual({
      valid: false,
      reason: 'disposable',
      email: 'ana@mailinator.com',
      local: 'ana',
      domain: 'mailinator.com',
      message: 'Disposable email addresses are not allowed.',
      disposable: true,
      free: false,
      role: false,
    });
  });

  it('valid address with a suggestion', () => {
    const r = validate('ana@gmial.com');
    expect(r.valid).toBe(true);
    expect(r.suggestion).toBe('ana@gmail.com');
    expect(r.message).toBe('Did you mean ana@gmail.com?');
  });

  it('narrows on valid', () => {
    const r: ValidationResult = validate('nope');
    if (!r.valid) {
      const reasonValue: Reason = r.reason;
      expect(reasonValue).toBe('syntax');
    } else {
      const none: undefined = r.reason;
      expect(none).toBeUndefined();
    }
  });

  it('trims and lowercases the domain only', () => {
    const r = validate('  Ana.Silva@Example.COM \n');
    expect(r.valid).toBe(true);
    expect(r.email).toBe('Ana.Silva@example.com');
    expect(r.local).toBe('Ana.Silva');
    expect(r.domain).toBe('example.com');
  });

  it('normalizes Unicode to NFC', () => {
    const decomposed = 'josé@exämple.de';
    const r = validate(decomposed);
    expect(r.valid).toBe(true);
    expect(r.email).toBe('josé@exämple.de');
  });
});

describe('empty and non-string input', () => {
  it.each([[''], ['   '], ['\t\n'], [null], [undefined]])('%j is empty', (v) => {
    const r = validate(v);
    expect(r.valid).toBe(false);
    expect(r.reason).toBe('empty');
    expect(r.message).toBe('Enter an email address.');
    expect(r.email).toBe('');
  });

  it.each([[42], [{}], [['a@b.com']], [true]])('%j is a syntax error, never throws', (v) => {
    expect(reason(v)).toBe('syntax');
    expect(validate(v).email).toBe('');
  });
});

describe('syntax: valid addresses', () => {
  it.each([
    'a@b.co',
    'ana@example.com',
    'ana.silva@example.com',
    'ana+tag@example.com',
    'ana_silva-99@sub.example.co.uk',
    "o'reilly@example.ie",
    "!#$%&'*+-/=?^_`{|}~@example.com",
    'ana@xn--80ak6aa92e.com',
    'ana@example.xn--p1ai',
    'ana@1example.com',
    'ana@a-b.example.museum',
    'ANA@EXAMPLE.COM',
    '1234567890@example.com',
    `${'a'.repeat(64)}@example.com`,
    `ana@${'a'.repeat(63)}.com`,
  ])('%s', (email) => {
    expect(validate(email, { blockDisposable: false }).valid).toBe(true);
  });
});

describe('syntax: invalid addresses', () => {
  const cases: [string, Reason, string][] = [
    ['ana', 'syntax', 'Email address is missing an @.'],
    ['ana.example.com', 'syntax', 'Email address is missing an @.'],
    ['@example.com', 'syntax', 'Enter the part before the @.'],
    ['ana@', 'domain', 'Enter the domain after the @, like example.com.'],
    ['ana@@example.com', 'syntax', 'Email address can only have one @.'],
    ['ana@bob@example.com', 'syntax', 'Email address can only have one @.'],
    ['ana silva@example.com', 'syntax', "Email address can't contain spaces."],
    ['ana@exa mple.com', 'domain', "Email address can't contain spaces."],
    ['ana @example.com', 'syntax', "Email address can't contain spaces."],
    ['ana​@example.com', 'syntax', 'Email address contains an invisible or control character.'],
    ['ana@example.com​', 'domain', 'Email address contains an invisible or control character.'],
    ['ana\u0000@example.com', 'syntax', 'Email address contains an invisible or control character.'],
    ['.ana@example.com', 'syntax', "The part before the @ can't start or end with a dot."],
    ['ana.@example.com', 'syntax', "The part before the @ can't start or end with a dot."],
    ['ana..silva@example.com', 'syntax', "Email address can't contain two dots in a row."],
    ['ana(x)@example.com', 'syntax', 'Email address can\'t contain "(".'],
    ['ana,silva@example.com', 'syntax', 'Email address can\'t contain ",".'],
    ['ana"@example.com', 'syntax', 'Email address can\'t contain """.'],
    ['ana@example..com', 'domain', "Email address can't contain two dots in a row."],
    ['ana@.example.com', 'domain', "The domain can't start or end with a dot."],
    ['ana@example.com.', 'domain', "The domain can't start or end with a dot."],
    ['ana@-example.com', 'domain', "Domain names can't start or end with a hyphen."],
    ['ana@example-.com', 'domain', "Domain names can't start or end with a hyphen."],
    ['ana@exa_mple.com', 'domain', 'Email address can\'t contain "_".'],
    ['ana@example,com', 'domain', 'Email address can\'t contain ",".'],
    ['ana@exam!ple.com', 'domain', 'Email address can\'t contain "!".'],
    ['ana@example', 'tld', 'The domain "example" needs an ending like .com.'],
    ['ana@example.c', 'tld', 'The domain "example.c" has an invalid ending.'],
    ['ana@example.c0m', 'tld', 'The domain "example.c0m" has an invalid ending.'],
    ['ana@example.123', 'tld', 'The domain "example.123" has an invalid ending.'],
    ['ana@example.xn--', 'domain', "Domain names can't start or end with a hyphen."],
    ['ana@1.2.3.4', 'ip', 'Use a domain name, not an IP address.'],
    ['ana@[1.2.3.4]', 'ip', 'Use a domain name, not an IP address.'],
    ['"ana silva"@example.com', 'syntax', 'Quoted email addresses are not allowed.'],
    ['"ana@example.com', 'syntax', 'Enter a valid email address.'],
  ];
  it.each(cases)('%j → %s', (email, r, message) => {
    const result = validate(email, { suggest: false });
    expect(result.valid).toBe(false);
    expect(result.reason).toBe(r);
    expect(result.message).toBe(message);
  });

  it('rejects emoji and symbols in domains but allows them in the local part', () => {
    expect(reason('ana@exa😀mple.com')).toBe('domain');
    expect(reason('ana@exa☃mple.com')).toBe('domain');
    expect(validate('ana😀@example.com').valid).toBe(true);
  });

  it('rejects full-width dots and @ instead of treating them as separators', () => {
    expect(validate('ana＠example.com').valid).toBe(false);
    expect(validate('ana@example。com').valid).toBe(false);
  });
});

describe('length limits', () => {
  it('local part: 64 bytes', () => {
    expect(validate(`${'a'.repeat(64)}@example.com`).valid).toBe(true);
    const r = validate(`${'a'.repeat(65)}@example.com`);
    expect(r.reason).toBe('too_long');
    expect(r.message).toBe('The part before the @ is too long.');
  });

  it('local part is measured in UTF-8 bytes', () => {
    expect(validate(`${'é'.repeat(32)}@example.com`).valid).toBe(true); // 64 bytes
    expect(reason(`${'é'.repeat(33)}@example.com`)).toBe('too_long'); // 66 bytes
    expect(reason(`${'用'.repeat(22)}@example.com`)).toBe('too_long'); // 66 bytes
  });

  it('domain label: 63 characters', () => {
    expect(validate(`ana@${'a'.repeat(63)}.com`).valid).toBe(true);
    expect(reason(`ana@${'a'.repeat(64)}.com`)).toBe('too_long');
  });

  it('domain: 253 characters', () => {
    const label = 'a'.repeat(63);
    const domain252 = `${label}.${label}.${label}.${'a'.repeat(56)}.com`;
    expect(domain252.length).toBe(252);
    expect(validate(`a@${domain252}`).valid).toBe(true); // 254 in total
    const r = validate(`a@${label}.${label}.${label}.${'a'.repeat(58)}.com`); // 254-character domain
    expect(r.reason).toBe('too_long');
    expect(r.message).toBe('The domain name is too long.');
  });

  it('whole address: 254 characters', () => {
    const local = 'a'.repeat(64);
    const label = 'b'.repeat(63);
    const domain189 = `${label}.${label}.${'c'.repeat(57)}.com`;
    expect(domain189.length).toBe(189);
    const ok = `${local}@${domain189}`;
    expect(ok.length).toBe(254);
    expect(validate(ok).valid).toBe(true);
    const r = validate(`${local}@d.${domain189}`);
    expect(r.reason).toBe('too_long');
    expect(r.message).toBe('This email address is too long.');
  });

  it('Unicode labels are measured in their punycode form', () => {
    // 25 different CJK characters: short as text, but more than 63 bytes as punycode
    const label = Array.from({ length: 25 }, (_, i) => String.fromCodePoint(0x4e00 + i * 397)).join('');
    expect(domainToASCII(`${label}.com`).split('.')[0]!.length).toBeGreaterThan(63);
    expect(reason(`ana@${label}.com`)).toBe('too_long');
    expect(validate(`ana@${'例'.repeat(5)}.com`).valid).toBe(true);
  });

  it('huge input is rejected immediately', () => {
    expect(reason('a'.repeat(5000))).toBe('too_long');
    expect(reason(`${'a'.repeat(2000)}@example.com`)).toBe('too_long');
  });
});

describe('punycode length matches Node', () => {
  const labels = ['münchen', 'bücher', '例子', 'пример', 'مثال', 'ñandú', 'straße', 'a例b例c', '😀', 'dómäin-with-mixed-ascii-and-ünïcödé', '例'.repeat(14), '例'.repeat(15), 'ü'.repeat(40), 'ü'.repeat(50)];
  it.each(labels)('%s', (label) => {
    const ascii = domainToASCII(`${label}.com`);
    // Node can refuse labels that are too long; only compare when it encodes them
    if (!ascii) return;
    const expected = ascii.split('.')[0]!.length;
    const valid = validate(`ana@${label}.com`, { suggest: false });
    if (/\p{Extended_Pictographic}/u.test(label)) expect(valid.reason).toBe('domain');
    else expect(valid.reason === 'too_long').toBe(expected > 63);
  });
});

describe('punycode length fuzz (63-byte label boundary)', () => {
  it('agrees with node:url domainToASCII on random labels', () => {
    const alphabets = [
      'abcdefghijklmnopqrstuvwxyz0123456789',
      'àáâãäåæçèéêëìíîïñòóôõöøùúûüýÿ',
      'абвгдежзийклмнопрстуфхцчшщъыьэюя',
      'αβγδεζηθικλμνξοπρστυφχψω',
      '例子中国用户测试邮件地址名称网站',
      'あいうえおかきくけこさしすせそ',
    ];
    let seed = 42;
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    let compared = 0;
    let longCount = 0;
    for (let i = 0; i < 1500; i++) {
      const chars = [...alphabets[0]!, ...[...alphabets[1 + rand(alphabets.length - 1)]!]];
      const len = 5 + rand(45);
      let label = '';
      for (let j = 0; j < len; j++) label += chars[rand(chars.length)];
      label = label.replace(/^[0-9]+/, 'x');
      const ascii = domainToASCII(`${label}.com`);
      if (!ascii || !ascii.startsWith('xn--')) continue;
      const nodeLength = ascii.split('.')[0]!.length;
      const tooLong = validate(`a@${label}.com`, { suggest: false }).reason === 'too_long';
      expect(tooLong, `${label} (${nodeLength})`).toBe(nodeLength > 63);
      compared++;
      if (nodeLength > 63) longCount++;
    }
    expect(compared).toBeGreaterThan(500);
    expect(longCount).toBeGreaterThan(50);
    expect(compared - longCount).toBeGreaterThan(50);
  });
});

describe('Unicode', () => {
  it.each(['josé@exämple.de', 'ana@münchen.de', '用户@例子.中国', 'пользователь@пример.рф', 'ana@例子.广告', 'user@ไทย.ไทย'])('accepts %s by default', (email) => {
    expect(validate(email).valid).toBe(true);
  });

  it('allowUnicode: false rejects non-ASCII', () => {
    const r = validate('josé@example.com', { allowUnicode: false });
    expect(r.reason).toBe('unicode');
    expect(r.message).toBe('Email address can\'t contain "é".');
    expect(reason('ana@münchen.de', { allowUnicode: false })).toBe('unicode');
    expect(validate('ana@xn--mnchen-3ya.de', { allowUnicode: false }).valid).toBe(true);
  });

  it('lowercases Unicode domains', () => {
    expect(validate('Ana@MÜNCHEN.DE').email).toBe('Ana@münchen.de');
  });

  it('rejects single-letter and mixed letter/digit Unicode endings', () => {
    expect(reason('ana@example.ä')).toBe('tld');
    expect(reason('ana@example.рф1')).toBe('tld');
  });
});

describe('quoted local parts', () => {
  const o = { allowQuoted: true };
  it.each(['"ana silva"@example.com', '"ana@home"@example.com', '"ana\\"s"@example.com', '"a..b"@example.com', '".ana"@example.com'])('accepts %s with allowQuoted', (email) => {
    expect(validate(email, o).valid).toBe(true);
  });

  it('rejects bad quoted forms', () => {
    expect(reason('""@example.com', o)).toBe('syntax');
    expect(reason('"ana"silva@example.com', o)).toBe('syntax');
    expect(reason('"ana\u0001"@example.com', o)).toBe('syntax');
    expect(reason('"ana', o)).toBe('syntax');
    expect(reason('"ana\\"@example.com', o)).toBe('syntax');
    expect(reason('"josé"@example.com', { ...o, allowUnicode: false })).toBe('unicode');
  });

  it('is never a role address', () => {
    expect(validate('"admin"@example.com', o).role).toBe(false);
  });

  it('is off by default', () => {
    expect(reason('"ana"@example.com')).toBe('syntax');
  });
});

describe('IP addresses', () => {
  const o = { allowIp: true };
  it.each(['ana@[192.168.0.1]', 'ana@[0.0.0.0]', 'ana@[255.255.255.255]', 'ana@[IPv6:2001:db8::1]', 'ana@[IPv6:::1]', 'ana@[ipv6:fe80::1:2:3:4]', 'ana@[IPv6:1:2:3:4:5:6:7:8]', 'ana@[IPv6:::ffff:192.0.2.1]', 'ana@192.168.0.1'])('accepts %s with allowIp', (email) => {
    const r = validate(email, o);
    expect(r.valid).toBe(true);
    expect(r.disposable).toBe(false);
    expect(r.suggestion).toBeUndefined();
  });

  it.each(['ana@[256.1.1.1]', 'ana@[1.2.3]', 'ana@[01.2.3.4]', 'ana@[1.2.3.4', 'ana@[IPv6:1:2:3:4:5:6:7:8:9]', 'ana@[IPv6:1::2::3]', 'ana@[IPv6:gggg::1]', 'ana@[IPv6:12345::1]', 'ana@[IPv6:]', 'ana@[IPv6:1.2.3.4]', 'ana@[example.com]'])('rejects %s', (email) => {
    expect(validate(email, o).valid).toBe(false);
  });

  it('normalizes the IPv6 tag', () => {
    expect(validate('ana@[ipv6:2001:DB8::1]', o).email).toBe('ana@[IPv6:2001:db8::1]');
  });

  it('is off by default', () => {
    expect(reason('ana@[IPv6:::1]')).toBe('ip');
    expect(reason('ana@192.168.0.1')).toBe('ip');
  });
});

describe('requireTld', () => {
  it('accepts single-label domains when off', () => {
    expect(validate('ana@localhost', { requireTld: false }).valid).toBe(true);
    expect(reason('ana@localhost')).toBe('tld');
  });

  it('still checks the ending when there is one', () => {
    expect(reason('ana@example.c', { requireTld: false })).toBe('tld');
  });
});

describe('disposable domains', () => {
  it.each(['mailinator.com', 'guerrillamail.com', 'sharklasers.com', '10minutemail.com', 'yopmail.com', 'temp-mail.org', 'trashmail.com', 'getnada.com', 'maildrop.cc', 'dispostable.com'])('%s', (domain) => {
    const r = validate(`ana@${domain}`);
    expect(r.reason).toBe('disposable');
    expect(r.disposable).toBe(true);
  });

  it('matches subdomains', () => {
    expect(reason('ana@inbox.mailinator.com')).toBe('disposable');
    expect(reason('ana@a.b.yopmail.com')).toBe('disposable');
  });

  it('does not match lookalike parents', () => {
    expect(reason('ana@notmailinator.co')).toBeUndefined();
    expect(reason('ana@mailinator.com.example.org')).toBeUndefined();
  });

  it('blockDisposable: false still reports the flag', () => {
    const r = validate('ana@mailinator.com', { blockDisposable: false });
    expect(r.valid).toBe(true);
    expect(r.disposable).toBe(true);
  });

  it('does not flag privacy relays or big providers', () => {
    for (const d of ['duck.com', 'privaterelay.appleid.com', 'mozmail.com', 'simplelogin.com', 'gmail.com', 'outlook.com', 'proton.me']) {
      expect(isDisposable(d)).toBe(false);
    }
  });

  it('list is curated, lowercase, unique and disjoint from free providers', () => {
    expect(disposableDomains.length).toBeGreaterThan(300);
    expect(new Set(disposableDomains).size).toBe(disposableDomains.length);
    const free = new Set(freeProviders);
    for (const d of disposableDomains) {
      expect(d).toBe(d.toLowerCase());
      expect(d).toMatch(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/);
      expect(free.has(d)).toBe(false);
    }
    expect(Object.isFrozen(disposableDomains)).toBe(true);
  });
});

describe('blockDomains / allowDomains', () => {
  it('blocks listed domains and their subdomains', () => {
    const o = { blockDomains: ['competitor.com', '@Spam.example'] };
    const r = validate('ana@competitor.com', o);
    expect(r.reason).toBe('blocked');
    expect(r.message).toBe('Email addresses from competitor.com are not allowed.');
    expect(reason('ana@mail.competitor.com', o)).toBe('blocked');
    expect(reason('ana@spam.example', o)).toBe('blocked');
    expect(reason('ana@notcompetitor.com', o)).toBeUndefined();
  });

  it('blocked wins over disposable', () => {
    expect(reason('ana@mailinator.com', { blockDomains: ['mailinator.com'] })).toBe('blocked');
  });

  it('allowDomains overrides disposable, blocked and free', () => {
    const o = { allowDomains: ['mailinator.com', 'gmail.com', '*.corp.example'], blockDomains: ['corp.example'], blockFree: true };
    const a = validate('qa@mailinator.com', o);
    expect(a.valid).toBe(true);
    expect(a.disposable).toBe(false);
    expect(validate('ana@gmail.com', o)).toMatchObject({ valid: true, free: false });
    expect(validate('ana@eu.corp.example', o).valid).toBe(true);
  });

  it('allowDomains does not restrict other domains', () => {
    expect(validate('ana@example.com', { allowDomains: ['corp.example'] }).valid).toBe(true);
  });

  it('allowDomains entries never get a typo suggestion', () => {
    expect(validate('ana@gmial.com', { allowDomains: ['gmial.com'] }).suggestion).toBeUndefined();
  });

  it('accepts a new array every call (no stale cache)', () => {
    expect(reason('ana@a.example', { blockDomains: ['a.example'] })).toBe('blocked');
    expect(reason('ana@a.example', { blockDomains: ['b.example'] })).toBeUndefined();
  });
});

describe('free providers', () => {
  it('flags free providers without rejecting them by default', () => {
    const r = validate('ana@gmail.com');
    expect(r.valid).toBe(true);
    expect(r.free).toBe(true);
    expect(validate('ana@acme.com').free).toBe(false);
  });

  it('blockFree rejects them', () => {
    const r = validate('ana@outlook.com', { blockFree: true });
    expect(r.reason).toBe('free');
    expect(r.message).toBe('Use your work email address.');
    expect(validate('ana@acme.com', { blockFree: true }).valid).toBe(true);
  });

  it('isFreeProvider', () => {
    for (const d of ['gmail.com', 'GMAIL.COM', 'ana@yahoo.co.uk', 'icloud.com', 'proton.me', 'qq.com', 'web.de', 'hotmail.fr']) {
      expect(isFreeProvider(d)).toBe(true);
    }
    for (const d of ['acme.com', 'mail.gmail.com', 'gmail.co', 'mailinator.com', '']) {
      expect(isFreeProvider(d)).toBe(false);
    }
    expect(isFreeProvider(42 as unknown as string)).toBe(false);
  });
});

describe('role accounts', () => {
  it.each(['admin', 'Admin', 'administrator', 'noreply', 'no-reply', 'no_reply', 'do-not-reply', 'donotreply', 'support', 'info', 'sales', 'postmaster', 'webmaster', 'abuse', 'hello', 'support+tickets', 'mailer-daemon'])('%s is a role', (local) => {
    expect(isRole(local)).toBe(true);
    expect(isRole(`${local}@example.com`)).toBe(true);
    expect(validate(`${local}@example.com`).role).toBe(true);
  });

  it.each(['ana', 'adminana', 'info.ana', 'supporter', 'nicole', ''])('%s is not a role', (local) => {
    expect(isRole(local)).toBe(false);
  });

  it('blockRole rejects them', () => {
    const r = validate('noreply@example.com', { blockRole: true });
    expect(r.reason).toBe('role');
    expect(r.message).toBe('Use a personal email address, not a shared one like noreply@.');
    expect(validate('noreply@example.com').valid).toBe(true);
  });

  it('exports the list', () => {
    expect(roleAccounts).toContain('admin');
    expect(roleAccounts.every((r) => /^[a-z]+$/.test(r))).toBe(true);
  });

  it('non-strings are not roles', () => {
    expect(isRole(null as unknown as string)).toBe(false);
  });
});

describe('typo suggestions', () => {
  const cases: [string, string][] = [
    ['ana@gmial.com', 'ana@gmail.com'],
    ['ana@gmal.com', 'ana@gmail.com'],
    ['ana@gamil.com', 'ana@gmail.com'],
    ['ana@gnail.com', 'ana@gmail.com'],
    ['ana@gmaill.com', 'ana@gmail.com'],
    ['ana@gmai.com', 'ana@gmail.com'],
    ['ana@gmail.con', 'ana@gmail.com'],
    ['ana@gmail.cmo', 'ana@gmail.com'],
    ['ana@gmail.co', 'ana@gmail.com'],
    ['ana@gmail.cm', 'ana@gmail.com'],
    ['ana@gmal.con', 'ana@gmail.com'],
    ['ana@gmai.lcom', 'ana@gmail.com'],
    ['ana@googlemial.com', 'ana@googlemail.com'],
    ['ana@hotmial.com', 'ana@hotmail.com'],
    ['ana@hotmal.com', 'ana@hotmail.com'],
    ['ana@hotmail.con', 'ana@hotmail.com'],
    ['ana@hotmial.co.uk', 'ana@hotmail.co.uk'],
    ['ana@hotmial.fr', 'ana@hotmail.fr'],
    ['ana@outlok.com', 'ana@outlook.com'],
    ['ana@outloo.com', 'ana@outlook.com'],
    ['ana@yaho.com', 'ana@yahoo.com'],
    ['ana@yahooo.com', 'ana@yahoo.com'],
    ['ana@yhaoo.com', 'ana@yahoo.com'],
    ['ana@iclod.com', 'ana@icloud.com'],
    ['ana@icloud.co', 'ana@icloud.com'],
    ['ana@protonmial.com', 'ana@protonmail.com'],
    ['ana@aol.con', 'ana@aol.com'],
    ['ana@comcast.nte', 'ana@comcast.net'],
    ['Ana.Silva@GMIAL.COM', 'Ana.Silva@gmail.com'],
    // generic ending typos on any domain
    ['ana@acme.con', 'ana@acme.com'],
    ['ana@acme.cpm', 'ana@acme.com'],
    ['ana@acme.co.uk.con', 'ana@acme.co.uk.com'],
    ['ana@acme.nte', 'ana@acme.net'],
    ['ana@acme.ogr', 'ana@acme.org'],
  ];
  it.each(cases)('%s → %s', (email, expected) => {
    const r = validate(email);
    expect(r.suggestion).toBe(expected);
    expect(r.valid).toBe(true);
    expect(r.message).toBe(`Did you mean ${expected}?`);
    expect(suggest(email)).toBe(expected);
  });

  const invalid: [string, Reason, string][] = [
    ['ana@gmail,com', 'domain', 'ana@gmail.com'],
    ['ana@gmail..com', 'domain', 'ana@gmail.com'],
    ['ana@gmail.com.', 'domain', 'ana@gmail.com'],
    ['ana@gmail. com', 'domain', 'ana@gmail.com'],
    ['ana@gmail', 'tld', 'ana@gmail.com'],
    ['ana@gmailcom', 'tld', 'ana@gmail.com'],
    ['ana@hotmailcom', 'tld', 'ana@hotmail.com'],
    ['ana@gmial', 'tld', 'ana@gmail.com'],
    ['ana@yahoo.co.u', 'tld', 'ana@yahoo.co.uk'],
    ['ana@acme.c0m', 'tld', 'ana@acme.com'],
  ];
  it.each(invalid)('%s is invalid (%s) but suggests %s', (email, r, expected) => {
    const result = validate(email) as InvalidResult;
    expect(result.valid).toBe(false);
    expect(result.reason).toBe(r);
    expect(result.suggestion).toBe(expected);
    expect(result.message).toMatch(new RegExp(`\\. Did you mean ${expected.replace(/\./g, '\\.')}\\?$`));
  });

  it.each([
    'ana@gmail.com',
    'ana@googlemail.com',
    'ana@ymail.com',
    'ana@mail.com',
    'ana@email.com',
    'ana@gmx.com',
    'ana@gmx.de',
    'ana@hotmail.ca',
    'ana@hotmail.de',
    'ana@outlook.de',
    'ana@yahoo.de',
    'ana@live.co.uk',
    'ana@acme.co',
    'ana@acme.cm',
    'ana@acme.om',
    'ana@company.com',
    'ana@horizon.net',
    'ana@amc.com',
    'ana@life.com',
    'ana@web.dk',
    'ana@live.co',
    'ana@mail.gmial.com',
    'ana@gmail.de',
    'ana@example.org',
    'ana@münchen.de',
    'ana@[1.2.3.4]',
  ])('no suggestion for %s', (email) => {
    expect(validate(email, { allowIp: true, blockDisposable: false }).suggestion).toBeUndefined();
    expect(suggest(email)).toBeUndefined();
  });

  it('suggest: false turns it off', () => {
    const r = validate('ana@gmial.com', { suggest: false });
    expect(r.suggestion).toBeUndefined();
    expect(r.message).toBe('');
  });

  it('no suggestion when the local part is broken', () => {
    expect(validate('a..b@gmial.com').suggestion).toBeUndefined();
    expect(validate('ana@@gmial.com').suggestion).toBeUndefined();
    expect(suggest('a b@gmial.com')).toBeUndefined();
  });

  it('no suggestion for disposable, free or role rejections', () => {
    expect(validate('ana@mailinator.con').reason).toBe(undefined); // .con is not the disposable domain
    expect(validate('admin@gmial.com', { blockRole: true }).suggestion).toBeUndefined();
  });

  it('custom domains', () => {
    const domains = ['acmecorp.com'];
    expect(validate('ana@acmecrop.com', { domains }).suggestion).toBe('ana@acmecorp.com');
    expect(validate('ana@acmecorp.com', { domains }).suggestion).toBeUndefined();
    expect(validate('ana@gmial.com', { domains }).suggestion).toBe('ana@gmail.com');
    expect(suggest('ana@acmecrop.com', { domains })).toBe('ana@acmecorp.com');
    expect(suggest('ana@acmecrop.com')).toBeUndefined();
  });

  it('custom domains are preferred on ties', () => {
    expect(suggest('ana@gmeil.com', { domains: ['gmeal.com'] })).toBe('ana@gmeal.com');
  });

  it('suggest() edge cases', () => {
    expect(suggest('')).toBeUndefined();
    expect(suggest('gmial.com')).toBeUndefined();
    expect(suggest('@gmial.com')).toBeUndefined();
    expect(suggest('ana@')).toBeUndefined();
    expect(suggest('ana@Gmail.com')).toBeUndefined();
    expect(suggest(' ana@gmial.com ')).toBe('ana@gmail.com');
    expect(suggest(undefined as unknown as string)).toBeUndefined();
  });

  it('popular domains are known providers', () => {
    const free = new Set(freeProviders);
    for (const d of popularDomains) expect(free.has(d)).toBe(true);
  });
});

describe('messages option', () => {
  it('replaces messages per reason with placeholders', () => {
    const messages = {
      syntax: '"{email}" is not an email.',
      disposable: 'No throwaway inboxes ({domain}).',
      role: '{local}@ is a team inbox.',
      suggestion: 'Meinten Sie {suggestion}?',
    };
    expect(validate('nope', { messages }).message).toBe('"nope" is not an email.');
    expect(validate('a..b@x.com', { messages }).message).toBe('"a..b@x.com" is not an email.');
    expect(validate('ana@yopmail.com', { messages }).message).toBe('No throwaway inboxes (yopmail.com).');
    expect(validate('info@acme.com', { messages, blockRole: true }).message).toBe('info@ is a team inbox.');
    expect(validate('ana@gmial.com', { messages }).message).toBe('Meinten Sie ana@gmail.com?');
    expect(validate('ana@gmail', { messages: { tld: 'Bad.' } }).message).toBe('Bad. Did you mean ana@gmail.com?');
  });

  it('does not expand placeholders found in user input', () => {
    const r = validate('{domain}@x.example', { blockDomains: ['x.example'], messages: { blocked: 'No {email}' } });
    expect(r.message).toBe('No {domain}@x.example');
    expect(validate('ana@x{.com').message).toBe('Email address can\'t contain "{".');
    expect(validate('{domain}@x.com').valid).toBe(true);
  });
});

describe('isEmail', () => {
  it('matches validate().valid', () => {
    expect(isEmail('ana@example.com')).toBe(true);
    expect(isEmail('ana@gmial.com')).toBe(true);
    expect(isEmail('nope')).toBe(false);
    expect(isEmail('')).toBe(false);
    expect(isEmail(null)).toBe(false);
    expect(isEmail('ana@mailinator.com')).toBe(false);
    expect(isEmail('ana@mailinator.com', { blockDisposable: false })).toBe(true);
    expect(isEmail('ana@localhost', { requireTld: false })).toBe(true);
  });
});

describe('normalize', () => {
  it('defaults: trim, lowercase, strip +tags and Gmail dots', () => {
    expect(normalize(' Ana.Silva+news@GoogleMail.com ')).toBe('anasilva@gmail.com');
    expect(normalize('a.n.a@gmail.com')).toBe('ana@gmail.com');
    expect(normalize('Ana.Silva+news@Example.com')).toBe('ana.silva@example.com');
  });

  it('options', () => {
    expect(normalize('Ana.Silva+news@Gmail.com', { gmailDots: false })).toBe('ana.silva@gmail.com');
    expect(normalize('Ana.Silva+news@googlemail.com', { gmailDots: false })).toBe('ana.silva@googlemail.com');
    expect(normalize('Ana.Silva+news@Gmail.com', { plusTags: false })).toBe('anasilva+news@gmail.com');
    expect(normalize('Ana+news@Example.COM', { lowercase: false, plusTags: false })).toBe('Ana+news@example.com');
  });

  it('dedupes variants to one address', () => {
    const variants = ['ana.silva@gmail.com', 'AnaSilva@gmail.com', 'ana.silva+shop@googlemail.com', ' a.n.a.s.i.l.v.a@GMAIL.com'];
    expect(new Set(variants.map((v) => normalize(v))).size).toBe(1);
  });

  it('leaves odd input alone', () => {
    expect(normalize('+tag@example.com')).toBe('+tag@example.com');
    expect(normalize('"Ana+x"@Example.com')).toBe('"Ana+x"@example.com');
    expect(normalize('No-At-Sign')).toBe('no-at-sign');
    expect(normalize('No-At-Sign', { lowercase: false })).toBe('No-At-Sign');
    expect(normalize('ÄNA@EXÄMPLE.DE')).toBe('äna@exämple.de');
  });

  it('throws on non-strings', () => {
    expect(() => normalize(null as unknown as string)).toThrow(TypeError);
    expect(() => normalize(5 as unknown as string)).toThrow(/got number/);
  });
});

describe('isDisposable', () => {
  it('accepts an address or a domain', () => {
    expect(isDisposable('ana@mailinator.com')).toBe(true);
    expect(isDisposable('mailinator.com')).toBe(true);
    expect(isDisposable('MAILINATOR.COM')).toBe(true);
    expect(isDisposable('x.mailinator.com')).toBe(true);
    expect(isDisposable('example.com')).toBe(false);
    expect(isDisposable('com')).toBe(false);
    expect(isDisposable('')).toBe(false);
    expect(isDisposable(undefined as unknown as string)).toBe(false);
  });
});

describe('no ReDoS / bounded time', () => {
  const adversarial = [
    'a'.repeat(100_000),
    `${'a'.repeat(100_000)}@`,
    `a@${'a.'.repeat(50_000)}`,
    `a@${'-'.repeat(100_000)}`,
    `${'a.'.repeat(50_000)}@x.com`,
    `"${'\\"'.repeat(50_000)}`,
    `${'@'.repeat(100_000)}`,
    `${' '.repeat(100_000)}a@b.com${' '.repeat(100_000)}`,
    `a@${'a'.repeat(1000)}`,
    `${'a'.repeat(64)}@${'a.'.repeat(400)}com`,
    `a@${','.repeat(1000)}`,
    `a@${'.'.repeat(1000)}gmail.com`,
    `a@[IPv6:${':'.repeat(1000)}]`,
    `a@${'例'.repeat(1000)}`,
  ];
  it.each(adversarial.map((s, i) => [i, s] as const))('case %i finishes fast', (_, s) => {
    const start = performance.now();
    for (let i = 0; i < 20; i++) {
      validate(s, { allowQuoted: true, allowIp: true });
      suggest(s);
      isRole(s);
      isDisposable(s);
      normalize(s);
    }
    expect(performance.now() - start).toBeLessThan(500);
  });

  it('validates 10,000 typical addresses quickly', () => {
    const start = performance.now();
    for (let i = 0; i < 10_000; i++) validate(`user${i}@gmial${i % 10}.com`);
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
