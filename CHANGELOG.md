# Changelog

All notable changes to this package are documented here. This project follows [Semantic Versioning](https://semver.org/).

## 1.2.0 - Unreleased

Package metadata only. No code or behavior changes.
- Package metadata: author, funding link, homepage, repository and issue tracker in `package.json`, and the copyright holder in `LICENSE`.

## 1.0.0 - 2026-11-26

First release.

- `inboxok()` / `validate()` return `{ valid, reason, message, email, local, domain, suggestion, disposable, free, role }`: a reason code for code and a human message for users (*Email address is missing an @.*).
- Practical RFC 5321/5322 syntax: 64-byte local part, 254-byte address, 63-byte labels (Unicode labels measured as punycode), dot and hyphen rules, valid domain endings.
- Unicode addresses on by default (`allowUnicode`), quoted local parts (`allowQuoted`) and IP literals (`allowIp`) opt-in, `requireTld`.
- Rejects zero-width, non-breaking and control characters with a clear message.
- Curated list of ~430 disposable inbox domains with subdomain matching (`blockDisposable`, on by default), plus `blockDomains` and `allowDomains`.
- Typo suggestions for popular providers and misspelled endings (`gmial.com`, `gmail.con`, `gmail,com`, `gmailcom`), with your own `domains`; real domains like `email.com` and `acme.co` are left alone.
- Free-provider (`blockFree`, `isFreeProvider`) and role-account (`blockRole`, `isRole`) detection.
- `messages` option with `{email}`, `{local}`, `{domain}`, `{suggestion}` placeholders for translations.
- `isEmail()`, `suggest()`, `normalize()` (lowercase, `+tags`, Gmail dots), `isDisposable()`.
- No regular expressions over the whole input (no ReDoS), synchronous, no DNS, no `node:` imports: browsers, edge runtimes and Node.
- ESM + CommonJS, zero dependencies.
