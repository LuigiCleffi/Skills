---
name: web-security-identity
description: "Browser-side security and identity: passkeys with WebAuthn and conditional mediation (autofill sign-in), the HTML Sanitizer API and setHTML, Trusted Types and Content Security Policy against DOM XSS, Subresource Integrity for third-party scripts, postMessage origin checks, and the Web Crypto API. Use when adding sign-in or passkeys, inserting untrusted HTML, loading scripts from a CDN, messaging across windows or iframes, or encrypting or hashing in the browser."
---

# Security and Identity in the Browser

The platform now has native answers for the two classic front-end security
problems: passwords (passkeys) and injected markup (sanitizer, Trusted
Types). Use them instead of hand-rolled escaping or a password-only form.

## Status at writing (verify)

| Feature | Status |
|---|---|
| WebAuthn, passkeys, `crypto.subtle`, `crypto.randomUUID()` | Widely available |
| Conditional mediation (passkey autofill) | Widely available on current browsers; check |
| Subresource Integrity, CSP | Widely available |
| Trusted Types | Newer; check (enhancement with a CSP report-only rollout) |
| Sanitizer API, `Element.setHTML()` | Limited; check |

## MANDATORY

- Never assign untrusted strings to `innerHTML`, `outerHTML`,
  `insertAdjacentHTML`, `document.write`, or `srcdoc`. Use `textContent`,
  or sanitize.
- Check `event.origin` against an allowlist in every `message` handler, and
  pass an explicit target origin to `postMessage` (never `"*"` with data).
- Every script or stylesheet from a third-party origin carries
  `integrity` and `crossorigin="anonymous"`, or is self-hosted.
- WebAuthn challenges are generated and verified on the server; the client
  never decides that sign-in succeeded.
- Never store secrets or long-lived tokens in `localStorage`.

## Patterns

Passkey sign-in offered in the username field's autofill:

```html
<input name="username" autocomplete="username webauthn">
```

```js
if (await PublicKeyCredential.isConditionalMediationAvailable?.()) {
  const options = await fetch("/webauthn/options").then((r) => r.json());
  const credential = await navigator.credentials.get({
    mediation: "conditional",
    publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
  });
  await fetch("/webauthn/verify", { method: "POST", body: JSON.stringify(credential) });
}
```

Keep the password path working beside it; offer passkey creation after a
successful sign-in. `parseRequestOptionsFromJSON` is newer; fall back to
decoding base64url fields by hand where it is missing.

Inserting user HTML:

```js
if ("setHTML" in Element.prototype) container.setHTML(untrusted);
else container.replaceChildren(...sanitizeWithProjectLibrary(untrusted));
```

`setHTML` always strips script-capable markup. The fallback is a
maintained sanitizer (DOMPurify) loaded only where needed, never a regex.

Trusted Types: roll out with
`Content-Security-Policy-Report-Only: require-trusted-types-for 'script'`,
fix the reported sinks, then enforce. Create one named policy that wraps
the sanitizer.

Third-party script:

```html
<script src="https://cdn.example.com/lib@1.2.3/lib.min.js"
        integrity="sha384-…" crossorigin="anonymous"></script>
```

Pin an exact version; a floating URL cannot have a stable hash.

Random IDs and hashing: `crypto.randomUUID()`,
`crypto.getRandomValues()`, `crypto.subtle.digest("SHA-256", data)`; never
`Math.random()` for anything security-relevant.

## Red flags

- `innerHTML` with any value derived from input, URL, storage, or an API.
- Regex-based HTML "sanitizing" or escaping functions.
- `message` listeners with no origin check; `postMessage(data, "*")`.
- CDN tags without SRI or with floating versions.
- A new password-only sign-in when the project could offer passkeys.
- Auth tokens in `localStorage`; secrets in front-end code or env bundles.
- `Math.random()` for tokens, IDs used as secrets, or nonces.
- A crypto library bundled for hashing or UUIDs the Web Crypto API covers.

## Testing notes

- XSS regression tests: render a payload such as
  `<img src=x onerror=alert(1)>` through every sink and assert no element
  with an event handler attribute survives.
- Test `message` handlers with a wrong origin and assert they ignore it.
- Use the WebAuthn virtual authenticator (Chrome DevTools Protocol, or
  Playwright's CDP session) for passkey end-to-end tests.
- Security review proper stays with `actions/review.md`.

## Related

- `../Forms/forms.md` — `autocomplete` tokens for sign-in.
- `../../JavaScript/Browser/JavaScriptAndTheBrowser/javaScriptAndTheBrowser.md` — untrusted content.
- `../../JavaScript/Browser/DocumentObjectModel/documentObjectModel.md` — safe DOM writes.
